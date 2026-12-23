import { TextAreaField } from '@/components/planner/field';
import { PageHeader } from '@/components/planner/page-header';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

interface Answer {
    kind: 'diri' | 'tebakan';
    answer: string;
}

interface Round {
    id: number;
    position: number;
    status: 'jawab' | 'tebak' | 'nilai' | 'terbuka' | 'dilewati';
    question: { text: string; options: string[] | null; category: string | null };
    i_am_answerer: boolean;
    mine: Answer[];
    partner_locked: boolean;
    theirs: Answer[];
    judgement: 'benar' | 'hampir' | 'salah' | null;
    points: number | null;
}

interface Props {
    session: {
        id: number;
        type: 'tebak' | 'dua_jawaban';
        level: string;
        status: 'menunggu' | 'berjalan' | 'selesai';
        i_created: boolean;
        total_rounds: number;
        score: number;
    };
    partner: string | null;
    round: Round | null;
    summary: Round[];
}

const POLL_MS = 4000;

/** Apa yang sedang ditunggu dari saya? false = saya menunggu pasangan (halaman perlu polling). */
function myTurn(session: Props['session'], round: Round | null): boolean {
    if (session.status !== 'berjalan' || !round) return true;
    if (round.status === 'terbuka') return true;
    if (session.type === 'dua_jawaban') return round.mine.length === 0;
    if (round.status === 'jawab') return round.i_am_answerer;
    if (round.status === 'tebak') return !round.i_am_answerer;
    if (round.status === 'nilai') return round.i_am_answerer;
    return true;
}

function AnswerForm({ round }: { round: Round }) {
    const [value, setValue] = useState('');
    const [error, setError] = useState<string | undefined>();
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        setValue('');
        setError(undefined);
    }, [round.id, round.status]);

    const lock = () =>
        router.post(
            `/permainan/ronde/${round.id}/jawab`,
            { answer: value },
            {
                preserveScroll: true,
                onStart: () => setBusy(true),
                onFinish: () => setBusy(false),
                onError: (e) => setError(e.answer),
            },
        );

    return (
        <div className="space-y-4">
            {round.question.options ? (
                <div role="radiogroup" aria-label="Pilih jawaban" className="grid gap-2">
                    {round.question.options.map((o) => (
                        <button
                            key={o}
                            type="button"
                            role="radio"
                            aria-checked={value === o}
                            onClick={() => setValue(o)}
                            className={cn(
                                'min-h-11 rounded-md border px-4 text-left',
                                value === o ? 'border-primary bg-primary text-primary-foreground' : 'border-line hover:border-ink-faint',
                            )}
                        >
                            {o}
                        </button>
                    ))}
                </div>
            ) : (
                <TextAreaField label="Jawabanmu" name="answer" rows={3} maxLength={500} value={value} onChange={(e) => setValue(e.target.value)} />
            )}
            {error && (
                <p role="alert" className="text-danger text-sm">
                    {error}
                </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
                <Button className="h-11" disabled={busy || value.trim() === ''} onClick={lock}>
                    Kunci jawaban
                </Button>
                <SkipButton round={round} />
            </div>
            <p className="text-ink-faint text-sm">Setelah dikunci, jawaban tidak bisa diubah.</p>
        </div>
    );
}

function SkipButton({ round }: { round: Round }) {
    return (
        <Button variant="ghost" className="h-11" onClick={() => router.post(`/permainan/ronde/${round.id}/lewati`, {}, { preserveScroll: true })}>
            Lewati soal
        </Button>
    );
}

function Reveal({ round, type, partner }: { round: Round; type: Props['session']['type']; partner: string | null }) {
    const mine = round.mine[0];
    const theirs = round.theirs[0];
    const label = (a: Answer | undefined, who: 'saya' | 'pasangan') => {
        if (type === 'tebak')
            return a?.kind === 'diri'
                ? who === 'saya'
                    ? 'Jawabanku'
                    : `Jawaban ${partner ?? 'pasangan'}`
                : who === 'saya'
                  ? 'Tebakanku'
                  : `Tebakan ${partner ?? 'pasangan'}`;
        return who === 'saya' ? 'Jawabanku' : `Jawaban ${partner ?? 'pasangan'}`;
    };
    const same = type === 'dua_jawaban' && round.question.options && mine && theirs && mine.answer === theirs.answer;

    return (
        <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
                {[
                    { a: mine, who: 'saya' as const },
                    { a: theirs, who: 'pasangan' as const },
                ].map(({ a, who }) => (
                    <div key={who} className="border-line rounded-md border p-5">
                        <p className="text-ink-faint text-xs tracking-[0.14em] uppercase">{label(a, who)}</p>
                        <p className="mt-2 text-lg whitespace-pre-line">{a?.answer ?? '—'}</p>
                    </div>
                ))}
            </div>
            {type === 'dua_jawaban' && round.question.options && (
                <p className="text-lg font-medium">{same ? 'Sehati! +1' : 'Beda. Kenapa kamu milih itu? Ceritain ke pasanganmu.'}</p>
            )}
            {type === 'tebak' && round.judgement && (
                <p className="text-lg font-medium">
                    {round.judgement === 'benar' ? 'Tepat!' : round.judgement === 'hampir' ? 'Hampir!' : 'Belum pas.'}
                    {round.points ? ` +${round.points} buat berdua` : ''}
                </p>
            )}
            <Button className="h-11" onClick={() => router.post(`/permainan/ronde/${round.id}/lanjut`, {}, { preserveScroll: true })}>
                Lanjut
            </Button>
        </div>
    );
}

function RoundView({ session, round, partner }: { session: Props['session']; round: Round; partner: string | null }) {
    const who = partner ?? 'pasangan';
    const waiting = !myTurn(session, round);
    const ownTruth = round.mine.find((a) => a.kind === 'diri');

    let body: React.ReactNode;
    if (round.status === 'terbuka') {
        body = <Reveal round={round} type={session.type} partner={partner} />;
    } else if (round.status === 'nilai' && round.i_am_answerer) {
        const guess = round.theirs[0];
        body = (
            <div className="space-y-4">
                <div className="border-line rounded-md border p-5">
                    <p className="text-ink-faint text-xs tracking-[0.14em] uppercase">Jawabanmu</p>
                    <p className="mt-2 whitespace-pre-line">{ownTruth?.answer}</p>
                </div>
                <div className="border-line rounded-md border p-5">
                    <p className="text-ink-faint text-xs tracking-[0.14em] uppercase">Tebakan {who}</p>
                    <p className="mt-2 whitespace-pre-line">{guess?.answer}</p>
                </div>
                <p className="text-ink-soft text-sm">Seberapa dekat tebakannya?</p>
                <div className="flex flex-wrap gap-2">
                    {(['benar', 'hampir', 'salah'] as const).map((r) => (
                        <Button
                            key={r}
                            variant="outline"
                            className="h-11"
                            onClick={() => router.post(`/permainan/ronde/${round.id}/nilai`, { result: r }, { preserveScroll: true })}
                        >
                            {r === 'benar' ? 'Benar' : r === 'hampir' ? 'Hampir' : 'Salah'}
                        </Button>
                    ))}
                </div>
            </div>
        );
    } else if (!waiting) {
        body = <AnswerForm round={round} />;
    } else {
        body = (
            <div className="space-y-3" aria-live="polite">
                <p className="text-lg">Nunggu {who}…</p>
                <p className="text-ink-faint text-sm">
                    {round.mine.length > 0 ? 'Jawabanmu sudah terkunci. ' : ''}
                    {round.partner_locked ? `${who} sudah menjawab.` : `${who} belum menjawab.`}
                </p>
                <SkipButton round={round} />
            </div>
        );
    }

    let hint = '';
    if (session.type === 'tebak' && round.status !== 'terbuka') {
        hint = round.i_am_answerer ? 'Jawab tentang dirimu.' : `Tebak jawaban ${who}.`;
        if (round.status === 'jawab' && !round.i_am_answerer) hint = `${who} sedang menjawab tentang dirinya. Kamu menebak setelahnya.`;
    }

    return (
        <section className="space-y-6" aria-labelledby="soal">
            <p className="text-ink-faint text-sm">
                Ronde {round.position} dari {session.total_rounds}
            </p>
            <h2 id="soal" className="text-3xl leading-snug font-medium sm:text-4xl">
                {round.question.text}
            </h2>
            {hint && <p className="text-ink-soft">{hint}</p>}
            {body}
        </section>
    );
}

export default function GamesShow({ session, partner, round, summary }: Props) {
    const waiting = session.status === 'menunggu' || (session.status === 'berjalan' && !myTurn(session, round));

    // Polling ringan: hanya saat menunggu pasangan. Jawaban pasangan disaring di server, bukan di sini.
    useEffect(() => {
        if (!waiting) return;
        const t = setInterval(() => router.reload({ only: ['session', 'round', 'summary'] }), POLL_MS);
        return () => clearInterval(t);
    }, [waiting]);

    const title = session.type === 'tebak' ? 'Tebak Aku' : 'Dua Jawaban';

    return (
        <AppLayout>
            <Head title={title} />
            <div className="space-y-8">
                <PageHeader eyebrow={`Permainan · level ${session.level}`} title={title} description={`Skor bareng: ${session.score}`} />

                {session.status === 'menunggu' && (
                    <section className="space-y-4">
                        {session.i_created ? (
                            <p className="text-lg">Level nakal baru mulai setelah {partner ?? 'pasanganmu'} setuju. Nunggu dulu ya…</p>
                        ) : (
                            <>
                                <p className="text-lg">{partner ?? 'Pasanganmu'} ngajak main level nakal. Mau lanjut?</p>
                                <div className="flex gap-2">
                                    <Button className="h-11" onClick={() => router.post(`/permainan/${session.id}/setuju`)}>
                                        Setuju
                                    </Button>
                                    <Button variant="outline" className="h-11" onClick={() => router.delete(`/permainan/${session.id}/tolak`)}>
                                        Tidak dulu
                                    </Button>
                                </div>
                            </>
                        )}
                    </section>
                )}

                {session.status === 'berjalan' && round && <RoundView session={session} round={round} partner={partner} />}

                {session.status === 'selesai' && (
                    <section className="space-y-6">
                        <p className="text-2xl font-medium">Selesai. Skor bareng {session.score}.</p>
                        <p className="text-ink-soft">Pilih satu soal dari daftar ini buat dibahas lebih lanjut berdua.</p>
                        <ul className="divide-line divide-y">
                            {summary.map((r) => (
                                <li key={r.id} className="py-4">
                                    <p className="font-medium">{r.question.text}</p>
                                    <p className="text-ink-soft mt-1 text-sm">
                                        {[...r.mine, ...r.theirs].map((a) => a.answer).join('  ·  ')}
                                        {r.points ? `  (+${r.points})` : ''}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                <Link href="/permainan" className="text-ink-soft inline-block text-sm underline">
                    Kembali ke lobi
                </Link>
            </div>
        </AppLayout>
    );
}
