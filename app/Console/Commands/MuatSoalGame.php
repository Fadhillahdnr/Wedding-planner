<?php

namespace App\Console\Commands;

use App\Domain\Games\QuestionBank;
use App\Models\GameQuestion;
use Illuminate\Console\Command;

class MuatSoalGame extends Command
{
    protected $signature = 'games:muat-soal';

    protected $description = 'Muat atau perbarui bank soal permainan (aman diulang)';

    public function handle(): int
    {
        $rows = QuestionBank::all();
        foreach ($rows as $row) {
            GameQuestion::updateOrCreate(
                ['type' => $row['type'], 'text' => $row['text']],
                ['options' => $row['options'], 'category' => $row['category'], 'level' => $row['level']],
            );
        }
        $this->info(count($rows).' soal dimuat.');

        return self::SUCCESS;
    }
}
