import { Link, router } from '@inertiajs/react';
import { useRef, useState } from 'react';
import AppLayout from '@/layouts/AppLayout';
import {
    IconBanknote,
    IconBox,
    IconCalendar,
    IconDownload,
    IconPercent,
    IconReceipt,
    IconTag,
    IconTrending,
    btnGhost,
    inputCls,
    npr,
    EmptyState,
} from '@/components/ui';
import { HoverPreviewCard, useHoverPreview } from '@/components/ProductPreview';
import { FinanceCharts } from '@/components/FinanceCharts';
import type { Paginator, Sale, SaleItem } from '@/types';

interface DayTotal {
    day: string;
    sales: number;
    net: number;
    tax: number;
    discount: number;
    cost: number;
    profit: number;
}
interface ProductTotal {
    product_id: number;
    name_snapshot: string;
    qty: number;
    net: number;
    profit: number;
    image_path: string | null;
    description: string | null;
    cost_paisa: number;
    selling_paisa: number;
    stock: number;
    low_stock_at: number;
    category_name: string | null;
}

export default function Index({
    salesPage,
    days,
    products,
    filters,
    itemsBySale,
}: {
    salesPage: Paginator<Sale>;
    days: DayTotal[];
    products: ProductTotal[];
    filters: { from?: string | null; to?: string | null; page?: number };
    itemsBySale?: Record<string, SaleItem[]>;
}) {
    const [from, setFrom] = useState(filters.from ?? '');
    const [to, setTo] = useState(filters.to ?? '');
    const hoverPreview = useHoverPreview();
    const sum = (k: keyof DayTotal) => days.reduce((s, d) => s + Number(d[k] ?? 0), 0);

    // Invoice hover popover: delayed first show, instant switching (same pattern as product previews)
    const [pop, setPop] = useState<{ sale: Sale; x: number; y: number } | null>(null);
    const popReady = useRef(false);
    const popShowTimer = useRef<number | undefined>(undefined);
    const popHideTimer = useRef<number | undefined>(undefined);

    const showPop = (sale: Sale, el: HTMLElement) => {
        const rect = el.getBoundingClientRect();
        const flip = rect.right + 12 + 320 > window.innerWidth;
        const next = {
            sale,
            x: flip ? Math.max(8, rect.left - 332) : rect.right + 12,
            y: Math.min(Math.max(8, rect.top - 8), Math.max(8, window.innerHeight - 340)),
        };
        window.clearTimeout(popHideTimer.current);
        if (popReady.current) {
            setPop(next);
            return;
        }
        window.clearTimeout(popShowTimer.current);
        popShowTimer.current = window.setTimeout(() => {
            popReady.current = true;
            setPop(next);
        }, 250);
    };
    const hidePop = () => {
        window.clearTimeout(popShowTimer.current);
        window.clearTimeout(popHideTimer.current);
        popHideTimer.current = window.setTimeout(() => setPop(null), 160);
    };
    const resetPop = () => {
        window.clearTimeout(popShowTimer.current);
        window.clearTimeout(popHideTimer.current);
        popReady.current = false;
        setPop(null);
    };

    const exportCsv = () => {
        const rows = [
            ['Invoice', 'Date', 'Customer', 'Cost (Rs)', 'Discount (Rs)', 'Tax (Rs)', 'Total (Rs)', 'Profit (Rs)'],
            ...salesPage.data.map((s) => [
                s.invoice_number,
                s.sold_at,
                s.customer_name ?? '',
                String(s.cost_total / 100),
                String(s.discount_total / 100),
                String(s.tax_total / 100),
                String(s.net_total / 100),
                String(s.profit_total / 100),
            ]),
        ];
        const csv = rows.map((r) => r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(',')).join('\n');
        const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = 'finance-sales.csv';
        a.click();
        URL.revokeObjectURL(url);
    };

    const goPage = (page: number) =>
        router.get('/finance', { from: from || undefined, to: to || undefined, page }, { preserveState: true });

    const pageButtons = () => {
        const pages: (number | '…')[] = [];
        for (let i = 1; i <= salesPage.last_page; i++) {
            if (i === 1 || i === salesPage.last_page || Math.abs(i - salesPage.current_page) <= 1) pages.push(i);
            else if (pages[pages.length - 1] !== '…') pages.push('…');
        }
        return pages;
    };

    const minorStats = [
        { label: 'Tax included', value: npr(sum('tax')), Icon: IconPercent },
        { label: 'Discounts', value: `−${npr(sum('discount'))}`, Icon: IconTag },
        { label: 'Cost', value: npr(sum('cost')), Icon: IconBox },
        { label: 'Profit', value: npr(sum('profit')), accent: true, Icon: IconTrending },
        { label: 'Sales', value: String(sum('sales')), Icon: IconReceipt },
    ];

    return (
        <AppLayout
            title="Finance"
            action={
                <button type="button" className={btnGhost} onClick={exportCsv}>
                    <IconDownload width={15} height={15} /> Export CSV
                </button>
            }
        >
            <form
                className="flex flex-wrap items-center gap-2"
                onSubmit={(e) => {
                    e.preventDefault();
                    router.get(
                        '/finance',
                        { from: from || undefined, to: to || undefined, page: 1 },
                        { preserveState: true },
                    );
                }}
            >
                <label className="flex items-center gap-2 text-sm text-muted">
                    <IconCalendar width={15} height={15} className="text-faint" aria-hidden="true" /> From
                    <input
                        type="date"
                        className={`${inputCls} w-40`}
                        value={from}
                        onChange={(e) => setFrom(e.target.value)}
                        aria-label="From date"
                    />
                </label>
                <label className="flex items-center gap-2 text-sm text-muted">
                    To
                    <input
                        type="date"
                        className={`${inputCls} w-40`}
                        value={to}
                        onChange={(e) => setTo(e.target.value)}
                        aria-label="To date"
                    />
                </label>
                <button type="submit" className={btnGhost}>
                    Apply range
                </button>
                {filters.from || filters.to ? (
                    <button
                        type="button"
                        className="text-sm font-medium text-accent hover:underline"
                        onClick={() => {
                            setFrom('');
                            setTo('');
                            router.get('/finance', {}, { preserveState: true });
                        }}
                    >
                        Clear
                    </button>
                ) : null}
            </form>

            <section className="mt-4 flex flex-wrap items-stretch rounded-2xl border border-line bg-panel shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                <div className="min-w-64 flex-1 px-5 py-4">
                    <p className="flex items-center gap-1.5 text-[13px] font-medium text-muted">
                        <IconBanknote width={16} height={16} className="text-accent" aria-hidden="true" /> Net sales
                    </p>
                    <p className="mt-1.5 whitespace-nowrap font-mono text-[26px] font-semibold leading-none tracking-tight">
                        {npr(sum('net'))}
                    </p>
                </div>
                {minorStats.map((s) => (
                    <div key={s.label} className="min-w-36 flex-1 border-line px-5 py-4 max-sm:border-t sm:border-l">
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

            <FinanceCharts
                days={days}
                cost={sum('cost')}
                profit={sum('profit')}
                tax={sum('tax')}
                discount={sum('discount')}
            />

            <section
                className="mt-4 rounded-2xl border border-line bg-panel shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
                onMouseLeave={hoverPreview.reset}
            >
                <div className="p-5 pb-2">
                    <h2 className="flex items-center gap-2 text-sm font-semibold">
                        <IconBox width={16} height={16} className="text-muted" aria-hidden="true" />
                        By product
                    </h2>
                </div>
                {products.length === 0 ? (
                    <div className="px-5 pb-5">
                        <p className="text-sm text-faint">Nothing sold in this range.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto px-5 pb-3">
                        <table className="w-full min-w-[560px] text-sm">
                            <thead className="text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">
                                <tr>
                                    <th className="py-1.5">Product</th>
                                    <th className="text-right">Qty</th>
                                    <th className="text-right">Net</th>
                                    <th className="text-right">Profit</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {products.map((p) => (
                                    <tr key={p.product_id} className="transition-colors hover:bg-rowhover">
                                        <td className="py-1.5">
                                            <button
                                                type="button"
                                                className="cursor-pointer underline decoration-dotted decoration-faint/70 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                                                aria-label={`Preview ${p.name_snapshot}`}
                                                {...hoverPreview.handlersFor(
                                                    {
                                                        id: p.product_id,
                                                        name: p.name_snapshot,
                                                        image_path: p.image_path,
                                                        category_name: p.category_name,
                                                        description: p.description,
                                                        cost_paisa: p.cost_paisa,
                                                        selling_paisa: p.selling_paisa,
                                                        stock: p.stock,
                                                        low_stock_at: p.low_stock_at,
                                                    },
                                                    p.qty,
                                                )}
                                            >
                                                {p.name_snapshot}
                                            </button>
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
                {hoverPreview.state ? (
                    <HoverPreviewCard state={hoverPreview.state} handlers={hoverPreview.cardHandlers} />
                ) : null}
            </section>

            <section
                className="mt-4 rounded-2xl border border-line bg-panel shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
                onMouseLeave={resetPop}
            >
                <div className="px-5 pt-4">
                    <h2 className="flex items-center gap-2 text-sm font-semibold">
                        <IconReceipt width={16} height={16} className="text-muted" aria-hidden="true" />
                        Per-sale detail
                    </h2>
                    <p className="mt-0.5 text-xs text-faint">Hover an invoice for its summary; click to open it.</p>
                </div>
                {salesPage.data.length === 0 ? (
                    <div className="p-5 pt-3">
                        <EmptyState
                            title="No sales in range"
                            body="Completed sales will list their cost, discount, tax, total, and profit here."
                        />
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto px-5 pb-2">
                            <table className="w-full min-w-[680px] text-left text-sm">
                                <thead className="text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">
                                    <tr>
                                        <th className="py-2">Invoice</th>
                                        <th className="text-right">Cost</th>
                                        <th className="text-right">Discount</th>
                                        <th className="text-right">Tax</th>
                                        <th className="text-right">Total</th>
                                        <th className="text-right">Profit</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-line">
                                    {salesPage.data.map((s) => (
                                        <tr key={s.id} className="transition-colors hover:bg-rowhover">
                                            <td className="py-1.5">
                                                <Link
                                                    href={`/sales/${s.id}`}
                                                    className="font-mono text-[13px] font-medium text-accent underline-offset-2 hover:underline"
                                                    onMouseEnter={(e) => showPop(s, e.currentTarget)}
                                                    onMouseLeave={hidePop}
                                                    onFocus={(e) => showPop(s, e.currentTarget)}
                                                    onBlur={hidePop}
                                                >
                                                    {s.invoice_number}
                                                </Link>
                                            </td>
                                            <td className="text-right font-mono">{npr(s.cost_total)}</td>
                                            <td className="text-right font-mono text-muted">
                                                −{npr(s.discount_total)}
                                            </td>
                                            <td className="text-right font-mono">{npr(s.tax_total)}</td>
                                            <td className="text-right font-mono font-medium">{npr(s.net_total)}</td>
                                            <td className="text-right font-mono font-medium text-ok">
                                                {npr(s.profit_total)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <footer className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-3 text-sm text-muted">
                            <p>
                                {salesPage.data.length === 0
                                    ? '0 sales'
                                    : `${(salesPage.current_page - 1) * salesPage.per_page + 1}–${(salesPage.current_page - 1) * salesPage.per_page + salesPage.data.length} of ${salesPage.total}`}
                                <span className="text-faint"> · Page </span>
                                <span className="font-mono font-medium text-ink">{salesPage.current_page}</span>
                            </p>
                            <nav className="ml-auto flex items-center gap-1" aria-label="Pagination">
                                <button
                                    type="button"
                                    disabled={salesPage.current_page <= 1}
                                    onClick={() => goPage(salesPage.current_page - 1)}
                                    className="rounded-md border border-line2 bg-panel px-2 py-1 font-mono text-xs disabled:opacity-40"
                                    aria-label="Previous page"
                                >
                                    ‹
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
                                            aria-current={pg === salesPage.current_page ? 'page' : undefined}
                                            onClick={() => goPage(pg)}
                                            className={`min-w-8 rounded-md px-2 py-1 font-mono text-xs ${
                                                pg === salesPage.current_page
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
                                    disabled={salesPage.current_page >= salesPage.last_page}
                                    onClick={() => goPage(salesPage.current_page + 1)}
                                    className="rounded-md border border-line2 bg-panel px-2 py-1 font-mono text-xs disabled:opacity-40"
                                    aria-label="Next page"
                                >
                                    ›
                                </button>
                            </nav>
                        </footer>
                    </>
                )}
                {pop ? (
                    <div
                        role="tooltip"
                        className="pop-in pointer-events-auto fixed z-50 w-[320px] rounded-2xl border border-line2 bg-panel p-4 shadow-[0_20px_48px_-16px_rgba(16,24,40,0.45)]"
                        style={{ left: pop.x, top: pop.y, width: 320 }}
                        onMouseEnter={() => window.clearTimeout(popHideTimer.current)}
                        onMouseLeave={hidePop}
                    >
                        <div className="flex items-baseline justify-between gap-2">
                            <p className="font-mono text-sm font-semibold">{pop.sale.invoice_number}</p>
                            <p className="text-xs text-faint">{new Date(pop.sale.sold_at).toLocaleString()}</p>
                        </div>
                        <p className="mt-0.5 text-xs text-muted">{pop.sale.customer_name ?? 'Walk-in customer'}</p>
                        <ul className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
                            {(itemsBySale?.[String(pop.sale.id)] ?? []).map((it) => (
                                <li key={it.id} className="flex items-baseline justify-between gap-2">
                                    <span className="min-w-0 flex-1 truncate">
                                        {it.name_snapshot}
                                        <span className="ml-1.5 font-mono text-xs text-faint">×{it.qty}</span>
                                    </span>
                                    <span className="font-mono text-[13px]">{npr(it.net_paisa)}</span>
                                </li>
                            ))}
                        </ul>
                        <dl className="mt-3 space-y-1 border-t border-line pt-3 font-mono text-[13px]">
                            <div className="flex justify-between">
                                <dt className="font-sans text-muted">Subtotal</dt>
                                <dd>{npr(pop.sale.gross_total)}</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="font-sans text-muted">Discount</dt>
                                <dd>−{npr(pop.sale.discount_total)}</dd>
                            </div>
                            {pop.sale.tax_total > 0 ? (
                                <>
                                    <div className="flex justify-between border-t border-line pt-2 font-medium">
                                        <dt className="font-sans">Total incl. tax</dt>
                                        <dd>{npr(pop.sale.gross_total - pop.sale.discount_total)}</dd>
                                    </div>
                                    <div className="flex justify-between pl-3 text-xs text-faint">
                                        <dt className="font-sans">of which tax</dt>
                                        <dd>{npr(pop.sale.tax_total)}</dd>
                                    </div>
                                </>
                            ) : null}
                            <div className="flex justify-between font-semibold">
                                <dt className="font-sans">{pop.sale.tax_total > 0 ? 'Total excl. tax' : 'Total'}</dt>
                                <dd>{npr(pop.sale.net_total)}</dd>
                            </div>
                            <div className="flex justify-between text-ok">
                                <dt className="font-sans">Profit</dt>
                                <dd>{npr(pop.sale.profit_total)}</dd>
                            </div>
                        </dl>
                        <Link
                            href={`/sales/${pop.sale.id}`}
                            className="mt-3 block text-center text-sm font-medium text-accent hover:underline"
                        >
                            Open invoice →
                        </Link>
                    </div>
                ) : null}
            </section>
        </AppLayout>
    );
}
