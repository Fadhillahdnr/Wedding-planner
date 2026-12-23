<?php

namespace App\Domain\Games;

/** Aturan skor dan level permainan. Semua angka dan perbandingan ada di sini, bukan di controller atau frontend. */
final class GameRules
{
    public const TYPES = ['tebak', 'dua_jawaban'];

    public const LEVELS = ['ringan', 'dalam', 'nakal'];

    public const ROUNDS_PER_SESSION = 8;

    /** Poin bersama untuk satu ronde Tebak Aku: penebak dan yang dijawab sama-sama untung (kerja sama, bukan saingan). */
    public const POINTS_TEBAK_BENAR = 2;

    public const POINTS_TEBAK_HAMPIR = 1;

    public const POINTS_SEHATI = 1;

    /** @return list<string> level soal yang boleh muncul untuk level yang dipilih. */
    public static function allowedLevels(string $level): array
    {
        return match ($level) {
            'ringan' => ['ringan'],
            'dalam' => ['ringan', 'dalam'],
            default => ['ringan', 'dalam', 'nakal'],
        };
    }

    public static function normalize(string $answer): string
    {
        return mb_strtolower(trim(preg_replace('/\s+/u', ' ', $answer) ?? ''));
    }

    public static function sameAnswer(string $a, string $b): bool
    {
        return self::normalize($a) === self::normalize($b);
    }

    public static function tebakPoints(string $judgement): int
    {
        return match ($judgement) {
            'benar' => self::POINTS_TEBAK_BENAR,
            'hampir' => self::POINTS_TEBAK_HAMPIR,
            default => 0,
        };
    }
}
