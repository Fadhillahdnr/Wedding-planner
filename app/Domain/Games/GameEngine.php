<?php

namespace App\Domain\Games;

use App\Models\GameAnswer;
use App\Models\GameQuestion;
use App\Models\GameRound;
use App\Models\GameSession;
use App\Models\User;
use App\Models\WeddingMember;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Alur permainan. Dipanggil dari GameController; semua pengecekan "siapa boleh apa" ada di sini
 * supaya jawaban pasangan tidak pernah bergantung pada frontend.
 */
class GameEngine
{
    /** @return list<int> id kedua anggota workspace (urut tetap). */
    public function memberIds(User $user): array
    {
        return WeddingMember::query()
            ->where('wedding_id', $user->weddingId())
            ->orderBy('id')
            ->pluck('user_id')
            ->all();
    }

    public function start(User $creator, string $type, string $level): GameSession
    {
        $members = $this->memberIds($creator);
        if (count($members) !== 2) {
            throw ValidationException::withMessages(['type' => 'Permainan butuh kalian berdua sudah ada di workspace ini.']);
        }

        $used = GameRound::query()->pluck('game_question_id');
        $questions = GameQuestion::query()
            ->where('type', $type)
            ->whereIn('level', GameRules::allowedLevels($level))
            ->whereNotIn('id', $used)
            ->inRandomOrder()
            ->limit(GameRules::ROUNDS_PER_SESSION)
            ->get();

        if ($questions->isEmpty()) {
            throw ValidationException::withMessages(['type' => 'Soal untuk pilihan ini sudah habis dipakai.']);
        }

        return DB::transaction(function () use ($creator, $type, $level, $questions, $members) {
            $session = new GameSession(['type' => $type, 'level' => $level, 'status' => $level === 'nakal' ? 'menunggu' : 'berjalan']);
            $session->created_by = $creator->id;
            $session->save();

            foreach ($questions->values() as $i => $q) {
                $round = new GameRound([
                    'game_session_id' => $session->id,
                    'game_question_id' => $q->id,
                    'position' => $i + 1,
                    'status' => 'jawab',
                    // Tebak Aku: bergantian siapa yang dijawab.
                    'answerer_id' => $type === 'tebak' ? $members[$i % 2] : null,
                ]);
                $round->save();
            }

            return $session;
        });
    }

    /** Level "nakal" hanya jalan kalau pasangan (bukan pembuat sesi) setuju. */
    public function approve(GameSession $session, User $user): void
    {
        abort_unless($session->status === 'menunggu', 422);
        abort_if($session->created_by === $user->id, 403, 'Persetujuan harus dari pasangan.');

        $session->approved_by = $user->id;
        $session->status = 'berjalan';
        $session->save();
    }

    /** Pasangan boleh menolak level nakal: sesi dibatalkan (dihapus). */
    public function decline(GameSession $session, User $user): void
    {
        abort_unless($session->status === 'menunggu', 422);
        $session->delete();
    }

    public function answer(GameRound $round, User $user, string $text): void
    {
        DB::transaction(function () use ($round, $user, $text) {
            $round = GameRound::query()->lockForUpdate()->findOrFail($round->id);
            $session = $round->session;
            $this->assertPlayable($session, $round, $user);
            $question = $round->question;

            if ($session->type === 'dua_jawaban') {
                abort_unless($round->status === 'jawab', 422);
                $this->lockAnswer($round, $user, 'diri', $this->validAnswer($question, $text));

                $locked = $round->answers()->where('kind', 'diri')->get();
                if ($locked->count() === 2 && $question->options) {
                    $round->points = GameRules::sameAnswer($locked[0]->answer, $locked[1]->answer) ? GameRules::POINTS_SEHATI : 0;
                }
                if ($locked->count() === 2) {
                    $round->status = 'terbuka';
                    $round->save();
                }

                return;
            }

            // Tebak Aku
            if ($round->status === 'jawab') {
                abort_unless($round->answerer_id === $user->id, 403, 'Giliran pasangan menjawab.');
                $this->lockAnswer($round, $user, 'diri', $this->validAnswer($question, $text));
                $round->status = 'tebak';
                $round->save();

                return;
            }

            abort_unless($round->status === 'tebak', 422);
            abort_if($round->answerer_id === $user->id, 403, 'Kamu yang dijawab di ronde ini, giliran pasangan menebak.');
            $guess = $this->lockAnswer($round, $user, 'tebakan', $this->validAnswer($question, $text));
            $truth = $round->answers()->where('kind', 'diri')->firstOrFail();

            if ($question->options) {
                $round->judgement = GameRules::sameAnswer($truth->answer, $guess->answer) ? 'benar' : 'salah';
                $round->points = GameRules::tebakPoints($round->judgement);
                $round->status = 'terbuka';
            } else {
                // Isian bebas dinilai manusia, bukan pencocokan teks otomatis.
                $round->status = 'nilai';
            }
            $round->save();
        });
    }

    /** Hanya yang menjawab tentang dirinya yang menilai tebakan isian bebas. */
    public function judge(GameRound $round, User $user, string $result): void
    {
        DB::transaction(function () use ($round, $user, $result) {
            $round = GameRound::query()->lockForUpdate()->findOrFail($round->id);
            $this->assertPlayable($round->session, $round, $user);
            abort_unless($round->status === 'nilai', 422);
            abort_unless($round->answerer_id === $user->id, 403, 'Yang menilai adalah yang dijawab.');

            $round->judgement = $result;
            $round->points = GameRules::tebakPoints($result);
            $round->status = 'terbuka';
            $round->save();
        });
    }

    /** Skip tanpa alasan, kapan saja sebelum soal terbuka. */
    public function skip(GameRound $round, User $user): void
    {
        DB::transaction(function () use ($round, $user) {
            $round = GameRound::query()->lockForUpdate()->findOrFail($round->id);
            $this->assertMember($round->session, $user);
            // Sudah ditutup (pasangan lebih dulu melewati, atau tombol terpencet dua kali): tidak ada yang perlu dilakukan.
            if ($round->closed_at !== null) {
                return;
            }
            $this->assertPlayable($round->session, $round, $user);
            abort_if(in_array($round->status, ['terbuka', 'dilewati'], true), 422);

            $round->status = 'dilewati';
            $round->points = 0;
            $round->closed_at = now();
            $round->save();
            $this->finishIfDone($round->session);
        });
    }

    /** Lanjut setelah reveal. Boleh dari salah satu dari mereka. */
    public function next(GameRound $round, User $user): void
    {
        DB::transaction(function () use ($round, $user) {
            $round = GameRound::query()->lockForUpdate()->findOrFail($round->id);
            $this->assertMember($round->session, $user);
            abort_unless($round->status === 'terbuka', 422);

            $round->closed_at ??= now();
            $round->save();
            $this->finishIfDone($round->session);
        });
    }

    private function finishIfDone(GameSession $session): void
    {
        if (! $session->rounds()->whereNull('closed_at')->exists()) {
            $session->status = 'selesai';
            $session->finished_at = now();
            $session->save();
        }
    }

    private function assertMember(GameSession $session, User $user): void
    {
        abort_unless(in_array($user->id, $this->memberIds($user), true), 403);
        abort_unless($session->wedding_id === $user->weddingId(), 404);
    }

    private function assertPlayable(GameSession $session, GameRound $round, User $user): void
    {
        $this->assertMember($session, $user);
        abort_unless($session->status === 'berjalan', 422, 'Permainan belum berjalan.');
        abort_if($round->closed_at !== null, 422);
        // Hanya ronde aktif (yang paling awal belum ditutup) yang boleh dijawab.
        $active = $session->rounds()->whereNull('closed_at')->orderBy('position')->first();
        abort_unless($active?->id === $round->id, 422, 'Bukan ronde yang sedang berjalan.');
    }

    private function validAnswer(GameQuestion $question, string $text): string
    {
        $text = trim($text);
        if ($text === '') {
            throw ValidationException::withMessages(['answer' => 'Jawaban belum diisi.']);
        }
        if ($question->options && ! in_array($text, $question->options, true)) {
            throw ValidationException::withMessages(['answer' => 'Pilih salah satu opsi yang tersedia.']);
        }

        return $text;
    }

    private function lockAnswer(GameRound $round, User $user, string $kind, string $text): GameAnswer
    {
        if ($round->answers()->where('user_id', $user->id)->where('kind', $kind)->exists()) {
            throw ValidationException::withMessages(['answer' => 'Jawaban sudah dikunci dan tidak bisa diubah.']);
        }

        return $round->answers()->create(['user_id' => $user->id, 'kind' => $kind, 'answer' => $text, 'locked_at' => now()]);
    }
}
