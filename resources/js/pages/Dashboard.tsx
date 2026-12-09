import { Link } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/AppLayout';
import { FinanceCharts, type DayPoint } from '@/components/FinanceCharts';
import {
    IconBanknote,
    IconBox,
    IconChart,
    IconGrid,
    IconPercent,
    IconReceipt,
    IconTag,
    IconTrending,
    npr,
    EmptyState,
    btnPrimary,
} from '@/components/ui';
import type { Product, Sale, Setting } from '@/types';

interface TopProduct {
    product_id: number;
    name_snapshot: string;
    qty: number;
    net: number;
    profit: number;
}

export default function Dashboard({
    setting,
    lowStock,
    recentSales,
    todaySales,
    todayCount,
    productCount,
    outCount,
    financeDays,
    financeProducts,
}: {
    setting: Setting;
    lowStock: Product[];
    recentSales: Sale[];
    todaySales: number;
    todayCount: number;
    productCount: number;
    outCount: number;
    financeDays: DayPoint[];
    financeProducts: TopProduct[];
}) {
    const [tab, setTab] = useState<'overview' | 'finance'>('overview');
    const counts = [
        { label: 'Products', value: String(productCount) },
        { label: 'Low stock', value: String(lowStock.length) },
        { label: 'Out of stock', value: String(outCount) },
    ];
    const sum = (k: 'net' | 'tax' | 'discount' | 'cost' | 'profit') =>
        financeDays.reduce((s, d) => s + Number(d[k] ?? 0), 0);
    const finSales = financeDays.reduce((s, d) => s + Number((d as { sales?: number }).sales ?? 0), 0);
    const minorStats = [
        { label: 'Tax included', value: npr(sum('tax')), Icon: IconPercent },
        { label: 'Discounts', value: `−${npr(sum('discount'))}`, Icon: IconTag },
        { label: 'Cost', value: npr(sum('cost')), Icon: IconBox },
        { label: 'Profit', value: npr(sum('profit')), accent: true, Icon: IconTrending },
        { label: 'Sales', value: String(finSales), Icon: IconReceipt },
    ];

    const tabBtn = (active: boolean) =>
        `flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm transition-all active:scale-[0.98] sm:flex-none ${
            active ? 'bg-accentsoft font-medium text-accent' : 'text-muted hover:bg-rowhover hover:text-ink'
        }`;

    return (
        <AppLayout
            title="Dashboard"
            action={
                <Link href="/pos" className={btnPrimary}>
                    Open POS
                </Link>
            }
        >
            <div
                className="mb-5 inline-flex w-full gap-1 rounded-xl border border-line2 bg-panel p-1 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:w-auto"
                role="tablist"
                aria-label="Dashboard views"
            >
                <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'overview'}
                    className={tabBtn(tab === 'overview')}
                    onClick={() => setTab('overview')}
                >
                    <IconGrid width={15} height={15} /> Overview
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'finance'}
                    className={tabBtn(tab === 'finance')}
                    onClick={() => setTab('finance')}
                >
                    <IconChart width={15} height={15} /> Finance
                </button>
            </div>

            {tab === 'overview' ? (
                <>
                    <section className="flex flex-wrap items-stretch rounded-2xl border border-line bg-panel shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                        <div className="min-w-56 flex-1 px-6 py-5">
                            <p className="text-[13px] font-medium text-muted">Sales today</p>
                            <p className="mt-1.5 font-mono text-[32px] font-semibold leading-none tracking-tight">
                                {npr(todaySales)}
                            </p>
                            <p className="mt-2 text-xs text-faint">
                                {todayCount} completed · {setting.store_name}
                            </p>
                        </div>
                        {counts.map((s, i) => (
                            <div
                                key={s.label}
                                className={`min-w-36 flex-1 border-line px-6 py-5 ${i > 0 ? 'border-t sm:border-l sm:border-t-0' : 'border-t sm:border-l sm:border-t-0'}`}
                            >
                                <p className="text-[13px] font-medium text-muted">{s.label}</p>
                                <p className="mt-1.5 font-mono text-[22px] font-semibold leading-none tracking-tight">
                                    {s.value}
                                </p>
                            </div>
                        ))}
                    </section>

                    <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
                        <section className="rounded-2xl border border-line bg-panel p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                            <div className="flex items-center justify-between">
                                <h2 className="font-medium">Low stock</h2>
                                <Link
                                    href="/inventory?stock=low"
                                    className="text-sm font-medium text-accent hover:underline"
                                >
                                    View all
                                </Link>
                            </div>
                            {lowStock.length === 0 ? (
                                <p className="mt-4 text-sm leading-relaxed text-muted">
                                    Nothing is low. Stock levels look healthy.
                                </p>
                            ) : (
                                <ul className="mt-3 divide-y divide-line">
                                    {lowStock.map((p) => (
                                        <li key={p.id} className="flex items-center justify-between py-3">
                                            <Link
                                                href={`/inventory/${p.id}`}
                                                className="text-sm font-medium hover:text-accent hover:underline"
                                            >
                                                {p.name}
                                            </Link>
                                            <span className="flex items-center gap-2">
                                                <span className="rounded-md bg-warnbg px-2 py-0.5 font-mono text-[13px] font-medium text-warn">
                                                    {p.stock} left
                                                </span>
                                                <Link
                                                    href={`/inventory/${p.id}`}
                                                    className="text-[13px] font-medium text-accent hover:underline"
                                                >
                                                    Restock
                                                </Link>
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>

                        <section className="rounded-2xl border border-line bg-panel p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                            <div className="flex items-center justify-between">
                                <h2 className="font-medium">Recent sales</h2>
                                <Link href="/sales" className="text-sm font-medium text-accent hover:underline">
                                    All sales
                                </Link>
                            </div>
                            {recentSales.length === 0 ? (
                                <div className="mt-4">
                                    <EmptyState
                                        title="No sales yet"
                                        body="Open POS and complete a first sale. It will appear here with its invoice number."
                                    />
                                </div>
                            ) : (
                                <ul className="mt-3 divide-y divide-line">
                                    {recentSales.map((s) => (
                                        <li key={s.id} className="flex items-center justify-between py-3">
                                            <Link
                                                href={`/sales/${s.id}`}
                                                className="font-mono text-sm font-medium text-accent underline-offset-2 hover:underline"
                                            >
                                                {s.invoice_number}
                                            </Link>
                                            <span className="font-mono text-sm font-medium">{npr(s.net_total)}</span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    </div>
                </>
            ) : (
                <>
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                        <p className="text-sm text-muted">Last 30 days</p>
                        <Link href="/finance" className="ml-auto text-sm font-medium text-accent hover:underline">
                            Open full Finance →
                        </Link>
                    </div>

                    <section className="flex flex-wrap items-stretch rounded-2xl border border-line bg-panel shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                        <div className="min-w-52 flex-1 px-5 py-4">
                            <p className="flex items-center gap-1.5 text-[13px] font-medium text-muted">
                                <IconBanknote width={16} height={16} className="text-accent" aria-hidden="true" /> Net
                                sales
                            </p>
                            <p className="mt-1.5 whitespace-nowrap font-mono text-[26px] font-semibold leading-none tracking-tight">
                                {npr(sum('net'))}
                            </p>
                        </div>
                        {minorStats.map((s) => (
                            <div
                                key={s.label}
                                className="min-w-32 flex-1 border-line px-5 py-4 max-sm:border-t sm:border-l"
                            >
                                <p
                                    className={`flex items-center gap-1.5 text-[13px] font-medium ${
                                        s.accent ? 'text-ok' : 'text-muted'
                                    }`}
                                >
                                    <s.Icon width={15} height={15} aria-hidden="true" /> {s.label}
                                </p>
                                <p
                                    className={`mt-1.5 font-mono text-lg font-semibold leading-none tracking-tight ${
                                        s.accent ? 'text-ok' : ''
                                    }`}
                                >
                                    {s.value}
                                </p>
                            </div>
                        ))}
                    </section>

                    <div className="mt-4">
                        <FinanceCharts
                            days={financeDays}
                            cost={sum('cost')}
                            profit={sum('profit')}
                            tax={sum('tax')}
                            discount={sum('discount')}
                        />
                    </div>

                    <section className="mt-4 rounded-2xl border border-line bg-panel p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                        <h2 className="flex items-center gap-2 text-sm font-semibold">
                            <IconBox width={16} height={16} className="text-muted" aria-hidden="true" />
                            Top products · 30 days
                        </h2>
                        {financeProducts.length === 0 ? (
                            <p className="mt-3 text-sm text-faint">Nothing sold in the last 30 days.</p>
                        ) : (
                            <div className="mt-2 overflow-x-auto">
                                <table className="w-full min-w-[480px] text-sm">
                                    <thead className="text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">
                                        <tr>
                                            <th className="py-1.5">Product</th>
                                            <th className="text-right">Qty</th>
                                            <th className="text-right">Net</th>
                                            <th className="text-right">Profit</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-line">
                                        {financeProducts.map((p) => (
                                            <tr key={p.product_id} className="transition-colors hover:bg-rowhover">
                                                <td className="py-1.5">
                                                    <Link
                                                        href={`/inventory/${p.product_id}`}
                                                        className="hover:text-accent hover:underline"
                                                    >
                                                        {p.name_snapshot}
                                                    </Link>
                                                </td>
                                                <td className="text-right font-mono">{p.qty}</td>
                                                <td className="text-right font-mono">{npr(p.net)}</td>
                                                <td className="text-right font-mono">{npr(p.profit)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </>
            )}
        </AppLayout>
    );
}
