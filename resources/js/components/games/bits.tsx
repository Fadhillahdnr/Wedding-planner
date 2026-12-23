import { cn } from '@/lib/utils';
import { Heart } from 'lucide-react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { useEffect, useMemo } from 'react';

export const EASE = [0.2, 0.7, 0.2, 1] as const;

/** Angka yang menghitung naik ke nilai barunya. Tanpa animasi bila pengguna mematikan gerak. */
export function CountUp({ value, className }: { value: number; className?: string }) {
    const reduce = useReducedMotion();
    const mv = useMotionValue(reduce ? value : 0);
    const rounded = useTransform(mv, (v) => Math.round(v));

    useEffect(() => {
        if (reduce) {
            mv.set(value);
            return;
        }
        const controls = animate(mv, value, { duration: 0.9, ease: 'easeOut' });
        return () => controls.stop();
    }, [value, reduce, mv]);

    return <motion.span className={cn('num', className)}>{rounded}</motion.span>;
}

const HEART_TONES = ['text-coral', 'text-blush', 'text-brand', 'text-aqua'] as const;

/** Letupan hati sekali jalan, dipakai saat jawaban sehati atau permainan selesai. */
export function HeartBurst({ count = 16 }: { count?: number }) {
    const reduce = useReducedMotion();
    const items = useMemo(
        () =>
            Array.from({ length: count }, (_, i) => {
                const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
                const dist = 70 + Math.random() * 90;
                return {
                    x: Math.cos(angle) * dist,
                    y: Math.sin(angle) * dist - 40,
                    scale: 0.6 + Math.random() * 0.9,
                    rotate: (Math.random() - 0.5) * 70,
                    tone: HEART_TONES[i % HEART_TONES.length],
                    delay: Math.random() * 0.12,
                };
            }),
        [count],
    );
    if (reduce) return null;

    return (
        <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible">
            {items.map((h, i) => (
                <motion.span
                    key={i}
                    className={cn('absolute', h.tone)}
                    initial={{ opacity: 1, x: 0, y: 0, scale: 0 }}
                    animate={{ opacity: [1, 1, 0], x: h.x, y: [0, h.y, h.y + 50], scale: h.scale, rotate: h.rotate }}
                    transition={{ duration: 1.5, delay: h.delay, ease: 'easeOut' }}
                >
                    <Heart className="size-5 fill-current" />
                </motion.span>
            ))}
        </div>
    );
}

const FLOATERS = [
    { left: '6%', top: '18%', size: 'size-6', delay: 0, dur: 6 },
    { left: '82%', top: '12%', size: 'size-8', delay: 1.2, dur: 7 },
    { left: '70%', top: '68%', size: 'size-5', delay: 0.6, dur: 5.5 },
    { left: '20%', top: '74%', size: 'size-7', delay: 2, dur: 6.5 },
    { left: '92%', top: '46%', size: 'size-4', delay: 0.3, dur: 5 },
] as const;

/** Hati-hati kecil yang melayang pelan di latar kartu. Murni hiasan. */
export function FloatingHearts({ className }: { className?: string }) {
    return (
        <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
            {FLOATERS.map((f, i) => (
                <motion.span
                    key={i}
                    className="text-coral/50 absolute"
                    style={{ left: f.left, top: f.top }}
                    animate={{ y: [0, -14, 0], rotate: [-8, 8, -8] }}
                    transition={{ duration: f.dur, delay: f.delay, repeat: Infinity, ease: 'easeInOut' }}
                >
                    <Heart className={cn(f.size, 'fill-current')} />
                </motion.span>
            ))}
        </div>
    );
}

/** Teks yang muncul kata demi kata. Pembaca layar membaca versi biasa. */
export function SplitText({ text, className }: { text: string; className?: string }) {
    return (
        <span className={className}>
            <span className="sr-only">{text}</span>
            {text.split(' ').map((w, i) => (
                <motion.span
                    key={`${w}-${i}`}
                    aria-hidden
                    className="mr-[0.25em] inline-block"
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 + i * 0.045, duration: 0.4, ease: EASE }}
                >
                    {w}
                </motion.span>
            ))}
        </span>
    );
}

/** Hati berdenyut dengan cincin yang membesar: tanda sedang menunggu pasangan. */
export function PulseHeart() {
    return (
        <div className="relative flex size-20 items-center justify-center" aria-hidden>
            {[0, 0.8].map((d) => (
                <motion.span
                    key={d}
                    className="bg-coral/40 absolute inset-0 rounded-full"
                    initial={{ scale: 0.5, opacity: 0.7 }}
                    animate={{ scale: 1.6, opacity: 0 }}
                    transition={{ duration: 2.2, delay: d, repeat: Infinity, ease: 'easeOut' }}
                />
            ))}
            <motion.span
                className="bg-coral text-plum relative flex size-14 items-center justify-center rounded-full"
                animate={{ scale: [1, 1.12, 1] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            >
                <Heart className="size-7 fill-current" />
            </motion.span>
        </div>
    );
}

/** Tiga titik yang memantul bergantian. */
export function BouncingDots() {
    return (
        <span className="inline-flex gap-1 align-middle" aria-hidden>
            {[0, 1, 2].map((i) => (
                <motion.span
                    key={i}
                    className="bg-brand size-1.5 rounded-full"
                    animate={{ y: [0, -5, 0] }}
                    transition={{ duration: 0.9, delay: i * 0.15, repeat: Infinity, ease: 'easeInOut' }}
                />
            ))}
        </span>
    );
}
