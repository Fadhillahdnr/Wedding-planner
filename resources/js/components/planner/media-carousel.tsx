import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { type MediaItem } from '@/types';
import { router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, Trash2, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

/** Video diputar tanpa suara saat terlihat dan dijeda saat keluar layar, seperti feed Instagram. */
function FeedVideo({ item, active, muted, onToggleMute }: { item: MediaItem; active: boolean; muted: boolean; onToggleMute: () => void }) {
    const ref = useRef<HTMLVideoElement>(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const io = new IntersectionObserver(([entry]) => setVisible(entry.intersectionRatio >= 0.6), { threshold: [0, 0.6, 1] });
        io.observe(el);

        return () => io.disconnect();
    }, []);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (visible && active && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) void el.play().catch(() => undefined);
        else el.pause();
    }, [visible, active]);

    return (
        <>
            <video
                ref={ref}
                src={`/media/${item.id}`}
                poster={`/media/${item.id}/poster`}
                muted={muted}
                loop
                playsInline
                preload="metadata"
                className="size-full object-cover"
                onClick={(e) => (e.currentTarget.paused ? void e.currentTarget.play() : e.currentTarget.pause())}
            />
            <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Nyalakan suara' : 'Matikan suara'}
                className="bg-ink/60 text-paper absolute right-3 bottom-3 flex size-11 items-center justify-center rounded-full"
            >
                {muted ? <VolumeX className="size-4" aria-hidden="true" /> : <Volume2 className="size-4" aria-hidden="true" />}
            </button>
        </>
    );
}

/**
 * Media satu kenangan: geser horizontal dengan scroll-snap (sentuh) + panah (desktop) + titik penanda.
 * Rasio 4:5 seperti Instagram; foto dibuka penuh dengan mengetuknya.
 */
export function MediaCarousel({ items, title, canDelete = true }: { items: MediaItem[]; title: string; canDelete?: boolean }) {
    const track = useRef<HTMLUListElement>(null);
    const [index, setIndex] = useState(0);
    const [muted, setMuted] = useState(true);
    const [zoomed, setZoomed] = useState<MediaItem | null>(null);

    const go = (to: number) => {
        const el = track.current;
        if (!el) return;
        const next = Math.min(items.length - 1, Math.max(0, to));
        el.scrollTo({ left: next * el.clientWidth, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };

    const onScroll = () => {
        const el = track.current;
        if (el && el.clientWidth > 0) setIndex(Math.round(el.scrollLeft / el.clientWidth));
    };

    useEffect(() => {
        if (index > items.length - 1) setIndex(Math.max(0, items.length - 1));
    }, [items.length, index]);

    if (items.length === 0) return null;

    const current = items[Math.min(index, items.length - 1)];

    return (
        <div
            className="group bg-sunk relative aspect-[4/5] overflow-hidden sm:rounded-md"
            role="group"
            aria-roledescription="carousel"
            aria-label={`Media ${title}`}
        >
            <ul
                ref={track}
                onScroll={onScroll}
                tabIndex={0}
                aria-label="Geser untuk melihat media lain"
                onKeyDown={(e) => {
                    if (e.key === 'ArrowRight') go(index + 1);
                    if (e.key === 'ArrowLeft') go(index - 1);
                }}
                className="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
                {items.map((m, i) => (
                    <li key={m.id} className="relative size-full shrink-0 snap-center" aria-label={`${i + 1} dari ${items.length}`}>
                        {m.kind === 'video' ? (
                            <FeedVideo item={m} active={i === index} muted={muted} onToggleMute={() => setMuted((v) => !v)} />
                        ) : m.kind === 'photo' ? (
                            <button type="button" className="block size-full" onClick={() => setZoomed(m)}>
                                <img
                                    src={`/media/${m.id}`}
                                    alt={`Foto ${title}`}
                                    loading="lazy"
                                    draggable={false}
                                    className="size-full object-cover"
                                />
                                <span className="sr-only">Buka foto penuh</span>
                            </button>
                        ) : (
                            <a
                                href={`/media/${m.id}`}
                                target="_blank"
                                rel="noreferrer"
                                className="flex size-full items-center justify-center text-sm underline"
                            >
                                Buka dokumen
                            </a>
                        )}
                    </li>
                ))}
            </ul>

            {items.length > 1 && (
                <>
                    <span className="bg-ink/60 text-paper num absolute top-3 right-3 rounded-full px-2.5 py-1 text-xs" aria-hidden="true">
                        {index + 1}/{items.length}
                    </span>
                    {index > 0 && (
                        <button
                            type="button"
                            onClick={() => go(index - 1)}
                            aria-label="Media sebelumnya"
                            className="bg-paper/85 text-ink absolute top-1/2 left-2 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 md:flex"
                        >
                            <ChevronLeft className="size-5" aria-hidden="true" />
                        </button>
                    )}
                    {index < items.length - 1 && (
                        <button
                            type="button"
                            onClick={() => go(index + 1)}
                            aria-label="Media berikutnya"
                            className="bg-paper/85 text-ink absolute top-1/2 right-2 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 md:flex"
                        >
                            <ChevronRight className="size-5" aria-hidden="true" />
                        </button>
                    )}
                    <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden="true">
                        {items.map((m, i) => (
                            <span key={m.id} className={cn('size-1.5 rounded-full transition-colors', i === index ? 'bg-paper' : 'bg-paper/45')} />
                        ))}
                    </div>
                </>
            )}

            {canDelete && (
                <button
                    type="button"
                    aria-label={`Hapus ${current.kind === 'video' ? 'video' : 'foto'} ini`}
                    className="bg-ink/60 text-paper absolute top-3 left-3 flex size-11 items-center justify-center rounded-full"
                    onClick={() => router.delete(`/media/${current.id}`, { preserveScroll: true })}
                >
                    <Trash2 className="size-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
            )}

            <Dialog open={zoomed !== null} onOpenChange={(o) => !o && setZoomed(null)}>
                <DialogContent className="sm:max-w-3xl">
                    <DialogTitle className="sr-only">Foto {title}</DialogTitle>
                    <DialogDescription className="sr-only">Foto kenangan ukuran penuh</DialogDescription>
                    {zoomed && <img src={`/media/${zoomed.id}`} alt={`Foto ${title}`} className="max-h-[80vh] w-full rounded-md object-contain" />}
                </DialogContent>
            </Dialog>
        </div>
    );
}
