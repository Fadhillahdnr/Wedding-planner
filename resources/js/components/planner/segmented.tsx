import { cn } from '@/lib/utils';

interface SegmentedProps<T extends string> {
    label: string;
    value: T;
    options: readonly { value: T; label: string }[];
    onChange: (value: T) => void;
    className?: string;
}

/** Pilihan tampilan berbentuk segmen (satu aktif). Tombol bertinggi 44 px dan memakai aria-pressed. */
export function Segmented<T extends string>({ label, value, options, onChange, className }: SegmentedProps<T>) {
    return (
        <div role="group" aria-label={label} className={cn('border-line inline-flex rounded-md border p-1', className)}>
            {options.map((o) => (
                <button
                    key={o.value}
                    type="button"
                    aria-pressed={value === o.value}
                    onClick={() => onChange(o.value)}
                    className={cn(
                        'ease-calm min-h-11 rounded px-5 text-sm transition-colors duration-150',
                        value === o.value ? 'bg-primary text-primary-foreground' : 'text-ink-soft hover:text-ink',
                    )}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}
