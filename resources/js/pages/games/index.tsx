import { PageHeader } from '@/components/planner/page-header';
import { Segmented } from '@/components/planner/segmented';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { tanggal } from '@/lib/format';
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';

interface SessionRow {
    id: number;
    type: 'tebak' | 'dua_jawaban';
    level: 'ringan' | 'dalam' | 'nakal';
    status: 'menunggu' | 'berjalan' | 'selesai';
    score: number;
    date: string;
}

const games = {
    tebak: { title: 'Tebak Aku', desc: 'Satu orang menjawab tentang dirinya, pasangan menebak. Bergantian tiap ronde.' },
    dua_jawaban: { title: 'Dua Jawaban', desc: 'Satu soal untuk berdua. Jawab sendiri-sendiri, terbuka barengan setelah dua-duanya mengunci.' },
} as const;

const levelLabel = { ringan: 'Ringan', dalam: 'Dalam', nakal: 'Nakal' } as const;
const statusLabel = { menunggu: 'Menunggu persetujuan', berjalan: 'Sedang berjalan', selesai: 'Selesai' } as const;

export default function GamesIndex({ sessions }: { sessions: SessionRow[] }) {
    const [level, setLevel] = useState<'ringan' | 'dalam' | 'nakal'>('ringan');
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const start = (type: 'tebak' | 'dua_jawaban') =>
        router.post(
            '/permainan',
            { type, level },
            {
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
                onError: (e) => setError(e.type ?? e.level ?? 'Gagal memulai permainan.'),
                onSuccess: () => setError(null),
            },
        );

    return (
        <AppLayout>
            <Head title="Permainan" />
            <div className="space-y-10">
                <PageHeader
                    eyebrow="Permainan"
                    title="Ngobrol sambil main"
                    description="Tujuannya saling kenal lebih dalam, bukan mengejar menang. Skor selalu dihitung berdua."
                />

                <div className="space-y-3">
                    <Segmented
                        label="Level soal"
                        value={level}
                        options={[
                            { value: 'ringan', label: 'Ringan' },
                            { value: 'dalam', label: 'Dalam' },
                            { value: 'nakal', label: 'Nakal' },
                        ]}
                        onChange={setLevel}
                    />
                    <p className="text-ink-faint text-sm">
                        {level === 'nakal'
                            ? 'Level nakal baru mulai setelah pasanganmu setuju.'
                            : 'Level lebih dalam ikut memuat soal level di bawahnya.'}
                    </p>
                    {error && (
                        <p role="alert" className="text-danger text-sm">
                            {error}
                        </p>
                    )}
                </div>

                <div className="grid gap-6 sm:grid-cols-2">
                    {(Object.keys(games) as (keyof typeof games)[]).map((k) => (
                        <section key={k} className="border-line rounded-md border p-6">
                            <h2 className="text-2xl font-medium">{games[k].title}</h2>
                            <p className="text-ink-soft mt-2 text-sm">{games[k].desc}</p>
                            <Button className="mt-5 h-11" disabled={processing} onClick={() => start(k)}>
                                Mulai
                            </Button>
                        </section>
                    ))}
                </div>

                <section aria-labelledby="riwayat">
                    <h2 id="riwayat" className="text-2xl font-medium">
                        Riwayat
                    </h2>
                    {sessions.length === 0 ? (
                        <p className="text-ink-faint mt-3 text-sm">Belum ada permainan.</p>
                    ) : (
                        <ul className="divide-line mt-3 divide-y">
                            {sessions.map((s) => (
                                <li key={s.id}>
                                    <Link href={`/permainan/${s.id}`} className="flex min-h-11 flex-wrap items-center justify-between gap-2 py-3">
                                        <span>
                                            {games[s.type].title} <span className="text-ink-faint text-sm">· {levelLabel[s.level]}</span>
                                        </span>
                                        <span className="text-ink-faint text-sm">
                                            {statusLabel[s.status]} · skor bareng {s.score} · {tanggal(s.date)}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
