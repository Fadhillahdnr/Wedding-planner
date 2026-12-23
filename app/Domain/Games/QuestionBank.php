<?php

namespace App\Domain\Games;

/** Soal awal. Menambah soal: tambahkan baris di sini, lalu jalankan `php artisan games:muat-soal` (aman diulang). */
final class QuestionBank
{
    /** @return list<array{type:string,text:string,options:?list<string>,category:?string,level:string}> */
    public static function all(): array
    {
        $rows = [];
        foreach (self::tebak() as [$text, $options, $category, $level]) {
            $rows[] = ['type' => 'tebak', 'text' => $text, 'options' => $options, 'category' => $category, 'level' => $level];
        }
        foreach (self::duaJawaban() as [$text, $options, $category, $level]) {
            $rows[] = ['type' => 'dua_jawaban', 'text' => $text, 'options' => $options, 'category' => $category, 'level' => $level];
        }

        return $rows;
    }

    /** Tebak Aku: [soal, opsi|null (isian bebas), kategori, level] */
    private static function tebak(): array
    {
        $makan = ['Nasi dan lauk', 'Mie atau pasta', 'Camilan', 'Manis atau dessert'];
        $waktu = ['Pagi', 'Siang', 'Sore', 'Malam'];

        return [
            ['Makanan yang paling bikin aku mood naik?', null, 'sehari-hari', 'ringan'],
            ['Aku lebih milih makan malam yang mana?', $makan, 'sehari-hari', 'ringan'],
            ['Waktu favoritku dalam sehari?', $waktu, 'sehari-hari', 'ringan'],
            ['Lagu yang paling sering aku putar akhir-akhir ini?', null, 'sehari-hari', 'ringan'],
            ['Tempat liburan impianku?', null, 'impian', 'ringan'],
            ['Aku lebih suka liburan yang mana?', ['Pantai', 'Gunung', 'Kota', 'Di rumah saja'], 'impian', 'ringan'],
            ['Film atau serial yang bisa aku tonton ulang berkali-kali?', null, 'sehari-hari', 'ringan'],
            ['Hobi yang pengin aku mulai tapi belum sempat?', null, 'impian', 'ringan'],
            ['Cara paling aku suka buat melepas penat?', ['Tidur', 'Jalan-jalan', 'Main game atau nonton', 'Ngobrol dengan orang dekat'], 'sehari-hari', 'ringan'],
            ['Hal kecil yang bikin aku kesel tapi jarang diomongin?', null, 'perasaan', 'dalam'],
            ['Momen kita berdua yang paling aku ingat?', null, 'hubungan', 'dalam'],
            ['Hal yang paling aku khawatirkan soal masa depan?', null, 'perasaan', 'dalam'],
            ['Cara aku paling merasa disayang?', ['Kata-kata manis', 'Waktu berdua', 'Dibantu dan dilayani', 'Pelukan atau sentuhan', 'Hadiah kecil'], 'hubungan', 'dalam'],
            ['Hal yang aku banggakan dari diriku tapi jarang aku ceritakan?', null, 'perasaan', 'dalam'],
            ['Hal dari kamu yang paling bikin aku tenang?', null, 'hubungan', 'dalam'],
            ['Kapan terakhir kali aku merasa sangat bahagia sama kamu?', null, 'hubungan', 'dalam'],
            ['Hal yang pengin aku coba bareng kamu tapi aku malu bilang?', null, 'hubungan', 'nakal'],
            ['Momen paling bikin deg-degan waktu awal-awal kita?', null, 'hubungan', 'nakal'],
            ['Panggilan sayang yang diam-diam paling aku suka?', null, 'hubungan', 'nakal'],
            ['Tipe kencan yang paling bikin aku baper?', ['Romantis tenang', 'Spontan dan seru', 'Petualangan', 'Rebahan berdua'], 'hubungan', 'nakal'],
        ];
    }

    /** Dua Jawaban: semua berpilihan supaya bisa dicocokkan otomatis di server. */
    private static function duaJawaban(): array
    {
        $skala = ['1', '2', '3', '4', '5'];

        return [
            ['Lebih pilih mana: Liburan ke gunung atau Liburan ke pantai?', ['Liburan ke gunung', 'Liburan ke pantai'], 'would you rather', 'ringan'],
            ['Lebih pilih mana: Bangun pagi atau Begadang?', ['Bangun pagi', 'Begadang'], 'would you rather', 'ringan'],
            ['Lebih pilih mana: Masak di rumah atau Makan di luar?', ['Masak di rumah', 'Makan di luar'], 'would you rather', 'ringan'],
            ['Lebih pilih mana: Nonton di bioskop atau Nonton di rumah?', ['Nonton di bioskop', 'Nonton di rumah'], 'would you rather', 'ringan'],
            ['Lebih pilih mana: Kucing atau Anjing?', ['Kucing', 'Anjing'], 'would you rather', 'ringan'],
            ['Seberapa suka kejutan? (1 = nggak suka, 5 = suka banget)', $skala, 'skala', 'ringan'],
            ['Seberapa penting beres-beres rumah tiap hari? (1-5)', $skala, 'skala', 'ringan'],
            ['Seberapa suka acara ramai dengan banyak orang? (1-5)', $skala, 'skala', 'ringan'],
            ['Pendapat: weekend paling enak diisi...', ['Di luar rumah', 'Di rumah berdua', 'Sama keluarga', 'Sama teman'], 'opini', 'ringan'],
            ['Lebih pilih mana: Nabung dulu baru beli atau Nikmati sekarang, nabung belakangan?', ['Nabung dulu baru beli', 'Nikmati sekarang, nabung belakangan'], 'would you rather', 'dalam'],
            ['Seberapa nyaman membicarakan uang dengan pasangan? (1-5)', $skala, 'skala', 'dalam'],
            ['Kalau lagi kesal, aku butuh...', ['Dibiarkan sendiri dulu', 'Langsung diajak ngobrol', 'Dipeluk', 'Dihibur dengan bercanda'], 'opini', 'dalam'],
            ['Pendapat: lebih penting mana dalam hubungan?', ['Komunikasi', 'Waktu berdua', 'Kepercayaan', 'Tujuan hidup yang sama'], 'opini', 'dalam'],
            ['Seberapa sering sebaiknya kita punya waktu khusus berdua? (1 = jarang, 5 = tiap hari)', $skala, 'skala', 'dalam'],
            ['Lebih pilih mana: Selalu jujur walau menyakitkan atau Jujur tapi dipilih waktunya?', ['Selalu jujur walau menyakitkan', 'Jujur tapi dipilih waktunya'], 'would you rather', 'dalam'],
            ['Lebih pilih mana: Dikasih kejutan atau Direncanakan bareng?', ['Dikasih kejutan', 'Direncanakan bareng'], 'would you rather', 'nakal'],
            ['Seberapa sering pengin bermesraan di tempat umum? (1-5)', $skala, 'skala', 'nakal'],
            ['Lebih pilih mana: Malam romantis di rumah atau Dinner mewah di luar?', ['Malam romantis di rumah', 'Dinner mewah di luar'], 'would you rather', 'nakal'],
            ['Seberapa genit aku menurutmu? (1-5, jawab buat diri sendiri)', $skala, 'skala', 'nakal'],
            ['Lebih pilih mana: Pelukan lama atau Ciuman singkat berkali-kali?', ['Pelukan lama', 'Ciuman singkat berkali-kali'], 'would you rather', 'nakal'],
        ];
    }
}
