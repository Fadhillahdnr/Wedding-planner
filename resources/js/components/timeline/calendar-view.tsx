import { TextField } from '@/components/planner/field';
import { SectionHeading } from '@/components/planner/page-header';
import { Segmented } from '@/components/planner/segmented';
import { isLate, isOpen, saveTask, TaskMeta, TaskRow } from '@/components/timeline/task-row';
import { Button } from '@/components/ui/button';
import { monthCells, monthKey, parts, shiftDays, shiftMonths, shiftYears, toIso, WEEKDAYS_SHORT, weekOf } from '@/lib/calendar';
import { bulan, relatif, tanggal } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type TaskItem, type TimelineWedding } from '@/types';
import { useForm } from '@inertiajs/react';
import { CalendarClock, ChevronLeft, ChevronRight, Heart, Pencil, Plus } from 'lucide-react';
import { FormEventHandler, useMemo, useState } from 'react';

type Mode = 'tahun' | 'bulan' | 'hari';

const modes = [
    { value: 'tahun', label: 'Tahun' },
    { value: 'bulan', label: 'Bulan' },
    { value: 'hari', label: 'Hari' },
] as const;

interface Props {
    tasks: TaskItem[];
    today: string;
    wedding: TimelineWedding;
    onEdit: (task: TaskItem) => void;
    onDelete: (task: TaskItem) => void;
}

/** Data yang dibagikan ke semua tampilan: tugas per tanggal, tanggal hari ini, dan Hari H. */
interface Cal {
    today: string;
    byDate: Map<string, TaskItem[]>;
    weddingDate: string | null;
    hariH: string;
}

const longDate = (iso: string) => tanggal(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/** Warna titik penanda: ada yang terlambat → bahaya, semuanya selesai → sage, selain itu netral. Hanya penanda; rinciannya tertulis di keterangan. */
function dotTone(tasks: TaskItem[], today: string) {
    if (tasks.some((t) => isLate(t, today))) return 'bg-danger';
    if (tasks.length > 0 && tasks.every((t) => !isOpen(t))) return 'bg-sage';
    return 'bg-ink-soft';
}

function dayLabel(iso: string, cal: Cal) {
    const tasks = cal.byDate.get(iso) ?? [];
    const bits = [longDate(iso)];
    if (iso === cal.weddingDate) bits.push(cal.hariH);
    bits.push(tasks.length === 0 ? 'tidak ada tugas' : `${tasks.length} tugas`);
    if (iso === cal.today) bits.push('hari ini');
    return bits.join(', ');
}

/** Angka tanggal: Hari H = lingkaran penuh (seperti tanggal merah), hari ini = lingkaran garis. */
function DayNumber({ iso, cal }: { iso: string; cal: Cal }) {
    const wedding = iso === cal.weddingDate;
    const isToday = iso === cal.today;

    return (
        <span
            className={cn(
                'num inline-flex size-6 items-center justify-center rounded-full text-xs',
                wedding && 'bg-brand text-paper font-semibold',
                !wedding && isToday && 'text-brand ring-brand font-semibold ring-1',
            )}
        >
            {parts(iso).day}
        </span>
    );
}

function MiniMonth({
    year,
    month,
    cal,
    onPickMonth,
    onPickDay,
}: {
    year: number;
    month: number;
    cal: Cal;
    onPickMonth: () => void;
    onPickDay: (iso: string) => void;
}) {
    const first = toIso(year, month, 1);
    const key = monthKey(first);
    let count = 0;
    cal.byDate.forEach((list, iso) => {
        if (iso.startsWith(key)) count += list.length;
    });

    return (
        <section aria-label={tanggal(first, { month: 'long', year: 'numeric' })}>
            <div className="mb-2 flex items-baseline justify-between gap-2">
                <button
                    type="button"
                    onClick={onPickMonth}
                    className="font-display ease-calm hover:text-brand -mx-1 min-h-11 rounded px-1 text-lg transition-colors duration-150"
                    aria-label={`Buka ${tanggal(first, { month: 'long', year: 'numeric' })}`}
                >
                    {tanggal(first, { month: 'long' })}
                </button>
                <span className="text-ink-faint num text-xs">{count > 0 ? `${count} tugas` : ''}</span>
            </div>
            <div className="grid grid-cols-7 text-center" aria-hidden="true">
                {WEEKDAYS_SHORT.map((d) => (
                    <span key={d} className="text-ink-faint pb-1 text-xs">
                        {d}
                    </span>
                ))}
            </div>
            <div className="grid grid-cols-7">
                {monthCells(year, month).map((iso, i) => {
                    if (!iso) return <span key={`k${i}`} />;
                    const tasks = cal.byDate.get(iso) ?? [];
                    return (
                        <button
                            key={iso}
                            type="button"
                            aria-label={dayLabel(iso, cal)}
                            onClick={() => onPickDay(iso)}
                            className="ease-calm hover:bg-sunk flex h-11 flex-col items-center justify-center gap-0.5 rounded transition-colors duration-150 sm:h-9"
                        >
                            <DayNumber iso={iso} cal={cal} />
                            <span
                                aria-hidden="true"
                                className={cn('size-1 rounded-full', tasks.length > 0 ? dotTone(tasks, cal.today) : 'bg-transparent')}
                            />
                        </button>
                    );
                })}
            </div>
        </section>
    );
}

function MonthGrid({ year, month, cal, onPickDay }: { year: number; month: number; cal: Cal; onPickDay: (iso: string) => void }) {
    return (
        <div className="border-line grid grid-cols-7 border-t border-l">
            {WEEKDAYS_SHORT.map((d) => (
                <div key={d} aria-hidden="true" className="border-line text-ink-faint border-r border-b px-2 py-1 text-xs uppercase">
                    {d}
                </div>
            ))}
            {monthCells(year, month).map((iso, i) => {
                if (!iso) return <div key={`k${i}`} className="border-line bg-sunk/40 min-h-16 border-r border-b md:min-h-28" />;
                const tasks = cal.byDate.get(iso) ?? [];
                const wedding = iso === cal.weddingDate;
                const room = wedding ? 2 : 3;

                return (
                    <button
                        key={iso}
                        type="button"
                        aria-label={dayLabel(iso, cal)}
                        onClick={() => onPickDay(iso)}
                        className={cn(
                            'border-line ease-calm hover:bg-sunk/70 flex min-h-16 flex-col items-start gap-1 border-r border-b p-1.5 text-left transition-colors duration-150 md:min-h-28',
                            wedding && 'bg-brand-soft/60',
                        )}
                    >
                        <span className="flex w-full items-center justify-between">
                            <DayNumber iso={iso} cal={cal} />
                            {wedding && <Heart className="text-brand size-3.5 md:hidden" strokeWidth={1.5} aria-hidden="true" />}
                        </span>

                        {/* Ponsel: hanya titik penanda; layar lebar: judul tugas. */}
                        {tasks.length > 0 && (
                            <span className="flex gap-0.5 md:hidden" aria-hidden="true">
                                {tasks.slice(0, 3).map((t) => (
                                    <span key={t.id} className={cn('size-1.5 rounded-full', dotTone([t], cal.today))} />
                                ))}
                            </span>
                        )}
                        {wedding && (
                            <span className="bg-brand-soft text-brand hidden w-full items-center gap-1 truncate rounded-sm px-1 text-xs font-medium md:flex">
                                <Heart className="size-3 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                                <span className="truncate">{cal.hariH}</span>
                            </span>
                        )}
                        {tasks.slice(0, room).map((t) => (
                            <span
                                key={t.id}
                                className={cn(
                                    'hidden w-full truncate text-xs md:block',
                                    t.status === 'selesai' && 'text-ink-faint line-through',
                                    isLate(t, cal.today) && 'text-danger',
                                )}
                            >
                                {t.title}
                            </span>
                        ))}
                        {tasks.length > room && <span className="text-ink-faint hidden text-xs md:block">+{tasks.length - room} lagi</span>}
                    </button>
                );
            })}
        </div>
    );
}

function HariHLine({ cal }: { cal: Cal }) {
    return (
        <li className="text-brand flex items-center gap-2 py-2 font-medium">
            <Heart className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>{cal.hariH}</span>
            <span className="text-ink-faint num text-sm font-normal">· {cal.weddingDate && relatif(cal.weddingDate, cal.today)}</span>
        </li>
    );
}

/** Baris tugas ringkas untuk keterangan tahun dan bulan. Menghapus ada di tampilan hari dan Roadmap. */
function AgendaTask({ task, today, onEdit }: { task: TaskItem; today: string; onEdit: () => void }) {
    const done = task.status === 'selesai';

    return (
        <li className="flex items-start gap-2">
            <label className="flex min-h-11 min-w-11 items-center justify-center">
                <input
                    type="checkbox"
                    checked={done}
                    aria-label={`Tandai selesai: ${task.title}`}
                    onChange={() => saveTask(task, { status: done ? 'belum' : 'selesai' })}
                    className="accent-brand size-5"
                />
            </label>
            <div className="min-w-0 flex-1 py-2">
                <p className={cn(done && 'text-ink-faint line-through', task.status === 'dilewati' && 'text-ink-faint italic')}>{task.title}</p>
                <TaskMeta task={task} today={today} showDate={false} />
            </div>
            <Button variant="ghost" size="icon" className="size-11" aria-label={`Ubah ${task.title}`} onClick={onEdit}>
                <Pencil className="size-4" strokeWidth={1.5} aria-hidden="true" />
            </Button>
        </li>
    );
}

interface Entry {
    iso: string;
    tasks: TaskItem[];
}

/** Keterangan di bawah kalender: setiap tanggal yang berisi sesuatu, dan Hari H sebagai catatan khusus. Ikut periode yang dilihat. */
function Agenda({
    entries,
    cal,
    scope,
    grouped,
    estimatedNote,
    onPickDay,
    onEdit,
}: {
    entries: Entry[];
    cal: Cal;
    scope: string;
    grouped: boolean;
    estimatedNote: string | null;
    onPickDay: (iso: string) => void;
    onEdit: (t: TaskItem) => void;
}) {
    const taskCount = entries.reduce((n, e) => n + e.tasks.length, 0);
    const groups = useMemo(() => {
        const map = new Map<string, Entry[]>();
        entries.forEach((e) => map.set(monthKey(e.iso), [...(map.get(monthKey(e.iso)) ?? []), e]));
        return [...map.entries()];
    }, [entries]);

    return (
        <section aria-labelledby="keterangan" className="mt-12">
            <SectionHeading id="keterangan" title="Keterangan" description={`${scope} · ${taskCount} tugas bertanggal`} />

            {estimatedNote && (
                <p className="text-ink-soft mb-4 flex items-center gap-2 text-sm">
                    <CalendarClock className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    {estimatedNote}
                </p>
            )}

            {entries.length === 0 ? (
                <p className="text-ink-soft">Belum ada tugas bertanggal pada {scope}.</p>
            ) : (
                <div className="space-y-8">
                    {groups.map(([key, list]) => (
                        <div key={key}>
                            {grouped && <h3 className="text-ink-faint mb-1 text-xs tracking-[0.14em] uppercase">{bulan(key)}</h3>}
                            <ul className="divide-line divide-y">
                                {list.map(({ iso, tasks }) => {
                                    const wedding = iso === cal.weddingDate;
                                    return (
                                        <li key={iso} className={cn('flex gap-4 py-3', wedding && 'bg-brand-soft/60 -mx-3 rounded px-3')}>
                                            <button
                                                type="button"
                                                onClick={() => onPickDay(iso)}
                                                aria-label={`Buka ${longDate(iso)}`}
                                                className={cn(
                                                    'ease-calm hover:bg-sunk -ml-1 flex min-h-11 w-16 shrink-0 flex-col items-start justify-start rounded px-1 text-left transition-colors duration-150',
                                                    wedding && 'text-brand hover:bg-brand-soft',
                                                )}
                                            >
                                                <span className="font-display num text-2xl leading-none">{parts(iso).day}</span>
                                                <span className="text-ink-faint num mt-1 text-xs uppercase">
                                                    {tanggal(iso, { weekday: 'short', month: 'short' })}
                                                </span>
                                            </button>
                                            <ul className="min-w-0 flex-1">
                                                {wedding && <HariHLine cal={cal} />}
                                                {tasks.map((t) => (
                                                    <AgendaTask key={t.id} task={t} today={cal.today} onEdit={() => onEdit(t)} />
                                                ))}
                                            </ul>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

function DayView({
    iso,
    cal,
    onPickDay,
    onEdit,
    onDelete,
}: {
    iso: string;
    cal: Cal;
    onPickDay: (iso: string) => void;
    onEdit: (t: TaskItem) => void;
    onDelete: (t: TaskItem) => void;
}) {
    const tasks = cal.byDate.get(iso) ?? [];
    const wedding = iso === cal.weddingDate;
    const add = useForm({ title: '' });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        add.transform((data) => ({ ...data, due_date: iso }));
        add.post('/timeline/tugas', { preserveScroll: true, onSuccess: () => add.reset() });
    };

    return (
        <div>
            <div className="grid grid-cols-7 gap-1" role="group" aria-label="Pekan ini">
                {weekOf(iso).map((d, i) => {
                    const list = cal.byDate.get(d) ?? [];
                    const selected = d === iso;
                    return (
                        <button
                            key={d}
                            type="button"
                            aria-pressed={selected}
                            aria-label={dayLabel(d, cal)}
                            onClick={() => onPickDay(d)}
                            className={cn(
                                'ease-calm flex min-h-16 flex-col items-center justify-center gap-1 rounded-md border px-1 py-2 transition-colors duration-150',
                                selected ? 'bg-primary text-primary-foreground border-transparent' : 'border-line hover:bg-sunk',
                            )}
                        >
                            <span className={cn('text-xs uppercase', !selected && 'text-ink-faint')}>{WEEKDAYS_SHORT[i]}</span>
                            <span className="inline-flex items-center justify-center">
                                {selected ? <span className="num text-base font-medium">{parts(d).day}</span> : <DayNumber iso={d} cal={cal} />}
                            </span>
                            {d === cal.weddingDate ? (
                                <Heart className={cn('size-3', !selected && 'text-brand')} strokeWidth={1.5} aria-hidden="true" />
                            ) : (
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        'size-1 rounded-full',
                                        list.length > 0 ? (selected ? 'bg-primary-foreground' : dotTone(list, cal.today)) : 'bg-transparent',
                                    )}
                                />
                            )}
                        </button>
                    );
                })}
            </div>

            <section aria-labelledby="hari-ini" className="mt-10">
                <SectionHeading
                    id="hari-ini"
                    title={longDate(iso)}
                    description={`${relatif(iso, cal.today)} · ${tasks.length === 0 ? 'tidak ada tugas' : `${tasks.length} tugas`}`}
                />

                {wedding && (
                    <ul className="bg-brand-soft/60 mb-2 rounded px-3">
                        <HariHLine cal={cal} />
                    </ul>
                )}

                {tasks.length === 0 ? (
                    <p className="text-ink-soft">Belum ada tugas di tanggal ini.</p>
                ) : (
                    <ul className="divide-line divide-y">
                        {tasks.map((t) => (
                            <TaskRow key={t.id} task={t} today={cal.today} showDate={false} onEdit={() => onEdit(t)} onDelete={() => onDelete(t)} />
                        ))}
                    </ul>
                )}

                <form onSubmit={submit} noValidate className="mt-8 grid items-end gap-4 sm:grid-cols-[1fr_auto]">
                    <TextField
                        label={`Tambah tugas di ${tanggal(iso, { day: 'numeric', month: 'long' })}`}
                        name="day_title"
                        placeholder="mis. Survei venue kedua"
                        value={add.data.title}
                        error={add.errors.title}
                        onChange={(e) => add.setData('title', e.target.value)}
                    />
                    <Button type="submit" className="h-11" disabled={add.processing}>
                        {add.processing ? 'Menyimpan…' : 'Tambah'}
                    </Button>
                </form>
            </section>
        </div>
    );
}

export function CalendarView({ tasks, today, wedding, onEdit, onDelete }: Props) {
    const [mode, setMode] = useState<Mode>('bulan');
    const [cursor, setCursor] = useState(today);

    const cal = useMemo<Cal>(() => {
        const byDate = new Map<string, TaskItem[]>();
        tasks.forEach((t) => t.due_date && byDate.set(t.due_date, [...(byDate.get(t.due_date) ?? []), t]));
        return {
            today,
            byDate,
            weddingDate: wedding.date,
            hariH: wedding.couple ? `Hari pernikahan ${wedding.couple}` : 'Hari pernikahan',
        };
    }, [tasks, today, wedding]);

    const { year, month } = parts(cursor);
    const period = mode === 'tahun' ? String(year) : monthKey(cursor);

    const entries = useMemo<Entry[]>(() => {
        const dates = new Set<string>();
        cal.byDate.forEach((_, iso) => iso.startsWith(period) && dates.add(iso));
        if (cal.weddingDate?.startsWith(period)) dates.add(cal.weddingDate);
        return [...dates].sort().map((iso) => ({ iso, tasks: cal.byDate.get(iso) ?? [] }));
    }, [cal, period]);

    const step = (dir: 1 | -1) =>
        setCursor((c) => (mode === 'tahun' ? shiftYears(c, dir) : mode === 'bulan' ? shiftMonths(c, dir) : shiftDays(c, dir)));
    const pickDay = (iso: string) => {
        setCursor(iso);
        setMode('hari');
    };
    const pickMonth = (m: number) => {
        setCursor(monthKey(cursor) === `${year}-${String(m).padStart(2, '0')}` ? cursor : toIso(year, m, 1));
        setMode('bulan');
    };

    const title =
        mode === 'tahun'
            ? String(year)
            : mode === 'bulan'
              ? tanggal(cursor, { month: 'long', year: 'numeric' })
              : tanggal(cursor, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const prevLabel = mode === 'tahun' ? 'Tahun sebelumnya' : mode === 'bulan' ? 'Bulan sebelumnya' : 'Hari sebelumnya';
    const nextLabel = mode === 'tahun' ? 'Tahun berikutnya' : mode === 'bulan' ? 'Bulan berikutnya' : 'Hari berikutnya';

    const estimated = wedding.estimated_month;
    const estimatedNote =
        estimated && estimated.startsWith(period)
            ? `Perkiraan hari pernikahan: ${bulan(estimated)}. Tanggal pastinya belum ditentukan, jadi belum ada penanda di kalender.`
            : null;

    return (
        <section aria-label="Kalender timeline">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <Segmented label="Skala kalender" value={mode} options={modes} onChange={setMode} />

                <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="size-11" aria-label={prevLabel} onClick={() => step(-1)}>
                        <ChevronLeft className="size-5" strokeWidth={1.5} aria-hidden="true" />
                    </Button>
                    <h2 aria-live="polite" className="min-w-36 text-center text-2xl sm:min-w-64">
                        {title}
                    </h2>
                    <Button variant="ghost" size="icon" className="size-11" aria-label={nextLabel} onClick={() => step(1)}>
                        <ChevronRight className="size-5" strokeWidth={1.5} aria-hidden="true" />
                    </Button>
                </div>

                <div className="flex flex-wrap gap-2">
                    {mode !== 'hari' && (
                        <Button className="h-11" onClick={() => setMode('hari')}>
                            <Plus strokeWidth={1.5} aria-hidden="true" /> Tambah tugas
                        </Button>
                    )}
                    <Button variant="outline" className="h-11" onClick={() => setCursor(today)}>
                        Hari ini
                    </Button>
                    {wedding.date && (
                        <Button variant="outline" className="h-11" onClick={() => setCursor(wedding.date!)}>
                            <Heart strokeWidth={1.5} aria-hidden="true" /> Ke Hari H
                        </Button>
                    )}
                </div>
            </div>

            {mode === 'tahun' && (
                <>
                    <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
                        {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                            <MiniMonth key={m} year={year} month={m} cal={cal} onPickMonth={() => pickMonth(m)} onPickDay={pickDay} />
                        ))}
                    </div>
                    <Agenda
                        entries={entries}
                        cal={cal}
                        scope={`Tahun ${year}`}
                        grouped
                        estimatedNote={estimatedNote}
                        onPickDay={pickDay}
                        onEdit={onEdit}
                    />
                </>
            )}

            {mode === 'bulan' && (
                <>
                    <MonthGrid year={year} month={month} cal={cal} onPickDay={pickDay} />
                    <Agenda
                        entries={entries}
                        cal={cal}
                        scope={tanggal(cursor, { month: 'long', year: 'numeric' })}
                        grouped={false}
                        estimatedNote={estimatedNote}
                        onPickDay={pickDay}
                        onEdit={onEdit}
                    />
                </>
            )}

            {mode === 'hari' && <DayView iso={cursor} cal={cal} onPickDay={setCursor} onEdit={onEdit} onDelete={onDelete} />}
        </section>
    );
}
