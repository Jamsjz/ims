import { Link, router, useForm } from '@inertiajs/react';
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import AppLayout from '@/layouts/AppLayout';
import { toast } from '@/components/Toasts';
import { HoverPreviewCard, useHoverPreview } from '@/components/ProductPreview';
import {
    btnGhost,
    btnPrimary,
    IconChevronLeft,
    Field,
    IconCheck,
    IconAlert,
    IconBanknote,
    IconBox,
    IconChevronRight,
    IconColumns,
    IconClock,
    IconCopy,
    IconDownload,
    IconMinusCircle,
    IconSearch,
    IconShield,
    IconTag,
    IconX,
    inputCls,
    KbdHint,
    npr,
    EmptyState,
} from '@/components/ui';
import type { Category, Paginator, Product, StockMovement } from '@/types';

interface Filters {
    search?: string | null;
    category_id?: number | null;
    stock: string;
    page: number;
}

function DrawerShell({
    icon: Icon,
    title,
    subtitle,
    onClose,
    children,
    footer,
}: {
    icon: typeof IconBox;
    title: string;
    subtitle: string;
    onClose: () => void;
    children: ReactNode;
    footer: ReactNode;
}) {
    return (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={title}>
            <button
                type="button"
                aria-label="Close"
                className="absolute inset-0 cursor-default bg-black/45"
                onClick={onClose}
            />
            <div className="pop-in absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-line2 bg-panel shadow-[0_24px_60px_-16px_rgba(16,24,40,0.45)]">
                <header className="flex items-start gap-3 border-b border-line px-5 py-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-accentsoft text-accent">
                        <Icon width={18} height={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                        <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
                        <p className="truncate font-mono text-xs text-faint">{subtitle}</p>
                    </span>
                    <button
                        type="button"
                        aria-label="Close"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-all hover:bg-rowhover hover:text-ink active:scale-95"
                        onClick={onClose}
                    >
                        <IconX width={16} height={16} />
                    </button>
                </header>
                <div className="flex-1 space-y-4 overflow-y-auto p-5">{children}</div>
                <footer className="flex justify-end gap-2 border-t border-line px-5 py-4">{footer}</footer>
            </div>
        </div>
    );
}

export default function Index({
    products,
    categories,
    filters,
    total,
    sold,
    lowCount,
    outCount,
    inventoryValue = 0,
    categoryCount = 0,
    movementsByProduct,
    allProducts = [],
}: {
    products: Paginator<Product>;
    categories: Category[];
    filters: Filters;
    total: number;
    sold?: Record<string, number>;
    lowCount?: number;
    outCount?: number;
    inventoryValue?: number;
    categoryCount?: number;
    movementsByProduct?: Record<string, StockMovement[]>;
    allProducts?: Product[];
}) {
    const [search, setSearch] = useState(filters.search ?? '');
    useEffect(() => {
        setSearch(filters.search ?? '');
    }, [filters.search]);
    const [selected, setSelected] = useState<number[]>([]);
    const [colsOpen, setColsOpen] = useState(false);
    const [copiedId, setCopiedId] = useState<number | null>(null);
    const [cols, setCols] = useState<{
        category: boolean;
        sold: boolean;
        price: boolean;
        stock: boolean;
        status: boolean;
    }>(() => {
        try {
            const raw = localStorage.getItem('ims-inventory-cols');
            if (raw) return { category: true, sold: false, price: true, stock: true, status: true, ...JSON.parse(raw) };
        } catch {
            /* storage unavailable */
        }
        return { category: true, sold: false, price: true, stock: true, status: true };
    });

    const [expanded, setExpanded] = useState<number[]>([]);
    const toggleExpand = (id: number) => setExpanded((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

    type DrawerState = { kind: 'adjust' | 'history' | 'safety'; product: Product } | { kind: 'receive' } | null;
    const [drawer, setDrawer] = useState<DrawerState>(null);
    const [receiveProductId, setReceiveProductId] = useState('');
    const adjustForm = useForm({ delta: 0, reason: 'purchase', note: '' });
    const safetyForm = useForm({ low_stock_at: 5 });

    const openDrawer = (next: Exclude<DrawerState, null>) => {
        adjustForm.reset();
        adjustForm.clearErrors();
        if (next.kind === 'safety') safetyForm.setData('low_stock_at', next.product.low_stock_at);
        setReceiveProductId(next.kind === 'receive' ? '' : String(next.product.id));
        setDrawer(next);
    };
    const closeDrawer = () => setDrawer(null);

    useEffect(() => {
        if (!colsOpen && !drawer) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            if (drawer) setDrawer(null);
            else setColsOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [colsOpen, drawer]);

    const hoverPreview = useHoverPreview();

    const toggleCol = (key: keyof typeof cols) => {
        setCols((cur) => {
            const next = { ...cur, [key]: !cur[key] };
            try {
                localStorage.setItem('ims-inventory-cols', JSON.stringify(next));
            } catch {
                /* storage unavailable */
            }
            return next;
        });
    };

    const copyId = (p: Product) => {
        void navigator.clipboard?.writeText(String(10000000 + p.id)).catch(() => undefined);
        toast('Product ID copied');
        setCopiedId(p.id);
        window.setTimeout(() => setCopiedId((cur) => (cur === p.id ? null : cur)), 1500);
    };
    const archiveForms = useForm({});

    const apply = (patch: Partial<Filters>) => {
        router.get(
            '/inventory',
            { ...filters, search: search || undefined, ...patch, page: 1 },
            { preserveState: true },
        );
    };
    const hasActiveFilters = Boolean(search || filters.category_id || filters.stock !== 'all');
    const clearFilters = () => {
        setSearch('');
        router.get('/inventory', { stock: 'all', page: 1 }, { preserveState: true });
    };
    const categoryNameById = new Map(categories.map((c) => [c.id, c.name]));
    const toggle = (id: number) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
    const allOnPage = products.data.length > 0 && products.data.every((p) => selected.includes(p.id));
    const toggleAll = () => setSelected(allOnPage ? [] : products.data.map((p) => p.id));

    const exportCsv = () => {
        const rows = [
            ['Product ID', 'Name', 'Category', 'Cost (Rs)', 'Selling (Rs)', 'Stock', 'Sold'],
            ...products.data.map((p) => [
                String(p.id),
                p.name,
                categories.find((c) => c.id === p.category_id)?.name ?? '',
                String(p.cost_paisa / 100),
                String(p.selling_paisa / 100),
                String(p.stock),
                String(sold?.[String(p.id)] ?? 0),
            ]),
        ];
        const csv = rows.map((r) => r.map((c) => `"${c.replaceAll('"', '""')}"`).join(',')).join('\n');
        const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = 'products.csv';
        a.click();
        URL.revokeObjectURL(url);
    };

    const archiveSelected = () => {
        if (!confirm(`Archive ${selected.length} product(s)? They disappear from inventory and POS.`)) return;
        selected.forEach((id, i) => {
            archiveForms.post(`/inventory/${id}/archive`, {
                preserveScroll: true,
                only: i === selected.length - 1 ? undefined : [],
            });
        });
        setSelected([]);
    };

    const stockTabs: { key: string; label: string; count?: number }[] = [
        { key: 'all', label: 'All stock' },
        { key: 'low', label: 'Low', count: lowCount ?? 0 },
        { key: 'out', label: 'Out', count: outCount ?? 0 },
    ];

    const pageButtons = () => {
        const pages: (number | '…')[] = [];
        const last = products.last_page;
        const cur = products.current_page;
        for (let i = 1; i <= last; i++) {
            if (i === 1 || i === last || Math.abs(i - cur) <= 1) pages.push(i);
            else if (pages[pages.length - 1] !== '…') pages.push('…');
        }
        return pages;
    };

    return (
        <AppLayout
            title="Inventory"
            action={
                <>
                    <button type="button" className={btnGhost} onClick={exportCsv}>
                        <IconDownload width={15} height={15} /> Export
                    </button>
                    <Link href="/inventory/new" className={btnPrimary}>
                        + Add Product
                    </Link>
                </>
            }
        >
            <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-panel shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:grid-cols-4">
                {[
                    { label: 'Total Products', value: String(total), Icon: IconBox, tone: '' },
                    { label: 'Inventory Value', value: npr(inventoryValue), Icon: IconBanknote, tone: '' },
                    {
                        label: 'Low Stock Alerts',
                        value: String(lowCount ?? 0),
                        Icon: IconAlert,
                        tone: 'text-warn',
                        sub: `${outCount ?? 0} out`,
                    },
                    { label: 'Total Categories', value: String(categoryCount), Icon: IconTag, tone: '' },
                ].map((c) => (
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
                        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
                            <span
                                className={`truncate font-mono text-[22px] font-semibold leading-none tracking-tight ${c.tone}`}
                            >
                                {c.value}
                            </span>
                            {c.sub ? <span className="text-xs text-faint">{c.sub} of stock</span> : null}
                        </p>
                    </div>
                ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
                <form
                    className="relative min-w-[170px] flex-1 basis-44 sm:max-w-[300px]"
                    onSubmit={(e) => {
                        e.preventDefault();
                        apply({ search });
                    }}
                >
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint">
                        <IconSearch width={15} height={15} />
                    </span>
                    <input
                        data-search-input=""
                        className={`${inputCls} h-9 pl-9 pr-14 shadow-[0_1px_2px_rgba(16,24,40,0.06)]`}
                        placeholder="Search products…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        aria-label="Search products"
                    />
                    {search ? (
                        <button
                            type="button"
                            aria-label="Clear search"
                            className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-faint transition-colors hover:bg-rowhover hover:text-ink active:scale-95"
                            onClick={() => {
                                setSearch('');
                                router.get(
                                    '/inventory',
                                    { ...filters, search: undefined, page: 1 },
                                    { preserveState: true },
                                );
                            }}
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
                    aria-label="Stock filter"
                >
                    {stockTabs.map((t) => (
                        <button
                            key={t.key}
                            type="button"
                            role="tab"
                            aria-selected={filters.stock === t.key}
                            onClick={() => apply({ stock: t.key })}
                            className={`flex items-center gap-1.5 rounded-md px-3 text-sm transition-colors ${
                                filters.stock === t.key
                                    ? 'bg-accentsoft font-medium text-accent'
                                    : 'text-muted hover:text-ink'
                            }`}
                        >
                            {t.label}
                            {t.count !== undefined ? (
                                <span className="font-mono text-[11px] leading-none text-faint">{t.count}</span>
                            ) : null}
                        </button>
                    ))}
                </div>
                <div className="min-w-36 flex-1 basis-36 sm:w-44 sm:flex-none">
                    <select
                        className={`${inputCls} h-9`}
                        value={filters.category_id ?? ''}
                        aria-label="Category"
                        onChange={(e) => apply({ category_id: e.target.value ? Number(e.target.value) : null })}
                    >
                        <option value="">All categories</option>
                        {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>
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
                <div className="relative">
                    <button
                        type="button"
                        className={`${btnGhost} h-9`}
                        aria-haspopup="true"
                        aria-expanded={colsOpen}
                        aria-label="Choose columns"
                        onClick={() => setColsOpen((v) => !v)}
                    >
                        <IconColumns width={14} height={14} /> Columns
                        <span className="rounded-full bg-accent px-1.5 py-px font-mono text-[10px] font-semibold leading-tight text-white">
                            {Object.values(cols).filter(Boolean).length}
                        </span>
                    </button>
                    {colsOpen ? (
                        <>
                            <button
                                type="button"
                                aria-label="Close column selector"
                                className="fixed inset-0 z-20 cursor-default"
                                onClick={() => setColsOpen(false)}
                            />
                            <div className="pop-in absolute left-0 top-full z-30 mt-1.5 w-52 rounded-xl border border-line2 bg-panel p-2 shadow-[0_16px_40px_-12px_rgba(16,24,40,0.35)]">
                                <p className="px-2 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">
                                    Show columns
                                </p>
                                {(
                                    [
                                        ['status', 'Status'],
                                        ['category', 'Category'],
                                        ['sold', 'Item sold'],
                                        ['price', 'Price'],
                                        ['stock', 'Stock'],
                                    ] as const
                                ).map(([key, label]) => (
                                    <label
                                        key={key}
                                        className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-ink transition-colors hover:bg-rowhover"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={cols[key]}
                                            onChange={() => toggleCol(key)}
                                            className="accent-[var(--accent)]"
                                        />
                                        {label}
                                    </label>
                                ))}
                            </div>
                        </>
                    ) : null}
                </div>
                <button
                    type="button"
                    className={`${btnPrimary} ml-auto h-9`}
                    onClick={() => openDrawer({ kind: 'receive' })}
                >
                    <IconBox width={15} height={15} /> Receive stock
                </button>
            </div>

            {products.data.length === 0 ? (
                <div className="mt-3">
                    <EmptyState
                        title="No products match"
                        body="Add a product with “Add Product”, or clear the search and filters to see the full list."
                    />
                    {hasActiveFilters ? (
                        <button
                            type="button"
                            className="mx-auto mt-3 flex items-center gap-1 text-sm font-medium text-accent hover:text-accent2"
                            onClick={clearFilters}
                        >
                            <IconX width={13} height={13} /> Clear search and filters
                        </button>
                    ) : null}
                </div>
            ) : (
                <div className="relative mt-3" onMouseLeave={hoverPreview.reset}>
                    <div className="relative overflow-x-auto rounded-2xl border border-line bg-panel shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                        <div
                            className="pointer-events-none sticky left-full top-0 z-10 -mb-px h-0 w-10 sm:hidden"
                            aria-hidden="true"
                        >
                            <div className="h-[420px] w-10 bg-gradient-to-l from-panel to-transparent" />
                        </div>
                        <table className="w-full min-w-[500px] text-left text-sm sm:min-w-[820px]">
                            <thead>
                                <tr className="border-b border-line text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">
                                    <th className="px-4 py-3">
                                        <span className="flex items-center gap-1.5">
                                            <span className="h-6 w-6 shrink-0" aria-hidden="true" />
                                            <input
                                                type="checkbox"
                                                checked={allOnPage}
                                                onChange={toggleAll}
                                                aria-label="Select all on page"
                                                className="accent-[var(--accent)]"
                                            />
                                        </span>
                                    </th>
                                    <th className="px-2 py-3">Product</th>
                                    {cols.status ? <th className="px-2 py-3">Status</th> : null}
                                    {cols.category ? <th className="px-2 py-3">Category</th> : null}
                                    {cols.sold ? <th className="px-2 py-3 text-right">Item sold</th> : null}
                                    {cols.price ? <th className="px-2 py-3 text-right">Price</th> : null}
                                    {cols.stock ? <th className="px-4 py-3 text-right">Stock</th> : null}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {products.data.map((p) => {
                                    const low = p.stock <= p.low_stock_at;
                                    const isOpen = expanded.includes(p.id);
                                    const colSpan =
                                        2 +
                                        (cols.status ? 1 : 0) +
                                        (cols.category ? 1 : 0) +
                                        (cols.sold ? 1 : 0) +
                                        (cols.price ? 1 : 0) +
                                        (cols.stock ? 1 : 0);
                                    return (
                                        <Fragment key={p.id}>
                                            <tr className="transition-colors hover:bg-rowhover">
                                                <td className="px-4 py-2.5">
                                                    <span className="flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleExpand(p.id)}
                                                            aria-expanded={isOpen}
                                                            aria-label={
                                                                isOpen
                                                                    ? `Collapse ${p.name} stock actions`
                                                                    : `Expand ${p.name} stock actions`
                                                            }
                                                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-faint transition-all hover:bg-rowhover hover:text-ink active:scale-95"
                                                        >
                                                            <span
                                                                className={`transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`}
                                                            >
                                                                <IconChevronRight width={14} height={14} />
                                                            </span>
                                                        </button>
                                                        <input
                                                            type="checkbox"
                                                            checked={selected.includes(p.id)}
                                                            onChange={() => toggle(p.id)}
                                                            aria-label={`Select ${p.name}`}
                                                            className="accent-[var(--accent)]"
                                                        />
                                                    </span>
                                                </td>
                                                <td className="px-2 py-2.5">
                                                    <span className="flex items-center gap-3">
                                                        <button
                                                            type="button"
                                                            aria-label={`Preview ${p.name}`}
                                                            {...hoverPreview.handlersFor(
                                                                {
                                                                    ...p,
                                                                    category_name: p.category_id
                                                                        ? (categoryNameById.get(p.category_id) ?? null)
                                                                        : null,
                                                                },
                                                                sold?.[String(p.id)] ?? 0,
                                                            )}
                                                            className="shrink-0 cursor-pointer overflow-hidden rounded-md border border-line transition-all hover:scale-[1.05] hover:border-accent hover:ring-2 hover:ring-accent/40 active:scale-95"
                                                        >
                                                            {p.image_path ? (
                                                                <img
                                                                    src={`/storage/${p.image_path}`}
                                                                    alt=""
                                                                    className="h-10 w-12 object-cover"
                                                                />
                                                            ) : (
                                                                <span className="flex h-10 w-12 items-center justify-center bg-accentsoft text-[15px] font-semibold text-accent">
                                                                    {p.name.charAt(0).toUpperCase()}
                                                                </span>
                                                            )}
                                                        </button>
                                                        <span className="flex min-w-0 flex-col">
                                                            <Link
                                                                href={`/inventory/${p.id}`}
                                                                className="truncate font-medium text-ink transition-colors hover:text-accent"
                                                            >
                                                                {p.name}
                                                            </Link>
                                                            <span className="flex items-center gap-1 font-mono text-xs text-faint">
                                                                {10000000 + p.id}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => copyId(p)}
                                                                    aria-label={`Copy ID for ${p.name}`}
                                                                    title="Copy ID"
                                                                    className={`rounded p-0.5 transition-all hover:bg-rowhover active:scale-90 ${
                                                                        copiedId === p.id
                                                                            ? 'text-ok'
                                                                            : 'text-faint hover:text-ink'
                                                                    }`}
                                                                >
                                                                    {copiedId === p.id ? (
                                                                        <IconCheck width={12} height={12} />
                                                                    ) : (
                                                                        <IconCopy width={12} height={12} />
                                                                    )}
                                                                </button>
                                                            </span>
                                                        </span>
                                                    </span>
                                                </td>
                                                {cols.status ? (
                                                    <td className="px-2 py-2.5">
                                                        <span className="inline-flex rounded-full border border-accent/30 bg-accentsoft px-2 py-0.5 text-xs font-medium text-accent">
                                                            Active
                                                        </span>
                                                    </td>
                                                ) : null}
                                                {cols.category ? (
                                                    <td className="px-2 py-2.5">
                                                        <span className="inline-flex rounded-md border border-line bg-panel2 px-2 py-0.5 text-xs text-muted">
                                                            {(p.category_id && categoryNameById.get(p.category_id)) ||
                                                                'Uncategorised'}
                                                        </span>
                                                    </td>
                                                ) : null}
                                                {cols.sold ? (
                                                    <td className="px-2 py-2.5 text-right font-mono text-muted">
                                                        {(sold?.[String(p.id)] ?? 0).toLocaleString('en-IN')}
                                                    </td>
                                                ) : null}
                                                {cols.price ? (
                                                    <td className="px-2 py-2.5 text-right font-mono">
                                                        {npr(p.selling_paisa)}
                                                    </td>
                                                ) : null}
                                                {cols.stock ? (
                                                    <td className="px-4 py-2.5 text-right">
                                                        {p.stock <= 0 ? (
                                                            <span className="inline-flex rounded-md bg-dangerbg px-1.5 py-0.5 font-mono text-[13px] font-semibold text-danger">
                                                                0 · out
                                                            </span>
                                                        ) : low ? (
                                                            <span
                                                                className="inline-flex rounded-md bg-warnbg px-1.5 py-0.5 font-mono text-[13px] font-semibold text-warn"
                                                                title={`Low — alerts at ${p.low_stock_at}`}
                                                            >
                                                                {p.stock}
                                                            </span>
                                                        ) : (
                                                            <span className="font-mono font-medium text-ink">
                                                                {p.stock}
                                                            </span>
                                                        )}
                                                    </td>
                                                ) : null}
                                            </tr>
                                            {isOpen ? (
                                                <tr className="bg-panel2/60">
                                                    <td colSpan={colSpan} className="px-3 pb-3 pt-1">
                                                        <div className="pop-in flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-line bg-panel px-4 py-3">
                                                            <span className="text-sm text-muted">
                                                                Cost{' '}
                                                                <span className="font-mono font-medium text-ink">
                                                                    {npr(p.cost_paisa)}
                                                                </span>
                                                            </span>
                                                            <span className="text-sm text-muted">
                                                                Margin{' '}
                                                                <span className="font-mono font-medium text-ink">
                                                                    {npr(p.selling_paisa - p.cost_paisa)}
                                                                </span>
                                                            </span>
                                                            <span className="text-sm text-muted">
                                                                Sold{' '}
                                                                <span className="font-mono font-medium text-ink">
                                                                    {(sold?.[String(p.id)] ?? 0).toLocaleString(
                                                                        'en-IN',
                                                                    )}
                                                                </span>
                                                            </span>
                                                            <span className="text-sm text-muted">
                                                                Alerts at{' '}
                                                                <span className="font-mono font-medium text-ink">
                                                                    {p.low_stock_at}
                                                                </span>
                                                            </span>
                                                            <span className="ml-auto flex items-center gap-1.5">
                                                                <button
                                                                    type="button"
                                                                    aria-label={`Stock history for ${p.name}`}
                                                                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line2 bg-panel px-2.5 text-[13px] font-medium text-muted transition-all hover:text-accent active:scale-95"
                                                                    onClick={() =>
                                                                        openDrawer({ kind: 'history', product: p })
                                                                    }
                                                                >
                                                                    <IconClock width={14} height={14} /> History
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    aria-label={`Safety buffer for ${p.name}`}
                                                                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line2 bg-panel px-2.5 text-[13px] font-medium text-muted transition-all hover:text-accent active:scale-95"
                                                                    onClick={() =>
                                                                        openDrawer({ kind: 'safety', product: p })
                                                                    }
                                                                >
                                                                    <IconShield width={14} height={14} /> Safety buffer
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    aria-label={`Adjust stock for ${p.name}`}
                                                                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-accent bg-accent px-2.5 text-[13px] font-medium text-white transition-all hover:bg-accent2 active:scale-95"
                                                                    onClick={() =>
                                                                        openDrawer({ kind: 'adjust', product: p })
                                                                    }
                                                                >
                                                                    <IconMinusCircle width={14} height={14} /> Adjust
                                                                    stock
                                                                </button>
                                                            </span>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ) : null}
                                        </Fragment>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {hoverPreview.state ? (
                        <HoverPreviewCard state={hoverPreview.state} handlers={hoverPreview.cardHandlers} />
                    ) : null}

                    {selected.length > 0 ? (
                        <div
                            className="no-print pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4"
                            role="region"
                            aria-label="Bulk actions"
                        >
                            <div className="pop-in pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-full border border-line2 bg-panel py-1.5 pl-4 pr-1.5 shadow-[0_12px_32px_-12px_rgba(16,24,40,0.35)]">
                                <span className="text-sm">
                                    <span className="font-mono font-semibold text-accent">{selected.length}</span>{' '}
                                    selected
                                </span>
                                <button
                                    type="button"
                                    className="rounded-full px-2.5 py-1 text-sm text-muted hover:bg-rowhover hover:text-ink"
                                    onClick={() => setSelected([])}
                                >
                                    Clear all
                                </button>
                                <Link
                                    href={`/inventory/${selected[0]}`}
                                    className="rounded-full border border-line2 px-3 py-1.5 text-sm font-medium hover:bg-rowhover"
                                >
                                    Edit info
                                </Link>
                                <button
                                    type="button"
                                    className="rounded-full bg-dangerbg px-3 py-1.5 text-sm font-medium text-danger hover:opacity-80"
                                    onClick={archiveSelected}
                                >
                                    Archive
                                </button>
                                <button
                                    type="button"
                                    aria-label="Clear selection"
                                    className="rounded-full p-1.5 text-faint hover:text-ink"
                                    onClick={() => setSelected([])}
                                >
                                    <IconX width={14} height={14} />
                                </button>
                            </div>
                        </div>
                    ) : null}
                </div>
            )}

            {drawer && (drawer.kind === 'adjust' || drawer.kind === 'receive') ? (
                <DrawerShell
                    icon={IconMinusCircle}
                    title={drawer.kind === 'receive' ? 'Receive stock' : 'Adjust stock'}
                    subtitle={
                        drawer.kind === 'receive'
                            ? 'Add incoming stock to a product'
                            : `${10000000 + drawer.product.id} · ${drawer.product.name}`
                    }
                    onClose={closeDrawer}
                    footer={
                        <>
                            <button type="button" className={btnGhost} onClick={closeDrawer}>
                                Cancel
                            </button>
                            <button
                                type="submit"
                                form="stock-drawer-form"
                                disabled={adjustForm.processing}
                                className={btnPrimary}
                            >
                                {adjustForm.processing ? 'Recording…' : 'Record adjustment'}
                            </button>
                        </>
                    }
                >
                    <form
                        id="stock-drawer-form"
                        className="space-y-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            const targetId = drawer.kind === 'receive' ? receiveProductId : String(drawer.product.id);
                            if (!targetId) return;
                            adjustForm.post(`/inventory/${targetId}/stock`, {
                                onSuccess: closeDrawer,
                                preserveScroll: true,
                            });
                        }}
                    >
                        {drawer.kind === 'receive' ? (
                            <Field label="Product">
                                <select
                                    className={inputCls}
                                    value={receiveProductId}
                                    onChange={(e) => setReceiveProductId(e.target.value)}
                                    aria-label="Product to receive"
                                >
                                    <option value="">Select a product…</option>
                                    {allProducts.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.name} — {p.stock} in stock
                                        </option>
                                    ))}
                                </select>
                            </Field>
                        ) : (
                            <div className="flex items-center justify-between rounded-xl border border-line bg-panel2 px-4 py-3">
                                <span className="text-sm text-muted">On hand now</span>
                                <span className="font-mono text-base font-semibold">{drawer.product.stock}</span>
                            </div>
                        )}
                        <Field
                            label="Amount to add or remove"
                            error={adjustForm.errors.delta as string | undefined}
                            hint="Use a minus sign to remove, e.g. -3"
                        >
                            <input
                                type="number"
                                className={`${inputCls} font-mono`}
                                value={adjustForm.data.delta}
                                onChange={(e) => adjustForm.setData('delta', Number(e.target.value))}
                            />
                        </Field>
                        <Field label="Reason">
                            <select
                                className={inputCls}
                                value={adjustForm.data.reason}
                                onChange={(e) => adjustForm.setData('reason', e.target.value)}
                            >
                                <option value="purchase">Purchase</option>
                                <option value="damage">Damage</option>
                                <option value="theft">Theft</option>
                                <option value="correction">Correction</option>
                                <option value="return">Return</option>
                            </select>
                        </Field>
                        <Field
                            label="Why (required)"
                            error={adjustForm.errors.note as string | undefined}
                            hint="Recorded in the stock ledger."
                        >
                            <textarea
                                className={inputCls}
                                rows={4}
                                value={adjustForm.data.note}
                                onChange={(e) => adjustForm.setData('note', e.target.value)}
                                placeholder="Damaged in transit, miscounted at delivery, supplier short-shipped…"
                            />
                        </Field>
                    </form>
                </DrawerShell>
            ) : null}

            {drawer?.kind === 'history' ? (
                <DrawerShell
                    icon={IconClock}
                    title="Stock history"
                    subtitle={`${10000000 + drawer.product.id} · ${drawer.product.name}`}
                    onClose={closeDrawer}
                    footer={
                        <button type="button" className={btnGhost} onClick={closeDrawer}>
                            Close
                        </button>
                    }
                >
                    {(movementsByProduct?.[String(drawer.product.id)] ?? []).length === 0 ? (
                        <EmptyState
                            title="No movements yet"
                            body="Sales, refunds, and adjustments for this product will appear here."
                        />
                    ) : (
                        <ul className="-my-2 divide-y divide-line">
                            {(movementsByProduct?.[String(drawer.product.id)] ?? []).map((m) => (
                                <li key={m.id} className="py-3 text-sm">
                                    <span className="flex items-center justify-between gap-2">
                                        <span className="font-medium capitalize">{m.reason}</span>
                                        <span className={`font-mono ${m.delta < 0 ? 'text-danger' : 'text-ok'}`}>
                                            {m.delta > 0 ? '+' : ''}
                                            {m.delta} → {m.balance_after}
                                        </span>
                                    </span>
                                    <span className="mt-0.5 block text-muted">{m.note}</span>
                                    <span className="mt-0.5 block text-xs text-faint">
                                        {new Date(m.created_at).toLocaleString()}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </DrawerShell>
            ) : null}

            {drawer?.kind === 'safety' ? (
                <DrawerShell
                    icon={IconShield}
                    title="Safety buffer"
                    subtitle={`${10000000 + drawer.product.id} · ${drawer.product.name}`}
                    onClose={closeDrawer}
                    footer={
                        <>
                            <button type="button" className={btnGhost} onClick={closeDrawer}>
                                Cancel
                            </button>
                            <button
                                type="submit"
                                form="safety-form"
                                disabled={safetyForm.processing}
                                className={btnPrimary}
                            >
                                {safetyForm.processing ? 'Saving…' : 'Save buffer'}
                            </button>
                        </>
                    }
                >
                    <form
                        id="safety-form"
                        className="space-y-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            safetyForm.post(`/inventory/${drawer.product.id}/low-stock`, {
                                onSuccess: closeDrawer,
                                preserveScroll: true,
                            });
                        }}
                    >
                        <div className="flex items-center justify-between rounded-xl border border-line bg-panel2 px-4 py-3">
                            <span className="text-sm text-muted">Stock now</span>
                            <span className="font-mono text-base font-semibold">{drawer.product.stock}</span>
                        </div>
                        <Field
                            label="Alert when stock falls to"
                            error={safetyForm.errors.low_stock_at as string | undefined}
                            hint="Low-stock alerts trigger at or below this number."
                        >
                            <input
                                type="number"
                                min={0}
                                className={`${inputCls} font-mono`}
                                value={safetyForm.data.low_stock_at}
                                onChange={(e) => safetyForm.setData('low_stock_at', Number(e.target.value))}
                            />
                        </Field>
                    </form>
                </DrawerShell>
            ) : null}

            <footer className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted">
                <p>
                    {products.data.length === 0
                        ? '0 products'
                        : `${(products.current_page - 1) * products.per_page + 1}–${(products.current_page - 1) * products.per_page + products.data.length} of ${products.total}`}
                    <span className="text-faint"> · Results per page </span>
                    <span className="font-mono font-medium text-ink">{products.per_page}</span>
                </p>
                <nav className="ml-auto flex items-center gap-1" aria-label="Pagination">
                    <button
                        type="button"
                        disabled={products.current_page <= 1}
                        onClick={() =>
                            router.get(
                                '/inventory',
                                { ...filters, search, page: products.current_page - 1 },
                                { preserveState: true },
                            )
                        }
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
                                aria-current={pg === products.current_page ? 'page' : undefined}
                                onClick={() =>
                                    router.get('/inventory', { ...filters, search, page: pg }, { preserveState: true })
                                }
                                className={`min-w-8 rounded-md px-2 py-1 font-mono text-xs ${
                                    pg === products.current_page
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
                        disabled={products.current_page >= products.last_page}
                        onClick={() =>
                            router.get(
                                '/inventory',
                                { ...filters, search, page: products.current_page + 1 },
                                { preserveState: true },
                            )
                        }
                        className="rounded-md border border-line2 bg-panel px-2 py-1 font-mono text-xs disabled:opacity-40"
                        aria-label="Next page"
                    >
                        <IconChevronRight width={13} height={13} />
                    </button>
                </nav>
            </footer>
        </AppLayout>
    );
}
