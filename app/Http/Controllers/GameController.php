<?php

namespace App\Http\Controllers;

use App\Domain\Games\GameEngine;
use App\Domain\Games\GameRules;
use App\Models\GameRound;
use App\Models\GameSession;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class GameController extends Controller
{
    public function __construct(private readonly GameEngine $engine) {}

    public function index(Request $request)
    {
        $sessions = GameSession::query()
            ->withSum('rounds as score', 'points')
            ->latest('id')
            ->limit(12)
            ->get()
            ->map(fn (GameSession $s) => [
                'id' => $s->id,
                'type' => $s->type,
                'level' => $s->level,
                'status' => $s->status,
                'score' => (int) $s->score,
                'date' => $s->created_at->toDateString(),
            ]);

        return Inertia::render('games/index', ['sessions' => $sessions]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'type' => ['required', Rule::in(GameRules::TYPES)],
            'level' => ['required', Rule::in(GameRules::LEVELS)],
        ]);

        $session = $this->engine->start($request->user(), $data['type'], $data['level']);

        return redirect()->route('games.show', $session);
    }

    public function show(Request $request, GameSession $session)
    {
        return Inertia::render('games/show', $this->payload($session, $request->user()));
    }

    public function approve(Request $request, GameSession $session)
    {
        $this->engine->approve($session, $request->user());

        return back()->with('success', 'Level nakal disetujui. Selamat bermain.');
    }

    public function decline(Request $request, GameSession $session)
    {
        $this->engine->decline($session, $request->user());

        return redirect()->route('games.index')->with('success', 'Permainan dibatalkan.');
    }

    public function answer(Request $request, GameRound $round)
    {
        $data = $request->validate(['answer' => ['required', 'string', 'max:500']]);
        $this->engine->answer($round, $request->user(), $data['answer']);

        return back();
    }

    public function judge(Request $request, GameRound $round)
    {
        $data = $request->validate(['result' => ['required', Rule::in(['benar', 'hampir', 'salah'])]]);
        $this->engine->judge($round, $request->user(), $data['result']);

        return back();
    }

    public function skip(Request $request, GameRound $round)
    {
        $this->engine->skip($round, $request->user());

        return back();
    }

    public function next(Request $request, GameRound $round)
    {
        $this->engine->next($round, $request->user());

        return back();
    }

    /**
     * Satu-satunya tempat data ronde dikirim ke klien. Jawaban pasangan hanya ikut saat boleh dilihat:
     * - sudah `terbuka` (kedua pihak melihat semuanya), atau
     * - status `nilai` dan yang melihat adalah yang dijawab (harus membaca tebakan untuk menilainya).
     * Selain itu hanya status "sudah/belum" yang dikirim, tidak pernah isinya.
     *
     * @return array<string,mixed>
     */
    private function payload(GameSession $session, User $me): array
    {
        $session->load(['rounds.question', 'rounds.answers']);
        $partner = User::query()->whereIn('id', $this->engine->memberIds($me))->where('id', '!=', $me->id)->first(['id', 'name']);

        $active = $session->rounds->first(fn (GameRound $r) => $r->closed_at === null);

        $present = function (GameRound $r) use ($me): array {
            $open = $r->status === 'terbuka';
            $mineAll = $r->answers->where('user_id', $me->id);
            $theirsAll = $r->answers->where('user_id', '!=', $me->id);
            $canSeeTheirs = $open || ($r->status === 'nilai' && $r->answerer_id === $me->id);

            return [
                'id' => $r->id,
                'position' => $r->position,
                'status' => $r->status,
                'question' => ['text' => $r->question->text, 'options' => $r->question->options, 'category' => $r->question->category],
                'answerer_id' => $r->answerer_id,
                'i_am_answerer' => $r->answerer_id === $me->id,
                'mine' => $mineAll->map(fn ($a) => ['kind' => $a->kind, 'answer' => $a->answer])->values(),
                'partner_locked' => $theirsAll->isNotEmpty(),
                'theirs' => $canSeeTheirs ? $theirsAll->map(fn ($a) => ['kind' => $a->kind, 'answer' => $a->answer])->values() : [],
                'judgement' => $open ? $r->judgement : null,
                'points' => $open ? $r->points : null,
            ];
        };

        $finished = $session->status === 'selesai';

        return [
            'session' => [
                'id' => $session->id,
                'type' => $session->type,
                'level' => $session->level,
                'status' => $session->status,
                'i_created' => $session->created_by === $me->id,
                'total_rounds' => $session->rounds->count(),
                'score' => (int) $session->rounds->sum('points'),
            ],
            'partner' => $partner?->name,
            'me' => $me->id,
            'round' => $active ? $present($active) : null,
            // Ringkasan akhir hanya berisi ronde yang sudah terbuka.
            'summary' => $finished
                ? $session->rounds->where('status', 'terbuka')->map($present)->values()
                : [],
        ];
    }
}
