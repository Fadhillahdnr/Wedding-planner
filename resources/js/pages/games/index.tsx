import { BouncingDots, CountUp, EASE, FloatingHearts } from '@/components/games/bits';
import AppLayout from '@/layouts/app-layout';
import { tanggal } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowRight, Feather, Flame, Heart, Loader2, MessageCircleHeart, Sprout, Swords, Trophy } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useState } from 'react';

type Level = 'ringan' | 'dalam' | 'nakal';
type GameType = 'tebak' | 'dua_jawaban';

interface SessionRow {
    id: number;
    type: GameType;
    level: Level;
    status: 'menunggu' | 'berjalan' | 'selesai';
    score: number;
    date: string;
}

const games = {
    tebak: {
        title: 'Tebak Aku',
        desc: 'Satu orang menjawab tentang dirinya, pasangan menebak. Bergantian tiap ronde.',
        tag: 'Bergantian tiap ronde',
        icon: MessageCircleHeart,
        tone: 'from-blush to-coral/70',
    },
    dua_jawaban: {
        title: 'Dua Jawaban',
        desc: 'Satu soal untuk berdua. Jawab sendiri-sendiri, terbuka barengan setelah dua-duanya mengunci.',
        tag: 'Terbuka barengan',
        icon: Swords,
        tone: 'from-aqua to-mint',
    },
} as const;

const levels: { value: Level; label: string; hint: string; icon: typeof Feather }[] = [
    { value: 'ringan', label: 'Ringan', hint: 'Santai, buat pemanasan', icon: Sprout },
    { value: 'dalam', label: 'Dalam', hint: 'Mulai ngobrol yang serius', icon: Feather },
    { value: 'nakal', label: 'Nakal', hint: 'Perlu pasangan setuju dulu', icon: Flame },
];

const levelLabel = { ringan: 'Ringan', dalam: 'Dalam', nakal: 'Nakal' } as const;
const statusLabel = { menunggu: 'Menunggu persetujuan', berjalan: 'Sedang berjalan', selesai: 'Selesai' } as const;
const statusTone = {
    menunggu: 'bg-amber-soft text-amber',
    berjalan: 'bg-brand-soft text-brand',
    selesai: 'bg-sage-soft text-sage',
} as const;

const list = { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } } };
const item = { hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } } };

export default function GamesIndex({ sessions }: { sessions: SessionRow[] }) {
    const [level, setLevel] = useState<Level>('ringan');
    const [starting, setStarting] = useState<GameType | null>(null);
    const [error, setError] = useState<string | null>(null);

    const totalScore = sessions.reduce((n, s) => n + s.score, 0);
    const finished = sessions.filter((s) => s.status === 'selesai').length;

    const start = (type: GameType) =>
        router.post(
            '/permainan',
            { type, level },
            {
                onStart: () => setStarting(type),
                onFinish: () => setStarting(null),
                onError: (e) => setError(e.type ?? e.level ?? 'Gagal memulai permainan.'),
                onSuccess: () => setError(null),
            },
        );

    return (
        <AppLayout>
            <Head title="Permainan" />
            <MotionConfig reducedMotion="user">
                <div className="space-y-12">
                    {/* Hero */}
                    <motion.header
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, ease: EASE }}
                        className="from-blush/70 via-ivory to-mint text-plum relative overflow-hidden rounded-3xl bg-gradient-to-br p-6 sm:p-10"
                    >
                        <FloatingHearts />
                        <div className="relative max-w-2xl">
                            <p className="text-plum/70 mb-2 text-xs tracking-[0.14em] uppercase">Permainan</p>
                            <h1 className="text-4xl leading-tight font-medium sm:text-5xl">Ngobrol sambil main</h1>
                            <p className="text-plum/80 mt-3 max-w-prose">
                                Tujuannya saling kenal lebih dalam, bukan mengejar menang. Skor selalu dihitung berdua.
                            </p>
                        </div>
                        <div className="relative mt-6 flex flex-wrap gap-3">
                            <div className="bg-ivory/70 flex items-center gap-3 rounded-2xl px-4 py-3 backdrop-blur">
                                <Trophy className="text-brand size-5" aria-hidden />
                                <div>
                                    <p className="text-2xl leading-none font-medium">
                                        <CountUp value={totalScore} />
                                    </p>
                                    <p className="text-plum/70 text-xs">skor bareng</p>
                                </div>
                            </div>
                            <div className="bg-ivory/70 flex items-center gap-3 rounded-2xl px-4 py-3 backdrop-blur">
                                <Heart className="text-brand size-5 fill-current" aria-hidden />
                                <div>
                                    <p className="text-2xl leading-none font-medium">
                                        <CountUp value={finished} />
                                    </p>
                                    <p className="text-plum/70 text-xs">permainan selesai</p>
                                </div>
                            </div>
                        </div>
                    </motion.header>

                    {/* Level */}
                    <motion.section variants={list} initial="hidden" animate="show" aria-labelledby="level-judul" className="space-y-4">
                        <motion.h2 variants={item} id="level-judul" className="text-2xl font-medium">
                            1. Pilih level soal
                        </motion.h2>
                        <div role="radiogroup" aria-labelledby="level-judul" className="grid gap-3 sm:grid-cols-3">
                            {levels.map((l) => {
                                const active = level === l.value;
                                return (
                                    <motion.button
                                        key={l.value}
                                        variants={item}
                                        type="button"
                                        role="radio"
                                        aria-checked={active}
                                        onClick={() => setLevel(l.value)}
                                        whileHover={{ y: -4 }}
                                        whileTap={{ scale: 0.97 }}
                                        className={cn(
                                            'border-line bg-card relative min-h-11 overflow-hidden rounded-2xl border p-4 text-left transition-colors',
                                            active ? 'border-brand' : 'hover:border-line-strong',
                                        )}
                                    >
                                        {active && (
                                            <motion.span
                                                layoutId="level-aktif"
                                                className="bg-brand-soft absolute inset-0"
                                                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                                            />
                                        )}
                                        <span className="relative flex items-center gap-3">
                                            <motion.span
                                                animate={active ? { rotate: [0, -12, 12, 0], scale: [1, 1.2, 1] } : { rotate: 0, scale: 1 }}
                                                transition={{ duration: 0.5 }}
                                                className={cn(
                                                    'flex size-10 shrink-0 items-center justify-center rounded-full',
                                                    active ? 'bg-primary text-primary-foreground' : 'bg-sunk text-ink-soft',
                                                )}
                                            >
                                                <l.icon className="size-5" aria-hidden />
                                            </motion.span>
                                            <span>
                                                <span className="block text-lg leading-tight font-medium">{l.label}</span>
                                                <span className="text-ink-soft block text-sm">{l.hint}</span>
                                            </span>
                                        </span>
                                    </motion.button>
                                );
                            })}
                        </div>
                        <p className="text-ink-faint min-h-5 text-sm" aria-live="polite">
                            {level === 'nakal'
                                ? 'Level nakal baru mulai setelah pasanganmu setuju.'
                                : 'Level lebih dalam ikut memuat soal level di bawahnya.'}
                        </p>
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
                    </motion.section>

                    {/* Pilih game */}
                    <motion.section variants={list} initial="hidden" animate="show" aria-labelledby="game-judul" className="space-y-4">
                        <motion.h2 variants={item} id="game-judul" className="text-2xl font-medium">
                            2. Pilih permainan
                        </motion.h2>
                        <div className="grid gap-5 sm:grid-cols-2">
                            {(Object.keys(games) as GameType[]).map((k) => {
                                const g = games[k];
                                const loading = starting === k;
                                return (
                                    <motion.div
                                        key={k}
                                        variants={item}
                                        whileHover={{ y: -8, rotate: k === 'tebak' ? -0.6 : 0.6 }}
                                        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                                        className={cn('text-plum group relative overflow-hidden rounded-3xl bg-gradient-to-br p-6 sm:p-7', g.tone)}
                                    >
                                        <motion.span
                                            aria-hidden
                                            className="bg-ivory/30 absolute -top-10 -right-10 size-40 rounded-full"
                                            animate={{ scale: [1, 1.15, 1] }}
                                            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                                        />
                                        <motion.span
                                            className="bg-ivory/70 relative flex size-14 items-center justify-center rounded-2xl"
                                            whileHover={{ rotate: 12, scale: 1.1 }}
                                        >
                                            <g.icon className="size-7" aria-hidden />
                                        </motion.span>
                                        <h3 className="relative mt-5 text-3xl font-medium">{g.title}</h3>
                                        <p className="text-plum/80 relative mt-2 text-sm">{g.desc}</p>
                                        <span className="bg-ivory/60 relative mt-4 inline-block rounded-full px-3 py-1 text-xs">{g.tag}</span>
                                        <motion.button
                                            type="button"
                                            disabled={starting !== null}
                                            onClick={() => start(k)}
                                            whileTap={{ scale: 0.96 }}
                                            className="bg-plum text-ivory relative mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl text-base font-medium disabled:opacity-60"
                                        >
                                            {loading ? (
                                                <>
                                                    <Loader2 className="size-5 animate-spin" aria-hidden />
                                                    Menyiapkan soal
                                                </>
                                            ) : (
                                                <>
                                                    Mulai main
                                                    <ArrowRight
                                                        className="size-5 transition-transform duration-200 group-hover:translate-x-1.5"
                                                        aria-hidden
                                                    />
                                                </>
                                            )}
                                        </motion.button>
                                    </motion.div>
                                );
                            })}
                        </div>
                    </motion.section>

                    {/* Riwayat */}
                    <section aria-labelledby="riwayat" className="space-y-4">
                        <h2 id="riwayat" className="text-2xl font-medium">
                            Riwayat
                        </h2>
                        {sessions.length === 0 ? (
                            <div className="border-line flex flex-col items-center gap-3 rounded-3xl border border-dashed px-6 py-12 text-center">
                                <motion.span
                                    animate={{ y: [0, -8, 0] }}
                                    transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                                    className="text-coral"
                                >
                                    <Heart className="size-10 fill-current" aria-hidden />
                                </motion.span>
                                <p className="text-lg font-medium">Belum ada permainan</p>
                                <p className="text-ink-soft text-sm">Pilih permainan di atas, hasilnya bakal nongol di sini.</p>
                            </div>
                        ) : (
                            <motion.ul
                                className="space-y-3"
                                initial="hidden"
                                whileInView="show"
                                viewport={{ once: true, margin: '-40px' }}
                                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}
                            >
                                {sessions.map((s) => {
                                    const g = games[s.type];
                                    return (
                                        <motion.li key={s.id} variants={item}>
                                            <motion.div whileHover={{ x: 6 }} whileTap={{ scale: 0.99 }}>
                                                <Link
                                                    href={`/permainan/${s.id}`}
                                                    className="border-line bg-card hover:border-line-strong group flex min-h-16 flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border p-4 transition-colors"
                                                >
                                                    <span
                                                        className={cn(
                                                            'text-plum flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br',
                                                            g.tone,
                                                        )}
                                                    >
                                                        <g.icon className="size-5" aria-hidden />
                                                    </span>
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block font-medium">
                                                            {g.title}{' '}
                                                            <span className="text-ink-faint text-sm font-normal">· {levelLabel[s.level]}</span>
                                                        </span>
                                                        <span className="text-ink-faint block text-sm">{tanggal(s.date)}</span>
                                                    </span>
                                                    <span
                                                        className={cn(
                                                            'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs',
                                                            statusTone[s.status],
                                                        )}
                                                    >
                                                        {s.status === 'berjalan' && <BouncingDots />}
                                                        {statusLabel[s.status]}
                                                    </span>
                                                    <span className="text-brand flex items-center gap-1 text-sm font-medium">
                                                        <Heart className="size-4 fill-current" aria-hidden />
                                                        <span className="sr-only">Skor bareng </span>
                                                        {s.score}
                                                    </span>
                                                    <ArrowRight
                                                        className="text-ink-faint size-5 transition-transform duration-200 group-hover:translate-x-1"
                                                        aria-hidden
                                                    />
                                                </Link>
                                            </motion.div>
                                        </motion.li>
                                    );
                                })}
                            </motion.ul>
                        )}
                    </section>
                </div>
            </MotionConfig>
        </AppLayout>
    );
}
