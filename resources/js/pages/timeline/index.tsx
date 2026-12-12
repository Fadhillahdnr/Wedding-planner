import { ConfirmDialog } from '@/components/planner/confirm-dialog';
import { EmptyState } from '@/components/planner/empty-state';
import { TextField } from '@/components/planner/field';
import { PageHeader, SectionHeading } from '@/components/planner/page-header';
import { ProgressRule } from '@/components/planner/progress-rule';
import { Segmented } from '@/components/planner/segmented';
import { CalendarView } from '@/components/timeline/calendar-view';
import { TaskDialog } from '@/components/timeline/task-dialog';
import { isOpen, TaskRow } from '@/components/timeline/task-row';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { type TaskItem, type TimelineWedding } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { FormEventHandler, useMemo, useState } from 'react';

interface Props {
    tasks: TaskItem[];
    phases: { number: number; name: string }[];
    members: { id: number; name: string }[];
    slots: { id: number; name: string }[];
    today: string;
    wedding: TimelineWedding;
    templateLabel: string;
}

type View = 'roadmap' | 'kalender' | 'fokus';

const views = [
    { value: 'kalender', label: 'Kalender' },
    { value: 'roadmap', label: 'Roadmap' },
    { value: 'fokus', label: 'Fokus' },
] as const;

const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];

export default function Timeline({ tasks, phases, members, slots, today, wedding, templateLabel }: Props) {
    const [view, setView] = useState<View>('kalender');
    const [editing, setEditing] = useState<TaskItem | null>(null);
    const [deleting, setDeleting] = useState<TaskItem | null>(null);
    const [busy, setBusy] = useState(false);

    const add = useForm({ title: '', due_date: '' });
    const submitAdd: FormEventHandler = (e) => {
        e.preventDefault();
        add.post('/timeline/tugas', { preserveScroll: true, onSuccess: () => add.reset() });
    };

    const rowProps = (t: TaskItem) => ({ task: t, today, onEdit: () => setEditing(t), onDelete: () => setDeleting(t) });

    const byPhase = useMemo(() => {
        const map = new Map<number | null, TaskItem[]>();
        tasks.forEach((t) => map.set(t.phase, [...(map.get(t.phase) ?? []), t]));
        return map;
    }, [tasks]);

    const weekEnd = new Date(`${today}T12:00:00`);
    weekEnd.setDate(weekEnd.getDate() + 7);
    const weekEndIso = weekEnd.toISOString().slice(0, 10);
    const open = tasks.filter(isOpen);
    const focus = {
        late: open.filter((t) => t.due_date && t.due_date < today),
        week: open.filter((t) => t.due_date && t.due_date >= today && t.due_date <= weekEndIso),
        month: open.filter((t) => t.due_date && t.due_date > weekEndIso && t.due_date.startsWith(today.slice(0, 7))),
        resched: open.filter((t) => t.needs_reschedule),
    };

    return (
        <AppLayout>
            <Head title="Timeline" />

            <div className="space-y-12">
                <PageHeader
                    eyebrow="Waktu"
                    title="Timeline"
                    description="Tenggat tugas template dihitung dari hari H. Saat hari H berubah, kamu melihat pratinjau perubahannya dulu sebelum disimpan."
                />

                <Segmented label="Tampilan timeline" value={view} options={views} onChange={setView} />

                {/* Di Kalender, tugas ditambah dari tampilan Hari (tombol "Tambah tugas"), supaya kalender tidak terdorong ke bawah. */}
                {view !== 'kalender' && (
                    <form id="tambah" onSubmit={submitAdd} noValidate className="grid scroll-mt-24 items-end gap-4 sm:grid-cols-[1fr_12rem_auto]">
                        <TextField
                            label="Tambah tugas"
                            name="title"
                            placeholder="mis. Survei venue kedua"
                            value={add.data.title}
                            error={add.errors.title}
                            onChange={(e) => add.setData('title', e.target.value)}
                        />
                        <TextField
                            label="Tenggat"
                            name="due_date"
                            type="date"
                            value={add.data.due_date}
                            error={add.errors.due_date}
                            onChange={(e) => add.setData('due_date', e.target.value)}
                        />
                        <Button type="submit" className="h-11" disabled={add.processing}>
                            {add.processing ? 'Menyimpan…' : 'Tambah'}
                        </Button>
                    </form>
                )}

                {tasks.length === 0 && (
                    <EmptyState title="Belum ada tugas">
                        Selesaikan onboarding untuk memuat template, atau tambahkan tugas pertama di atas.
                    </EmptyState>
                )}

                {view === 'roadmap' && tasks.length > 0 && (
                    <div className="space-y-12">
                        <p className="text-ink-faint text-sm">{templateLabel}</p>
                        {phases.map((phase, index) => {
                            const list = byPhase.get(phase.number) ?? [];
                            if (list.length === 0) return null;
                            const done = list.filter((t) => t.status === 'selesai').length;
                            return (
                                <section key={phase.number} aria-labelledby={`fase-${phase.number}`}>
                                    <SectionHeading
                                        id={`fase-${phase.number}`}
                                        number={`Fase ${roman[index]}`}
                                        title={phase.name}
                                        description={`${done} dari ${list.length} tugas selesai`}
                                    />
                                    <ProgressRule value={done} max={list.length} label={`Progres fase ${phase.name}`} className="mb-2" />
                                    <ul className="divide-line divide-y">
                                        {list.map((t) => (
                                            <TaskRow key={t.id} {...rowProps(t)} />
                                        ))}
                                    </ul>
                                </section>
                            );
                        })}
                        {(byPhase.get(null) ?? []).length > 0 && (
                            <section aria-labelledby="fase-lain">
                                <SectionHeading id="fase-lain" title="Tugas tambahan" />
                                <ul className="divide-line divide-y">
                                    {(byPhase.get(null) ?? []).map((t) => (
                                        <TaskRow key={t.id} {...rowProps(t)} />
                                    ))}
                                </ul>
                            </section>
                        )}
                    </div>
                )}

                {view === 'kalender' && <CalendarView tasks={tasks} today={today} wedding={wedding} onEdit={setEditing} onDelete={setDeleting} />}

                {view === 'fokus' && (
                    <div className="space-y-12">
                        {(
                            [
                                ['Terlambat', focus.late],
                                ['Perlu dijadwal ulang', focus.resched],
                                ['7 hari ke depan', focus.week],
                                ['Sisa bulan ini', focus.month],
                            ] as [string, TaskItem[]][]
                        ).map(([title, list]) =>
                            list.length === 0 ? null : (
                                <section key={title} aria-label={title}>
                                    <SectionHeading title={title} description={`${list.length} tugas`} />
                                    <ul className="divide-line divide-y">
                                        {list.map((t) => (
                                            <TaskRow key={t.id} {...rowProps(t)} />
                                        ))}
                                    </ul>
                                </section>
                            ),
                        )}
                        {focus.late.length + focus.resched.length + focus.week.length + focus.month.length === 0 && (
                            <EmptyState title="Tidak ada yang mendesak">
                                Semua tugas bertenggat sudah selesai, atau belum ada tugas untuk bulan ini.
                            </EmptyState>
                        )}
                    </div>
                )}
            </div>

            <TaskDialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} task={editing} members={members} slots={slots} />
            <ConfirmDialog
                open={deleting !== null}
                onOpenChange={(o) => !o && setDeleting(null)}
                title={`Hapus "${deleting?.title ?? ''}"?`}
                description={
                    deleting?.from_template ? 'Tugas ini berasal dari template; menjalankan template lagi akan membuatnya kembali.' : undefined
                }
                confirmLabel="Hapus"
                destructive
                busy={busy}
                onConfirm={() => {
                    if (!deleting) return;
                    setBusy(true);
                    router.delete(`/timeline/tugas/${deleting.id}`, {
                        preserveScroll: true,
                        onFinish: () => {
                            setBusy(false);
                            setDeleting(null);
                        },
                    });
                }}
            />
        </AppLayout>
    );
}
