/**
 * Helper tanggal untuk kalender timeline. Semua tanggal berupa string ISO "YYYY-MM-DD" (tanpa jam),
 * dan dihitung pada tengah hari lokal agar tidak bergeser zona waktu atau jam musim panas.
 */

export const WEEKDAYS_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;

const pad = (n: number) => String(n).padStart(2, '0');

export const toIso = (year: number, month: number, day: number) => `${year}-${pad(month)}-${pad(day)}`;

export function parts(iso: string): { year: number; month: number; day: number } {
    const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
    return { year, month, day };
}

const at = (iso: string) => {
    const { year, month, day } = parts(iso);
    return new Date(year, month - 1, day, 12);
};

const fromDate = (d: Date) => toIso(d.getFullYear(), d.getMonth() + 1, d.getDate());

export const shiftDays = (iso: string, delta: number) => {
    const d = at(iso);
    d.setDate(d.getDate() + delta);
    return fromDate(d);
};

/** Geser bulan; hari dijepit ke hari terakhir bulan tujuan (31 Jan + 1 bulan = 28/29 Feb). */
export function shiftMonths(iso: string, delta: number): string {
    const { year, month, day } = parts(iso);
    const target = new Date(year, month - 1 + delta, 1, 12);
    const last = new Date(target.getFullYear(), target.getMonth() + 1, 0, 12).getDate();
    return toIso(target.getFullYear(), target.getMonth() + 1, Math.min(day, last));
}

export const shiftYears = (iso: string, delta: number) => shiftMonths(iso, delta * 12);

/** 0 = Senin … 6 = Minggu. */
export const weekdayIndex = (iso: string) => (at(iso).getDay() + 6) % 7;

export const daysInMonth = (year: number, month: number) => new Date(year, month, 0, 12).getDate();

/** Sel satu bulan, Senin sebagai hari pertama: `null` untuk sel kosong di awal dan akhir agar baris penuh. */
export function monthCells(year: number, month: number): (string | null)[] {
    const lead = weekdayIndex(toIso(year, month, 1));
    const cells: (string | null)[] = Array.from({ length: lead }, () => null);
    for (let day = 1; day <= daysInMonth(year, month); day++) cells.push(toIso(year, month, day));
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
}

/** Tujuh hari (Senin–Minggu) dari pekan yang memuat tanggal itu. */
export function weekOf(iso: string): string[] {
    const monday = shiftDays(iso, -weekdayIndex(iso));
    return Array.from({ length: 7 }, (_, i) => shiftDays(monday, i));
}

export const monthKey = (iso: string) => iso.slice(0, 7);
