import { Link, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import AppLayout from '@/layouts/AppLayout';
import {
    IconAlert,
    IconBanknote,
    IconChart,
    IconChevronLeft,
    IconChevronRight,
    IconPercent,
    IconReceipt,
    IconSearch,
    IconX,
    KbdHint,
    btnPrimary,
    inputCls,
    npr,
    EmptyState,
} from '@/components/ui';
import type { Paginator, Sale } from '@/types';

interface Filters {
    search?: string | null;
    status: string;
    page: number;
}

interface Stats {
    revenue: number;
    count: number;
    tax: number;
    avg: number;
}

interface StatusCounts {
    all: number;
    completed: number;
    refunded: number;
}

export default function Index({
    sales,
    filters,
    stats,
    statusCounts,
}: {
    sales: Paginator<Sale>;
    filters: Filters;
    stats: Stats;
    statusCounts: StatusCounts;
}) {
    const [search, setSearch] = useState(filters.search ?? '');
    useEffect(() => {
        setSearch(filters.search ?? '');
    }, [filters.search]);

    const apply = (patch: Partial<Filters>) => {
        router.get('/sales', { ...filters, search: search || undefined, ...patch, page: 1 }, { preserveState: true });
    };
    const clearFilters = () => {
        setSearch('');
        router.get('/sales', { status: 'all', page: 1 }, { preserveState: true });
    };
    const hasActiveFilters = Boolean(search || filters.status !== 'all');

    const statusTabs: { key: string; label: string; count: number }[] = [
        { key: 'all', label: 'All sales', count: statusCounts.all },
        { key: 'completed', label: 'Completed', count: statusCounts.completed },
        { key: 'refunded', label: 'Refunded', count: statusCounts.refunded },
    ];

    const pageButtons = () => {
        const pages: (number | '…')[] = [];
        const last = sales.last_page;
        const cur = sales.current_page;
        for (let i = 1; i <= last; i++) {
            if (i === 1 || i === last || Math.abs(i - cur) <= 1) pages.push(i);
            else if (pages[pages.length - 1] !== '…') pages.push('…');
        }
        return pages;
    };

    const statCards = [
        { label: 'Total revenue', value: npr(stats.revenue), Icon: IconBanknote, tone: '' },
        { label: 'Completed sales', value: String(stats.count), Icon: IconReceipt, tone: '' },
        { label: 'Avg. ticket', value: npr(stats.avg), Icon: IconChart, tone: '' },
        { label: 'Tax collected', value: npr(stats.tax), Icon: IconPercent, tone: '' },
    ];

    return (
        <AppLayout title="Sales">
            <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-panel shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:grid-cols-4">
                {statCards.map((c) => (
                    <div
                        key={c.label}
                        className="border-line px-5 py-4 max-lg:[&:nth-child(odd)]:border-r max-lg:[&:nth-child(n+3)]:border-t lg:[&:not(:last-child)]:border-r"
                    >
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-[13px] font-medium text-muted">{c.label}</p>
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line bg-panel2 text-faint">
                                <c.Icon width={14} height={14} />
                            </span>
                        </div>
                        <p className="mt-1.5 truncate font-mono text-[22px] font-semibold leading-none tracking-tight">
                            {c.value}
                        </p>
                    </div>
                ))}
            </div>
            <p className="mt-2 text-xs text-faint">
                Figures cover the current filter
                {filters.status === 'all' && !search ? ' — all sales.' : ' — clear filters to see all sales.'}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
                <form
                    className="relative min-w-[170px] flex-1 basis-44 sm:max-w-[320px]"
                    onSubmit={(e) => {
                        e.preventDefault();
                        apply({ search, page: 1 });
                    }}
                >
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint">
                        <IconSearch width={15} height={15} />
                    </span>
                    <input
                        data-search-input=""
                        className={`${inputCls} h-9 pl-9 pr-14 shadow-[0_1px_2px_rgba(16,24,40,0.06)]`}
                        placeholder="Search invoice or customer…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        aria-label="Search sales"
                    />
                    {search ? (
                        <button
                            type="button"
                            aria-label="Clear search"
                            className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-faint transition-colors hover:bg-rowhover hover:text-ink active:scale-95"
                            onClick={clearFilters}
                        >
                            <IconX width={13} height={13} />
                        </button>
                    ) : (
                        <KbdHint className="absolute right-2 top-1/2 -translate-y-1/2" />
                    )}
                </form>
                <div
                    className="inline-flex h-9 items-stretch rounded-lg border border-line2 bg-panel p-0.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
                    role="tablist"
                    aria-label="Sale status filter"
                >
                    {statusTabs.map((t) => (
                        <button
                            key={t.key}
                            type="button"
                            role="tab"
                            aria-selected={filters.status === t.key}
                            onClick={() => apply({ status: t.key })}
                            className={`flex items-center gap-1.5 rounded-md px-3 text-sm transition-colors ${
                                filters.status === t.key
                                    ? 'bg-accentsoft font-medium text-accent'
                                    : 'text-muted hover:text-ink'
                            }`}
                        >
                            {t.label}
                            <span className="font-mono text-[11px] leading-none text-faint">{t.count}</span>
                        </button>
                    ))}
                </div>
                {hasActiveFilters ? (
                    <button
                        type="button"
                        className="inline-flex h-9 items-center gap-1 px-2 text-sm font-medium text-accent transition-colors hover:text-accent2"
                        onClick={clearFilters}
                    >
                        <IconX width={13} height={13} /> Clear filters
                    </button>
                ) : null}
                <span className="ml-auto hidden items-center gap-1.5 text-xs text-faint sm:flex">
                    <IconAlert width={13} height={13} /> Click a row to open the bill
                </span>
            </div>

            {sales.total === 0 ? (
                <div className="mt-4">
                    <EmptyState
                        title={hasActiveFilters ? 'No sales match' : 'No sales yet'}
                        body={
                            hasActiveFilters
                                ? 'Try a different invoice number or customer, or clear the filters.'
                                : 'Completed POS sales appear here with their invoice number, totals, and refund action.'
                        }
                    />
                    {hasActiveFilters ? (
                        <button
                            type="button"
                            className="mx-auto mt-3 flex items-center gap-1 text-sm font-medium text-accent hover:text-accent2"
                            onClick={clearFilters}
                        >
                            <IconX width={13} height={13} /> Clear search and filters
                        </button>
                    ) : (
                        <Link href="/pos" className={`${btnPrimary} mx-auto mt-3 flex w-fit`}>
                            Open POS
                        </Link>
                    )}
                </div>
            ) : (
                <>
                    <div className="mt-3 overflow-x-auto rounded-2xl border border-line bg-panel shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                        <table className="w-full min-w-[820px] text-left text-sm">
                            <thead>
                                <tr className="border-b border-line text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">
                                    <th className="px-4 py-3">Date</th>
                                    <th className="px-2 py-3">Invoice</th>
                                    <th className="px-2 py-3">Customer</th>
                                    <th className="px-2 py-3 text-right">Discount</th>
                                    <th className="px-2 py-3 text-right">Tax</th>
                                    <th className="px-2 py-3 text-right">Total</th>
                                    <th className="px-4 py-3">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {sales.data.map((s) => (
                                    <tr
                                        key={s.id}
                                        onClick={() => router.get(`/sales/${s.id}`)}
                                        className="cursor-pointer transition-colors hover:bg-rowhover"
                                    >
                                        <td className="whitespace-nowrap px-4 py-3">
                                            <span className="block text-[13px]">
                                                {new Date(s.sold_at).toLocaleDateString()}
                                            </span>
                                            <span className="block text-xs text-faint">
                                                {new Date(s.sold_at).toLocaleTimeString([], {
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </span>
                                        </td>
                                        <td className="px-2 py-3">
                                            <Link
                                                href={`/sales/${s.id}`}
                                                onClick={(e) => e.stopPropagation()}
                                                className="font-mono font-medium text-accent hover:underline"
                                            >
                                                {s.invoice_number}
                                            </Link>
                                        </td>
                                        <td className="px-2 py-3 text-muted">{s.customer_name ?? 'Walk-in'}</td>
                                        <td className="px-2 py-3 text-right font-mono text-muted">
                                            −{npr(s.discount_total)}
                                        </td>
                                        <td className="px-2 py-3 text-right font-mono text-muted">
                                            {npr(s.tax_total)}
                                        </td>
                                        <td className="px-2 py-3 text-right font-mono font-semibold">
                                            {npr(s.net_total)}
                                        </td>
                                        <td className="px-4 py-3">
                                            {s.status === 'refunded' ? (
                                                <span className="inline-flex rounded-full bg-dangerbg px-2 py-0.5 text-xs font-medium text-danger">
                                                    Refunded
                                                </span>
                                            ) : (
                                                <span className="inline-flex rounded-full bg-okbg px-2 py-0.5 text-xs font-medium text-ok">
                                                    Completed
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <footer className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted">
                        <p>
                            {(sales.current_page - 1) * sales.per_page + 1}–
                            {(sales.current_page - 1) * sales.per_page + sales.data.length} of {sales.total}
                            <span className="text-faint"> · Results per page </span>
                            <span className="font-mono font-medium text-ink">{sales.per_page}</span>
                        </p>
                        <nav className="ml-auto flex items-center gap-1" aria-label="Pagination">
                            <button
                                type="button"
                                disabled={sales.current_page <= 1}
                                onClick={() => apply({ page: sales.current_page - 1 })}
                                className="rounded-md border border-line2 bg-panel px-2 py-1 font-mono text-xs disabled:opacity-40"
                                aria-label="Previous page"
                            >
                                <IconChevronLeft width={13} height={13} />
                            </button>
                            {pageButtons().map((pg, idx) =>
                                pg === '…' ? (
                                    <span key={`gap-${idx}`} className="px-1 text-faint">
                                        …
                                    </span>
                                ) : (
                                    <button
                                        key={pg}
                                        type="button"
                                        aria-current={pg === sales.current_page ? 'page' : undefined}
                                        onClick={() => apply({ page: pg })}
                                        className={`min-w-8 rounded-md px-2 py-1 font-mono text-xs ${
                                            pg === sales.current_page
                                                ? 'bg-accent font-semibold text-white'
                                                : 'border border-line2 bg-panel hover:bg-rowhover'
                                        }`}
                                    >
                                        {pg}
                                    </button>
                                ),
                            )}
                            <button
                                type="button"
                                disabled={sales.current_page >= sales.last_page}
                                onClick={() => apply({ page: sales.current_page + 1 })}
                                className="rounded-md border border-line2 bg-panel px-2 py-1 font-mono text-xs disabled:opacity-40"
                                aria-label="Next page"
                            >
                                <IconChevronRight width={13} height={13} />
                            </button>
                        </nav>
                    </footer>
                </>
            )}
        </AppLayout>
    );
}
