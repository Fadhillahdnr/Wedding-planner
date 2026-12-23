<?php

use App\Domain\Games\QuestionBank;
use App\Enums\MemberRole;
use App\Models\GameAnswer;
use App\Models\GameQuestion;
use App\Models\GameRound;
use App\Models\GameSession;
use App\Models\User;
use App\Models\WeddingMember;

// Migrasi seed sudah mengisi bank soal; tiap test memulai dari bank kosong
// supaya soal yang dibuat sendiri di test tidak bercampur dengan soal asli.
beforeEach(fn () => GameQuestion::query()->delete());

function gameCouple(): array
{
    [$a, $wedding] = workspace();
    $b = User::factory()->create();
    WeddingMember::create(['wedding_id' => $wedding->id, 'user_id' => $b->id, 'role' => MemberRole::Partner]);

    return [$a, $b, $wedding];
}

function seedQuestions(): void
{
    foreach (QuestionBank::all() as $row) {
        GameQuestion::create($row);
    }
}

it('mengharuskan login', function () {
    $this->get('/permainan')->assertRedirect('/login');
});

it('menolak mulai kalau pasangan belum ada', function () {
    seedQuestions();
    [$user] = workspace();

    $this->actingAs($user)->post('/permainan', ['type' => 'dua_jawaban', 'level' => 'ringan'])->assertSessionHasErrors('type');
});

it('Dua Jawaban: jawaban pasangan tidak bocor sampai keduanya mengunci', function () {
    seedQuestions();
    [$a, $b] = gameCouple();

    $this->actingAs($a)->post('/permainan', ['type' => 'dua_jawaban', 'level' => 'ringan'])->assertRedirect();
    $session = GameSession::firstOrFail();
    $round = $session->rounds()->first();
    $option = $round->question->options[0];

    $this->actingAs($a)->post("/permainan/ronde/{$round->id}/jawab", ['answer' => $option])->assertSessionHasNoErrors();

    // B belum menjawab: tidak boleh melihat jawaban A di payload.
    $this->actingAs($b)->get("/permainan/{$session->id}")->assertInertia(fn ($page) => $page
        ->where('round.status', 'jawab')
        ->where('round.partner_locked', true)
        ->where('round.theirs', []));

    $this->actingAs($b)->post("/permainan/ronde/{$round->id}/jawab", ['answer' => $option]);

    $this->actingAs($b)->get("/permainan/{$session->id}")->assertInertia(fn ($page) => $page
        ->where('round.status', 'terbuka')
        ->where('round.points', 1)
        ->has('round.theirs', 1));
});

it('jawaban dikunci sekali dan opsi harus valid', function () {
    seedQuestions();
    [$a] = gameCouple();
    $this->actingAs($a)->post('/permainan', ['type' => 'dua_jawaban', 'level' => 'ringan']);
    $round = GameRound::firstOrFail();

    $this->actingAs($a)->post("/permainan/ronde/{$round->id}/jawab", ['answer' => 'bukan opsi'])->assertSessionHasErrors('answer');

    $option = $round->question->options[0];
    $this->actingAs($a)->post("/permainan/ronde/{$round->id}/jawab", ['answer' => $option]);
    $this->actingAs($a)->post("/permainan/ronde/{$round->id}/jawab", ['answer' => $option])->assertSessionHasErrors('answer');
    expect(GameAnswer::count())->toBe(1);
});

it('Tebak Aku pilihan ganda: penebak tidak melihat jawaban sebelum menebak, skor dihitung server', function () {
    GameQuestion::create(['type' => 'tebak', 'text' => 'Pilih satu', 'options' => ['x', 'y'], 'level' => 'ringan']);
    [$a, $b] = gameCouple();

    $this->actingAs($a)->post('/permainan', ['type' => 'tebak', 'level' => 'ringan']);
    $session = GameSession::firstOrFail();
    $round = $session->rounds()->firstOrFail();
    [$answerer, $guesser] = $round->answerer_id === $a->id ? [$a, $b] : [$b, $a];

    // Penebak tidak boleh menjawab di giliran yang dijawab.
    $this->actingAs($guesser)->post("/permainan/ronde/{$round->id}/jawab", ['answer' => 'x'])->assertForbidden();

    $this->actingAs($answerer)->post("/permainan/ronde/{$round->id}/jawab", ['answer' => 'x']);
    $this->actingAs($guesser)->get("/permainan/{$session->id}")->assertInertia(fn ($page) => $page
        ->where('round.status', 'tebak')
        ->where('round.theirs', []));

    $this->actingAs($guesser)->post("/permainan/ronde/{$round->id}/jawab", ['answer' => 'x']);
    expect($round->fresh()->status)->toBe('terbuka')->and($round->fresh()->points)->toBe(2);
});

it('Tebak Aku isian bebas: hanya yang dijawab yang menilai dan dia melihat tebakan', function () {
    GameQuestion::create(['type' => 'tebak', 'text' => 'Bebas', 'options' => null, 'level' => 'ringan']);
    [$a, $b] = gameCouple();
    $this->actingAs($a)->post('/permainan', ['type' => 'tebak', 'level' => 'ringan']);
    $session = GameSession::firstOrFail();
    $round = $session->rounds()->firstOrFail();
    [$answerer, $guesser] = $round->answerer_id === $a->id ? [$a, $b] : [$b, $a];

    $this->actingAs($answerer)->post("/permainan/ronde/{$round->id}/jawab", ['answer' => 'bakso']);
    $this->actingAs($guesser)->post("/permainan/ronde/{$round->id}/jawab", ['answer' => 'soto']);
    expect($round->fresh()->status)->toBe('nilai');

    $this->actingAs($guesser)->get("/permainan/{$session->id}")->assertInertia(fn ($page) => $page->where('round.theirs', []));
    $this->actingAs($guesser)->post("/permainan/ronde/{$round->id}/nilai", ['result' => 'benar'])->assertForbidden();
    $this->actingAs($answerer)->get("/permainan/{$session->id}")->assertInertia(fn ($page) => $page->has('round.theirs', 1));

    $this->actingAs($answerer)->post("/permainan/ronde/{$round->id}/nilai", ['result' => 'hampir']);
    expect($round->fresh()->points)->toBe(1);
});

it('level nakal menunggu persetujuan pasangan, bukan pembuatnya', function () {
    seedQuestions();
    [$a, $b] = gameCouple();
    $this->actingAs($a)->post('/permainan', ['type' => 'dua_jawaban', 'level' => 'nakal']);
    $session = GameSession::firstOrFail();
    expect($session->status)->toBe('menunggu');

    $round = $session->rounds()->first();
    $this->actingAs($a)->post("/permainan/ronde/{$round->id}/jawab", ['answer' => $round->question->options[0]])->assertStatus(422);
    $this->actingAs($a)->post("/permainan/{$session->id}/setuju")->assertForbidden();
    $this->actingAs($b)->post("/permainan/{$session->id}/setuju");
    expect($session->fresh()->status)->toBe('berjalan');
});

it('boleh melewati soal dan sesi selesai setelah semua ronde ditutup', function () {
    GameQuestion::create(['type' => 'dua_jawaban', 'text' => 'Satu', 'options' => ['a', 'b'], 'level' => 'ringan']);
    [$a] = gameCouple();
    $this->actingAs($a)->post('/permainan', ['type' => 'dua_jawaban', 'level' => 'ringan']);
    $round = GameRound::firstOrFail();

    $this->actingAs($a)->post("/permainan/ronde/{$round->id}/lewati");
    expect(GameSession::first()->status)->toBe('selesai');
});

it('tidak membiarkan workspace lain menyentuh sesi atau ronde (IDOR)', function () {
    seedQuestions();
    [$a] = gameCouple();
    [$outsider] = workspace();
    $this->actingAs($a)->post('/permainan', ['type' => 'dua_jawaban', 'level' => 'ringan']);
    $session = GameSession::withoutGlobalScopes()->firstOrFail();
    $round = GameRound::withoutGlobalScopes()->firstOrFail();

    $this->actingAs($outsider)->get("/permainan/{$session->id}")->assertNotFound();
    $this->actingAs($outsider)->post("/permainan/ronde/{$round->id}/jawab", ['answer' => 'x'])->assertNotFound();
});

it('tidak mengulang soal yang sudah dipakai', function () {
    seedQuestions();
    [$a] = gameCouple();
    $this->actingAs($a)->post('/permainan', ['type' => 'dua_jawaban', 'level' => 'ringan']);
    $first = GameRound::pluck('game_question_id')->all();
    $this->actingAs($a)->post('/permainan', ['type' => 'dua_jawaban', 'level' => 'ringan']);

    $all = GameRound::pluck('game_question_id');
    expect($all->unique()->count())->toBe($all->count());
    expect(count($first))->toBeGreaterThan(0);
});

it('melewati ronde yang sudah ditutup tidak error (tombol dobel atau pasangan lebih dulu)', function () {
    GameQuestion::create(['type' => 'dua_jawaban', 'text' => 'Satu', 'options' => ['a', 'b'], 'level' => 'ringan']);
    GameQuestion::create(['type' => 'dua_jawaban', 'text' => 'Dua', 'options' => ['a', 'b'], 'level' => 'ringan']);
    [$a, $b] = gameCouple();
    $this->actingAs($a)->post('/permainan', ['type' => 'dua_jawaban', 'level' => 'ringan']);
    $round = GameRound::query()->orderBy('position')->firstOrFail();

    $this->actingAs($a)->post("/permainan/ronde/{$round->id}/lewati")->assertRedirect();
    $this->actingAs($b)->post("/permainan/ronde/{$round->id}/lewati")->assertRedirect();
    expect($round->fresh()->status)->toBe('dilewati');
});
