import { IconBanknote, IconTrending, npr } from '@/components/ui';

export interface DayPoint {
    day: string;
    net: number;
    tax: number;
    profit: number;
    discount?: number;
    cost?: number;
    sales?: number;
}

export function NetByDayChart({ days }: { days: DayPoint[] }) {
    const max = Math.max(1, ...days.map((d) => d.net));
    if (days.length === 0) {
        return <p className="mt-6 text-sm text-faint">No completed sales in this period.</p>;
    }
    return (
        <div className="mt-4 flex h-44 items-end gap-2 px-1">
            {days.map((d) => (
                <div key={d.day} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                    {days.length <= 10 ? (
                        <span className="whitespace-nowrap font-mono text-[10px] leading-none text-faint">
                            {npr(d.net).replace('Rs ', '')}
                        </span>
                    ) : null}
                    <div
                        className="w-full max-w-14 rounded-t-md bg-accent transition-[height] duration-300"
                        style={{ height: `${Math.max(3, (d.net / max) * 118)}px` }}
                        title={`${d.day} · Net ${npr(d.net)} · Tax ${npr(d.tax)} · Profit ${npr(d.profit)}`}
                    />
                    <span className="max-w-full truncate text-[10px] leading-none text-faint">{d.day.slice(5)}</span>
                </div>
            ))}
        </div>
    );
}

export function MoneySplitChart({
    cost,
    profit,
    tax,
    discount,
}: {
    cost: number;
    profit: number;
    tax: number;
    discount: number;
}) {
    const split = [
        { label: 'Cost', value: cost, color: 'var(--faint)' },
        { label: 'Profit', value: profit, color: 'var(--ok)' },
        { label: 'Tax', value: tax, color: 'var(--warn)' },
        { label: 'Discounts given', value: discount, color: 'var(--line2)' },
    ];
    const total = split.reduce((s, x) => s + x.value, 0) || 1;
    const gross = cost + profit + tax + discount;
    return (
        <div>
            <div
                className="mt-5 flex h-4 w-full overflow-hidden rounded-full"
                role="img"
                aria-label={`Gross ${npr(gross)} split: ${split.map((s) => `${s.label} ${npr(s.value)}`).join(', ')}`}
            >
                {split.map((s) =>
                    s.value > 0 ? (
                        <div
                            key={s.label}
                            style={{ width: `${(s.value / total) * 100}%`, background: s.color }}
                            title={`${s.label} · ${npr(s.value)}`}
                        />
                    ) : null,
                )}
            </div>
            <ul className="mt-4 space-y-1.5 text-sm">
                {split.map((s) => (
                    <li key={s.label} className="flex items-center gap-2">
                        <span
                            className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                            style={{ background: s.color }}
                            aria-hidden="true"
                        />
                        <span className="flex-1 text-muted">{s.label}</span>
                        <span className="font-mono text-[13px]">{npr(s.value)}</span>
                        <span className="w-10 text-right font-mono text-xs text-faint">
                            {total > 0 ? Math.round((s.value / total) * 100) : 0}%
                        </span>
                    </li>
                ))}
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-faint">
                Gross {npr(gross)} = cost + profit + tax + discounts given.
            </p>
        </div>
    );
}

export function FinanceCharts({
    days,
    cost,
    profit,
    tax,
    discount,
}: {
    days: DayPoint[];
    cost: number;
    profit: number;
    tax: number;
    discount: number;
}) {
    return (
        <section className="overflow-hidden rounded-2xl border border-line bg-panel shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <div className="grid grid-cols-1 divide-line lg:grid-cols-[1.35fr_1fr] lg:divide-x">
                <div className="p-5">
                    <h2 className="flex items-center gap-2 text-sm font-semibold">
                        <IconTrending width={16} height={16} className="text-muted" aria-hidden="true" />
                        Net sales by day
                    </h2>
                    <NetByDayChart days={days} />
                </div>
                <div className="border-t border-line p-5 lg:border-t-0">
                    <h2 className="flex items-center gap-2 text-sm font-semibold">
                        <IconBanknote width={16} height={16} className="text-muted" aria-hidden="true" />
                        Where the money goes
                    </h2>
                    <MoneySplitChart cost={cost} profit={profit} tax={tax} discount={discount} />
                </div>
            </div>
        </section>
    );
}
