<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Bank soal bersama (bukan data pengguna, jadi tanpa wedding_id).
        Schema::create('game_questions', function (Blueprint $table) {
            $table->id();
            $table->string('type', 20); // tebak | dua_jawaban
            $table->string('text', 300);
            $table->json('options')->nullable(); // null = isian bebas
            $table->string('category', 40)->nullable();
            $table->string('level', 10); // ringan | dalam | nakal
            $table->timestamps();

            $table->unique(['type', 'text']);
            $table->index(['type', 'level']);
        });

        Schema::create('game_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('wedding_id')->constrained()->cascadeOnDelete();
            $table->foreignId('created_by')->constrained('users')->cascadeOnDelete();
            $table->string('type', 20);
            $table->string('level', 10);
            // menunggu = level "nakal" belum disetujui pasangan; berjalan; selesai
            $table->string('status', 12)->default('berjalan');
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('finished_at')->nullable();
            $table->timestamps();

            $table->index(['wedding_id', 'status']);
        });

        Schema::create('game_rounds', function (Blueprint $table) {
            $table->id();
            $table->foreignId('wedding_id')->constrained()->cascadeOnDelete();
            $table->foreignId('game_session_id')->constrained()->cascadeOnDelete();
            $table->foreignId('game_question_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('position');
            // Tebak Aku: yang menjawab tentang dirinya. Dua Jawaban: null.
            $table->foreignId('answerer_id')->nullable()->constrained('users')->nullOnDelete();
            // jawab | tebak | nilai | terbuka | dilewati
            $table->string('status', 10)->default('jawab');
            $table->string('judgement', 10)->nullable(); // benar | hampir | salah
            $table->unsignedTinyInteger('points')->default(0);
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();

            $table->unique(['game_session_id', 'position']);
        });

        Schema::create('game_answers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('game_round_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('kind', 10); // diri | tebakan
            $table->string('answer', 500);
            $table->timestamp('locked_at');
            $table->timestamps();

            // Jawaban dikunci sekali: tidak bisa diubah atau diisi dua kali.
            $table->unique(['game_round_id', 'user_id', 'kind']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('game_answers');
        Schema::dropIfExists('game_rounds');
        Schema::dropIfExists('game_sessions');
        Schema::dropIfExists('game_questions');
    }
};
