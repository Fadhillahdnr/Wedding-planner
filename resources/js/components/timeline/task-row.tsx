import { Button } from '@/components/ui/button';
import { relatif, tanggal } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type TaskItem } from '@/types';
import { router } from '@inertiajs/react';
import { Lock, Pencil, RotateCcw, Trash2 } from 'lucide-react';

export const isOpen = (t: TaskItem) => t.status === 'belum' || t.status === 'dikerjakan';

export const isLate = (t: TaskItem, today: string) => isOpen(t) && t.due_date !== null && t.due_date < today;

/** PUT penuh: validasi server mewajibkan judul, jadi setiap perubahan mengirim seluruh field tugas. */
export function saveTask(task: TaskItem, patch: Partial<Record<string, unknown>>) {
    router.put(
        `/timeline/tugas/${task.id}`,
        {
            title: task.title,
            description: task.description,
            due_date: task.due_date,
            status: task.status,
            priority: task.priority,
            assignee_id: task.assignee_id,
            vendor_slot_id: task.vendor_slot_id,
            date_locked: task.date_locked,
            ...patch,
        },
        { preserveScroll: true },
    );
}

/** Keterangan kecil di bawah judul tugas: label teks (bukan hanya warna) untuk terlambat, terkunci, dan seterusnya. */
export function TaskMeta({ task, today, showDate = true }: { task: TaskItem; today: string; showDate?: boolean }) {
    const late = isLate(task, today);

    return (
        <p className="text-ink-faint mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            {showDate ? (
                <span className={cn('num', late && 'text-danger')}>
                    {task.due_date
                        ? `${tanggal(task.due_date, { day: 'numeric', month: 'short', year: 'numeric' })} · ${relatif(task.due_date, today)}`
                        : 'Tanpa tenggat'}
                </span>
            ) : (
                late && <span className="text-danger num">{relatif(task.due_date, today)}</span>
            )}
            {task.date_locked && (
                <span className="inline-flex items-center gap-1">
                    <Lock className="size-3.5" strokeWidth={1.5} aria-hidden="true" /> terkunci
                </span>
            )}
            {task.needs_reschedule && (
                <span className="text-amber inline-flex items-center gap-1">
                    <RotateCcw className="size-3.5" strokeWidth={1.5} aria-hidden="true" /> perlu dijadwal ulang
                </span>
            )}
            {task.status === 'dikerjakan' && <span>sedang dikerjakan</span>}
            {task.status === 'dilewati' && <span>dilewati</span>}
            {task.priority === 'tinggi' && <span className="text-brand">prioritas tinggi</span>}
            {task.assignee && <span>{task.assignee}</span>}
        </p>
    );
}

interface TaskRowProps {
    task: TaskItem;
    today: string;
    onEdit: () => void;
    onDelete: () => void;
    /** Sembunyikan tanggal bila baris sudah berada di bawah judul tanggal (tampilan hari). */
    showDate?: boolean;
}

export function TaskRow({ task, today, onEdit, onDelete, showDate = true }: TaskRowProps) {
    const done = task.status === 'selesai';

    return (
        <li className="flex items-start gap-3 py-2">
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
                <TaskMeta task={task} today={today} showDate={showDate} />
            </div>
            <Button variant="ghost" size="icon" className="size-11" aria-label={`Ubah ${task.title}`} onClick={onEdit}>
                <Pencil className="size-4" strokeWidth={1.5} aria-hidden="true" />
            </Button>
            <Button variant="ghost" size="icon" className="size-11" aria-label={`Hapus ${task.title}`} onClick={onDelete}>
                <Trash2 className="size-4" strokeWidth={1.5} aria-hidden="true" />
            </Button>
        </li>
    );
}
