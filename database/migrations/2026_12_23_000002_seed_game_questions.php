<?php

use App\Domain\Games\QuestionBank;
use App\Models\GameQuestion;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        foreach (QuestionBank::all() as $row) {
            GameQuestion::updateOrCreate(
                ['type' => $row['type'], 'text' => $row['text']],
                ['options' => $row['options'], 'category' => $row['category'], 'level' => $row['level']],
            );
        }
    }

    public function down(): void
    {
        // Bank soal dibuang bersama tabelnya di migrasi sebelumnya.
    }
};
