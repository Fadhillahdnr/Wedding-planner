import { ConfirmDialog } from '@/components/planner/confirm-dialog';
import { EmptyState } from '@/components/planner/empty-state';
import { TextAreaField, TextField } from '@/components/planner/field';
import { MediaCarousel } from '@/components/planner/media-carousel';
import { MediaGallery } from '@/components/planner/media-gallery';
import { PageHeader } from '@/components/planner/page-header';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AppLayout from '@/layouts/app-layout';
import { tanggal } from '@/lib/format';
import { type MediaItem } from '@/types';
import { Head, InfiniteScroll, router, useForm } from '@inertiajs/react';
import { Heart, Pencil, Plus, Trash2 } from 'lucide-react';
import { FormEventHandler, useEffect, useState } from 'react';

interface Memory {
    id: number;
    title: string;
    caption: string | null;
    happened_on: string | null;
    media: MediaItem[];
}

interface Props {
    memories: { data: Memory[] };
}

function MemoryDialog({ open, onOpenChange, memory }: { open: boolean; onOpenChange: (o: boolean) => void; memory: Memory | null }) {
    const { data, setData, post, put, processing, errors, clearErrors, reset } = useForm({ title: '', caption: '', happened_on: '' });

    useEffect(() => {
        if (!open) return;
        clearErrors();
        if (memory) setData({ title: memory.title, caption: memory.caption ?? '', happened_on: memory.happened_on ?? '' });
        else reset();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, memory?.id]);

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        const options = { preserveScroll: true, onSuccess: () => onOpenChange(false) };
        if (memory) put(`/kenangan/${memory.id}`, options);
        else post('/kenangan', options);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{memory ? 'Ubah kenangan' : 'Simpan kenangan'}</DialogTitle>
                    <DialogDescription>Foto dan video bisa ditambahkan dari kartu kenangan setelah disimpan.</DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} className="grid gap-4" noValidate>
                    <TextField
                        label="Judul"
                        name="title"
                        required
                        autoFocus
                        value={data.title}
                        error={errors.title}
                        onChange={(e) => setData('title', e.target.value)}
                    />
                    <TextField
                        label="Tanggal kejadian"
                        name="happened_on"
                        type="date"
                        value={data.happened_on}
                        error={errors.happened_on}
                        onChange={(e) => setData('happened_on', e.target.value)}
                    />
                    <TextAreaField
                        label="Cerita singkat"
                        name="caption"
                        value={data.caption}
                        error={errors.caption}
                        onChange={(e) => setData('caption', e.target.value)}
                    />
                    <div className="flex justify-end gap-2 pt-2">
                        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {processing ? 'Menyimpan…' : 'Simpan'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/** Satu kenangan dalam format feed: header, media geser, lalu cerita dengan "selengkapnya". */
function MemoryPost({ memory: m, onEdit, onDelete }: { memory: Memory; onEdit: () => void; onDelete: () => void }) {
    const [expanded, setExpanded] = useState(false);
    const long = (m.caption?.length ?? 0) > 110 || (m.caption?.split('\n').length ?? 0) > 2;

    return (
        <li>
            <article aria-labelledby={`kenangan-${m.id}`}>
                <header className="flex items-center gap-3 pb-3">
                    <span className="bg-brand-soft text-brand flex size-10 shrink-0 items-center justify-center rounded-full" aria-hidden="true">
                        <Heart className="size-4" strokeWidth={1.5} />
                    </span>
                    <div className="min-w-0 flex-1">
                        <h2 id={`kenangan-${m.id}`} className="truncate text-base leading-tight font-medium">
                            {m.title}
                        </h2>
                        {m.happened_on && <p className="text-ink-faint text-xs">{tanggal(m.happened_on)}</p>}
                    </div>
                    <Button variant="ghost" size="icon" className="size-11" aria-label={`Ubah ${m.title}`} onClick={onEdit}>
                        <Pencil className="size-4" strokeWidth={1.5} aria-hidden="true" />
                    </Button>
                    <Button variant="ghost" size="icon" className="size-11" aria-label={`Hapus ${m.title}`} onClick={onDelete}>
                        <Trash2 className="size-4" strokeWidth={1.5} aria-hidden="true" />
                    </Button>
                </header>

                {/* Di ponsel media melebar sampai tepi layar (gutter halaman 16px). */}
                <div className="-mx-4 sm:mx-0">
                    <MediaCarousel items={m.media} title={m.title} />
                </div>

                {m.caption && (
                    <div className="mt-3">
                        <p className={`text-ink-soft whitespace-pre-line ${expanded ? '' : 'line-clamp-2'}`}>{m.caption}</p>
                        {long && (
                            <button
                                type="button"
                                className="text-ink-faint inline-flex min-h-11 items-center text-sm"
                                onClick={() => setExpanded((v) => !v)}
                            >
                                {expanded ? 'sembunyikan' : 'selengkapnya'}
                            </button>
                        )}
                    </div>
                )}

                <div className="mt-1">
                    <MediaGallery target="memory" targetId={m.id} items={m.media} video hideItems label="Tambah foto atau video" />
                </div>
            </article>
        </li>
    );
}

export default function MemoriesIndex({ memories }: Props) {
    const [editing, setEditing] = useState<Memory | null>(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [deleting, setDeleting] = useState<Memory | null>(null);

    const openNew = () => {
        setEditing(null);
        setDialogOpen(true);
    };

    return (
        <AppLayout>
            <Head title="Kenangan" />
            <div className="space-y-10">
                <PageHeader
                    eyebrow="Kenangan"
                    title="Cerita yang ingin kita simpan"
                    description="Momen kecil beserta foto dan videonya, hanya terlihat oleh kalian berdua."
                    actions={
                        <Button className="h-11" onClick={openNew}>
                            <Plus className="size-4" strokeWidth={1.5} aria-hidden="true" /> Tambah kenangan
                        </Button>
                    }
                />

                {memories.data.length === 0 ? (
                    <EmptyState
                        title="Belum ada kenangan"
                        action={
                            <Button variant="outline" onClick={openNew}>
                                Simpan kenangan pertama
                            </Button>
                        }
                    >
                        Mulai dari momen pertama kalian bertemu, lamaran, atau hari ini.
                    </EmptyState>
                ) : (
                    <InfiniteScroll
                        data="memories"
                        className="mx-auto w-full max-w-[470px]"
                        loading={<p className="text-ink-faint py-6 text-center text-sm">Memuat kenangan…</p>}
                    >
                        <ul className="space-y-8">
                            {memories.data.map((m) => (
                                <MemoryPost
                                    key={m.id}
                                    memory={m}
                                    onEdit={() => {
                                        setEditing(m);
                                        setDialogOpen(true);
                                    }}
                                    onDelete={() => setDeleting(m)}
                                />
                            ))}
                        </ul>
                    </InfiniteScroll>
                )}
            </div>

            <MemoryDialog open={dialogOpen} onOpenChange={setDialogOpen} memory={editing} />
            <ConfirmDialog
                open={deleting !== null}
                onOpenChange={(o) => !o && setDeleting(null)}
                title="Hapus kenangan ini?"
                description={`“${deleting?.title ?? ''}” beserta foto dan videonya akan dihapus permanen.`}
                confirmLabel="Hapus"
                destructive
                onConfirm={() => deleting && router.delete(`/kenangan/${deleting.id}`, { preserveScroll: true, onSuccess: () => setDeleting(null) })}
            />
        </AppLayout>
    );
}
