import { BouncingDots, CountUp, EASE, FloatingHearts, HeartBurst, PulseHeart, SplitText } from '@/components/games/bits';
import { TextAreaField } from '@/components/planner/field';
import AppLayout from '@/layouts/app-layout';
import { cn } from '@/lib/utils';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Check, Flame, Heart, Loader2, Lock, PartyPopper, SkipForward, Target, X } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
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
const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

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

/** Tombol besar yang menekan dan berpendar saat diarahkan. */
function BigButton({
    children,
    onClick,
    disabled,
    variant = 'solid',
    className,
}: {
    children: React.ReactNode;
    onClick: () => void;
    disabled?: boolean;
    variant?: 'solid' | 'soft';
    className?: string;
}) {
    return (
        <motion.button
            type="button"
            onClick={onClick}
            disabled={disabled}
            whileHover={disabled ? undefined : { y: -3 }}
            whileTap={disabled ? undefined : { scale: 0.95 }}
            className={cn(
                'inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-6 text-base font-medium disabled:opacity-50',
                variant === 'solid' ? 'bg-primary text-primary-foreground' : 'border-line bg-card hover:border-line-strong border',
                className,
            )}
        >
            {children}
        </motion.button>
    );
}

function SkipButton({ round }: { round: Round }) {
    const [busy, setBusy] = useState(false);

    return (
        <BigButton
            variant="soft"
            disabled={busy}
            onClick={() =>
                router.post(
                    `/permainan/ronde/${round.id}/lewati`,
                    {},
                    {
                        preserveScroll: true,
                        onStart: () => setBusy(true),
                        onFinish: () => setBusy(false),
                        // Ronde sudah berubah di sisi pasangan: muat ulang supaya layar ikut terbaru.
                        onError: () => router.reload({ only: ['session', 'round', 'summary'] }),
                    },
                )
            }
        >
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <SkipForward className="size-4" aria-hidden />}
            Lewati soal
        </BigButton>
    );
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
        <div className="space-y-5">
            {round.question.options ? (
                <div role="radiogroup" aria-label="Pilih jawaban" className="grid gap-3">
                    {round.question.options.map((o, i) => {
                        const active = value === o;
                        return (
                            <motion.button
                                key={o}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                onClick={() => setValue(o)}
                                initial={{ opacity: 0, x: -24 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.15 + i * 0.07, duration: 0.4, ease: EASE }}
                                whileHover={{ x: 6 }}
                                whileTap={{ scale: 0.98 }}
                                className={cn(
                                    'relative flex min-h-14 items-center gap-3 overflow-hidden rounded-2xl border px-4 py-3 text-left transition-colors',
                                    active ? 'border-brand' : 'border-line bg-card hover:border-line-strong',
                                )}
                            >
                                {active && (
                                    <motion.span
                                        layoutId="opsi-aktif"
                                        className="bg-brand-soft absolute inset-0"
                                        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                                    />
                                )}
                                <span
                                    className={cn(
                                        'relative flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-medium transition-colors',
                                        active ? 'bg-primary text-primary-foreground' : 'bg-sunk text-ink-soft',
                                    )}
                                >
                                    <AnimatePresence mode="wait" initial={false}>
                                        {active ? (
                                            <motion.span
                                                key="cek"
                                                initial={{ scale: 0, rotate: -90 }}
                                                animate={{ scale: 1, rotate: 0 }}
                                                exit={{ scale: 0 }}
                                            >
                                                <Check className="size-4" aria-hidden />
                                            </motion.span>
                                        ) : (
                                            <motion.span key="huruf" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                                                {OPTION_LETTERS[i] ?? i + 1}
                                            </motion.span>
                                        )}
                                    </AnimatePresence>
                                </span>
                                <span className="relative">{o}</span>
                            </motion.button>
                        );
                    })}
                </div>
            ) : (
                <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.4, ease: EASE }}>
                    <TextAreaField
                        label="Jawabanmu"
                        name="answer"
                        rows={3}
                        maxLength={500}
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                    />
                    <p className="text-ink-faint mt-1 text-right text-xs">
                        <span className="num">{value.length}</span>/500
                    </p>
                </motion.div>
            )}
            <AnimatePresence>
                {error && (
                    <motion.p
                        role="alert"
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: [0, -6, 6, -3, 0] }}
                        exit={{ opacity: 0 }}
                        className="text-danger bg-danger-soft rounded-xl px-4 py-2 text-sm"
                    >
                        {error}
                    </motion.p>
                )}
            </AnimatePresence>
            <div className="flex flex-wrap items-center gap-3">
                <BigButton disabled={busy || value.trim() === ''} onClick={lock}>
                    {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Lock className="size-4" aria-hidden />}
                    Kunci jawaban
                </BigButton>
                <SkipButton round={round} />
            </div>
            <p className="text-ink-faint text-sm">Setelah dikunci, jawaban tidak bisa diubah.</p>
        </div>
    );
}

function AnswerCard({ label, text, index, tone }: { label: string; text: string; index: number; tone: string }) {
    return (
        <motion.div
            initial={{ opacity: 0, rotateY: -80, y: 20 }}
            animate={{ opacity: 1, rotateY: 0, y: 0 }}
            transition={{ delay: 0.15 + index * 0.35, duration: 0.6, ease: EASE }}
            style={{ transformPerspective: 900 }}
            className={cn('text-plum rounded-3xl bg-gradient-to-br p-5', tone)}
        >
            <p className="text-plum/70 text-xs tracking-[0.14em] uppercase">{label}</p>
            <p className="mt-2 text-lg whitespace-pre-line">{text}</p>
        </motion.div>
    );
}

function Verdict({ good, children, points }: { good: boolean; children: React.ReactNode; points?: number | null }) {
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.95, type: 'spring', stiffness: 260, damping: 14 }}
            className="relative flex flex-wrap items-center gap-3 py-2"
        >
            {good && <HeartBurst />}
            <span
                className={cn('flex size-11 items-center justify-center rounded-full', good ? 'bg-sage-soft text-sage' : 'bg-amber-soft text-amber')}
            >
                {good ? <Heart className="size-5 fill-current" aria-hidden /> : <Target className="size-5" aria-hidden />}
            </span>
            <p className="text-2xl font-medium">{children}</p>
            {points ? (
                <motion.span
                    initial={{ y: 12, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 1.3 }}
                    className="bg-brand-soft text-brand rounded-full px-3 py-1 text-sm font-medium"
                >
                    +{points} buat berdua
                </motion.span>
            ) : null}
        </motion.div>
    );
}

function Reveal({ round, type, partner }: { round: Round; type: Props['session']['type']; partner: string | null }) {
    const mine = round.mine[0];
    const theirs = round.theirs[0];
    const who = partner ?? 'pasangan';
    const label = (a: Answer | undefined, mineSide: boolean) => {
        if (type === 'tebak') {
            const truth = a?.kind === 'diri';
            return mineSide ? (truth ? 'Jawabanku' : 'Tebakanku') : truth ? `Jawaban ${who}` : `Tebakan ${who}`;
        }
        return mineSide ? 'Jawabanku' : `Jawaban ${who}`;
    };
    const same = type === 'dua_jawaban' && round.question.options && mine && theirs && mine.answer === theirs.answer;

    return (
        <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
                <AnswerCard label={label(mine, true)} text={mine?.answer ?? '—'} index={0} tone="from-blush/80 to-coral/60" />
                <AnswerCard label={label(theirs, false)} text={theirs?.answer ?? '—'} index={1} tone="from-aqua/80 to-mint" />
            </div>
            {type === 'dua_jawaban' && round.question.options && (
                <Verdict good={!!same} points={same ? 1 : null}>
                    {same ? 'Sehati!' : 'Beda. Kenapa kamu milih itu? Ceritain ke pasanganmu.'}
                </Verdict>
            )}
            {type === 'tebak' && round.judgement && (
                <Verdict good={round.judgement !== 'salah'} points={round.points}>
                    {round.judgement === 'benar' ? 'Tepat!' : round.judgement === 'hampir' ? 'Hampir!' : 'Belum pas.'}
                </Verdict>
            )}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5 }}>
                <BigButton onClick={() => router.post(`/permainan/ronde/${round.id}/lanjut`, {}, { preserveScroll: true })}>
                    Lanjut
                    <ArrowRight className="size-5" aria-hidden />
                </BigButton>
            </motion.div>
        </div>
    );
}

const judgeOptions = [
    { value: 'benar', label: 'Benar', hint: 'Persis banget', icon: Check, tone: 'bg-sage-soft text-sage' },
    { value: 'hampir', label: 'Hampir', hint: 'Dikit lagi', icon: Target, tone: 'bg-amber-soft text-amber' },
    { value: 'salah', label: 'Salah', hint: 'Belum pas', icon: X, tone: 'bg-danger-soft text-danger' },
] as const;

function Judge({ round, who }: { round: Round; who: string }) {
    const ownTruth = round.mine.find((a) => a.kind === 'diri');
    const guess = round.theirs[0];
    const [sent, setSent] = useState<string | null>(null);

    return (
        <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
                <AnswerCard label="Jawabanmu" text={ownTruth?.answer ?? '—'} index={0} tone="from-blush/80 to-coral/60" />
                <AnswerCard label={`Tebakan ${who}`} text={guess?.answer ?? '—'} index={1} tone="from-aqua/80 to-mint" />
            </div>
            <p className="text-ink-soft">Seberapa dekat tebakannya?</p>
            <div className="grid gap-3 sm:grid-cols-3">
                {judgeOptions.map((r, i) => (
                    <motion.button
                        key={r.value}
                        type="button"
                        disabled={sent !== null}
                        onClick={() => {
                            setSent(r.value);
                            router.post(
                                `/permainan/ronde/${round.id}/nilai`,
                                { result: r.value },
                                { preserveScroll: true, onError: () => setSent(null) },
                            );
                        }}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0, scale: sent === r.value ? 1.05 : 1 }}
                        transition={{ delay: 0.9 + i * 0.1, duration: 0.4, ease: EASE }}
                        whileHover={{ y: -5 }}
                        whileTap={{ scale: 0.94 }}
                        className={cn('flex min-h-20 flex-col items-center justify-center gap-1 rounded-2xl p-4 disabled:opacity-60', r.tone)}
                    >
                        <r.icon className="size-6" aria-hidden />
                        <span className="text-lg font-medium">{r.label}</span>
                        <span className="text-xs opacity-80">{r.hint}</span>
                    </motion.button>
                ))}
            </div>
        </div>
    );
}

function Waiting({ round, who }: { round: Round; who: string }) {
    return (
        <div className="bg-card border-line flex flex-col items-center gap-4 rounded-3xl border px-6 py-10 text-center" aria-live="polite">
            <PulseHeart />
            <p className="text-2xl font-medium">
                Nunggu {who} <BouncingDots />
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
                {round.mine.length > 0 && (
                    <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="bg-sage-soft text-sage inline-flex items-center gap-1.5 rounded-full px-3 py-1"
                    >
                        <Lock className="size-3.5" aria-hidden /> Jawabanmu terkunci
                    </motion.span>
                )}
                <span
                    className={cn(
                        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 transition-colors',
                        round.partner_locked ? 'bg-sage-soft text-sage' : 'bg-sunk text-ink-soft',
                    )}
                >
                    {round.partner_locked ? <Check className="size-3.5" aria-hidden /> : <Loader2 className="size-3.5 animate-spin" aria-hidden />}
                    {round.partner_locked ? `${who} sudah menjawab` : `${who} belum menjawab`}
                </span>
            </div>
            <SkipButton round={round} />
        </div>
    );
}

function RoundProgress({ position, total }: { position: number; total: number }) {
    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
                <p className="text-ink-soft">
                    Ronde <span className="num font-medium">{position}</span> dari <span className="num">{total}</span>
                </p>
            </div>
            <div
                className="flex gap-1.5"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={position}
                aria-label="Progres ronde"
            >
                {Array.from({ length: total }, (_, i) => (
                    <div key={i} className="bg-sunk h-2 flex-1 overflow-hidden rounded-full">
                        <motion.div
                            className={cn('h-full origin-left rounded-full', i + 1 < position ? 'bg-sage' : 'bg-primary')}
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: i + 1 <= position ? 1 : 0 }}
                            transition={{ duration: 0.6, delay: i * 0.03, ease: EASE }}
                        />
                    </div>
                ))}
            </div>
        </div>
    );
}

function RoundView({ session, round, partner }: { session: Props['session']; round: Round; partner: string | null }) {
    const who = partner ?? 'pasangan';
    const waiting = !myTurn(session, round);

    let body: React.ReactNode;
    if (round.status === 'terbuka') {
        body = <Reveal round={round} type={session.type} partner={partner} />;
    } else if (round.status === 'nilai' && round.i_am_answerer) {
        body = <Judge round={round} who={who} />;
    } else if (!waiting) {
        body = <AnswerForm round={round} />;
    } else {
        body = <Waiting round={round} who={who} />;
    }

    let hint = '';
    if (session.type === 'tebak' && round.status !== 'terbuka') {
        hint = round.i_am_answerer ? 'Jawab tentang dirimu.' : `Tebak jawaban ${who}.`;
        if (round.status === 'jawab' && !round.i_am_answerer) hint = `${who} sedang menjawab tentang dirinya. Kamu menebak setelahnya.`;
    }

    return (
        <section className="space-y-6" aria-labelledby="soal">
            <RoundProgress position={round.position} total={session.total_rounds} />
            <AnimatePresence mode="wait">
                <motion.div
                    key={round.id}
                    initial={{ opacity: 0, x: 48 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -48 }}
                    transition={{ duration: 0.35, ease: EASE }}
                    className="space-y-6"
                >
                    <div className="space-y-3">
                        {round.question.category && (
                            <span className="bg-brand-soft text-brand inline-block rounded-full px-3 py-1 text-xs tracking-[0.1em] uppercase">
                                {round.question.category}
                            </span>
                        )}
                        <h2 id="soal" className="text-3xl leading-snug font-medium sm:text-4xl">
                            <SplitText text={round.question.text} />
                        </h2>
                        {hint && (
                            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="text-ink-soft">
                                {hint}
                            </motion.p>
                        )}
                    </div>
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                            key={`${round.status}-${waiting}`}
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.28, ease: EASE }}
                        >
                            {body}
                        </motion.div>
                    </AnimatePresence>
                </motion.div>
            </AnimatePresence>
        </section>
    );
}

function Finished({ session, summary }: { session: Props['session']; summary: Round[] }) {
    return (
        <section className="space-y-8">
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 18 }}
                className="from-blush/80 via-ivory to-mint text-plum relative overflow-hidden rounded-3xl bg-gradient-to-br px-6 py-10 text-center"
            >
                <FloatingHearts />
                <div className="relative flex justify-center">
                    <motion.span
                        initial={{ scale: 0, rotate: -40 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ delay: 0.2, type: 'spring', stiffness: 260, damping: 12 }}
                        className="bg-ivory/80 text-brand flex size-20 items-center justify-center rounded-full"
                    >
                        <PartyPopper className="size-10" aria-hidden />
                    </motion.span>
                    <HeartBurst count={22} />
                </div>
                <p className="relative mt-4 text-sm tracking-[0.14em] uppercase opacity-70">Selesai</p>
                <p className="relative mt-1 text-5xl font-medium">
                    <CountUp value={session.score} />
                </p>
                <p className="relative mt-1 opacity-80">skor bareng, dihitung berdua</p>
            </motion.div>

            <div className="space-y-3">
                <p className="text-ink-soft">Pilih satu soal dari daftar ini buat dibahas lebih lanjut berdua.</p>
                <motion.ul
                    className="space-y-3"
                    initial="hidden"
                    animate="show"
                    variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.4 } } }}
                >
                    {summary.map((r) => (
                        <motion.li
                            key={r.id}
                            variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } } }}
                            whileHover={{ x: 6 }}
                            className="border-line bg-card rounded-2xl border p-4"
                        >
                            <p className="font-medium">{r.question.text}</p>
                            <div className="mt-2 flex flex-wrap gap-2">
                                {[...r.mine, ...r.theirs].map((a, i) => (
                                    <span key={i} className="bg-sunk text-ink-soft rounded-full px-3 py-1 text-sm">
                                        {a.answer}
                                    </span>
                                ))}
                                {r.points ? (
                                    <span className="bg-brand-soft text-brand rounded-full px-3 py-1 text-sm font-medium">+{r.points}</span>
                                ) : null}
                            </div>
                        </motion.li>
                    ))}
                </motion.ul>
            </div>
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
            <MotionConfig reducedMotion="user">
                <div className="space-y-8">
                    <motion.header
                        initial={{ opacity: 0, y: -16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, ease: EASE }}
                        className="flex flex-wrap items-end justify-between gap-4"
                    >
                        <div>
                            <p className="text-ink-faint mb-2 text-xs tracking-[0.14em] uppercase">Permainan · level {session.level}</p>
                            <h1 className="text-4xl leading-tight font-medium sm:text-5xl">{title}</h1>
                        </div>
                        <div className="bg-brand-soft text-brand flex items-center gap-2 rounded-2xl px-4 py-2" aria-label="Skor bareng">
                            <Heart className="size-5 fill-current" aria-hidden />
                            <span className="text-3xl leading-none font-medium">
                                <CountUp value={session.score} />
                            </span>
                            <span className="text-sm">skor bareng</span>
                        </div>
                    </motion.header>

                    {session.status === 'menunggu' && (
                        <motion.section
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ ease: EASE }}
                            className="bg-card border-line flex flex-col items-center gap-5 rounded-3xl border px-6 py-10 text-center"
                        >
                            <motion.span
                                animate={{ rotate: [-6, 6, -6], scale: [1, 1.1, 1] }}
                                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                                className="bg-amber-soft text-amber flex size-16 items-center justify-center rounded-full"
                            >
                                <Flame className="size-8" aria-hidden />
                            </motion.span>
                            {session.i_created ? (
                                <p className="text-xl">
                                    Level nakal baru mulai setelah {partner ?? 'pasanganmu'} setuju. Nunggu dulu ya <BouncingDots />
                                </p>
                            ) : (
                                <>
                                    <p className="text-xl">{partner ?? 'Pasanganmu'} ngajak main level nakal. Mau lanjut?</p>
                                    <div className="flex flex-wrap justify-center gap-3">
                                        <BigButton onClick={() => router.post(`/permainan/${session.id}/setuju`)}>
                                            <Check className="size-5" aria-hidden />
                                            Setuju
                                        </BigButton>
                                        <BigButton variant="soft" onClick={() => router.delete(`/permainan/${session.id}/tolak`)}>
                                            Tidak dulu
                                        </BigButton>
                                    </div>
                                </>
                            )}
                        </motion.section>
                    )}

                    {session.status === 'berjalan' && round && <RoundView session={session} round={round} partner={partner} />}

                    {session.status === 'selesai' && <Finished session={session} summary={summary} />}

                    <Link href="/permainan" className="text-ink-soft hover:text-ink group inline-flex min-h-11 items-center gap-2 text-sm">
                        <ArrowLeft className="size-4 transition-transform duration-200 group-hover:-translate-x-1" aria-hidden />
                        Kembali ke lobi
                    </Link>
                </div>
            </MotionConfig>
        </AppLayout>
    );
}
