import { Link, useForm } from '@inertiajs/react';
import { useMemo, useState, type ReactNode } from 'react';
import AppLayout from '@/layouts/AppLayout';
import {
    Field,
    IconBox,
    IconPercent,
    IconSearch,
    IconTag,
    KbdHint,
    btnGhost,
    btnPrimary,
    inputCls,
    npr,
    parseRupees,
} from '@/components/ui';
import type { Category, Product, TaxSchema } from '@/types';

function SectionCard({
    icon: Icon,
    title,
    subtitle,
    right,
    children,
}: {
    icon: typeof IconBox;
    title: string;
    subtitle?: string;
    right?: ReactNode;
    children: ReactNode;
}) {
    return (
        <section className="rounded-2xl border border-line bg-panel shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <header className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-accentsoft text-accent">
                    <Icon width={18} height={18} />
                </span>
                <span className="min-w-0 flex-1">
                    <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
                    {subtitle ? <p className="text-[13px] leading-snug text-faint">{subtitle}</p> : null}
                </span>
                {right}
            </header>
            <div className="p-5">{children}</div>
        </section>
    );
}

function legacyMatches(f: Record<string, unknown>, p: Product): boolean {
    const cats = Array.isArray(f.category_ids) ? (f.category_ids as number[]) : [];
    if (cats.length && !(p.category_id && cats.includes(p.category_id))) return false;
    if (typeof f.min_price_paisa === 'number' && p.selling_paisa < f.min_price_paisa) return false;
    if (typeof f.max_price_paisa === 'number' && f.max_price_paisa > 0 && p.selling_paisa > f.max_price_paisa)
        return false;
    const q = typeof f.query === 'string' ? f.query.trim().toLowerCase() : '';
    if (q && !p.name.toLowerCase().includes(q)) return false;
    return true;
}

function initialSelected(schema: TaxSchema | null, products: Product[]): number[] {
    if (!schema) return [];
    const f = (schema.filter ?? {}) as Record<string, unknown>;
    if (Array.isArray(f.product_ids)) return f.product_ids as number[];
    if (schema.scope === 'filter') return products.filter((p) => legacyMatches(f, p)).map((p) => p.id);
    return [];
}

export default function Form({
    schema,
    categories,
    products = [],
    kind = 'percent',
}: {
    schema: TaxSchema | null;
    categories: Category[];
    products?: Product[];
    kind?: string;
}) {
    const form = useForm({
        name: schema?.name ?? '',
        kind: schema?.kind ?? kind,
        value: schema ? String(schema.value / 100) : '',
        active: schema?.active ?? true,
        scope: schema && schema.scope === 'all' ? 'all' : schema ? 'selected' : 'all',
        sort: schema?.sort ?? 0,
        selected_ids: initialSelected(schema, products),
    });
    const errors = form.errors as Record<string, string>;

    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('');
    const [minPrice, setMinPrice] = useState('');
    const [maxPrice, setMaxPrice] = useState('');
    const [tab, setTab] = useState<'all' | 'selected'>('all');
    const [ticked, setTicked] = useState<number[]>([]);

    const selectedSet = useMemo(() => new Set(form.data.selected_ids), [form.data.selected_ids]);
    const categoryName = (id: number | null) =>
        id ? (categories.find((c) => c.id === id)?.name ?? 'Uncategorised') : 'Uncategorised';

    const matchesPicker = (p: Product) => {
        if (query && !p.name.toLowerCase().includes(query.trim().toLowerCase())) return false;
        if (category && p.category_id !== Number(category)) return false;
        if (minPrice && p.selling_paisa < parseRupees(minPrice)) return false;
        if (maxPrice && p.selling_paisa > parseRupees(maxPrice)) return false;
        return true;
    };

    const availableAll = products.filter((p) => !selectedSet.has(p.id));
    const selectedAll = products.filter((p) => selectedSet.has(p.id));
    const base = tab === 'all' ? availableAll : selectedAll;
    const shown = base.filter(matchesPicker);

    const switchTab = (next: 'all' | 'selected') => {
        setTab(next);
        setTicked([]);
    };
    const toggleTick = (id: number) => setTicked((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));

    const shownIds = shown.map((p) => p.id);
    const tickedShown = shownIds.filter((id) => ticked.includes(id));
    const allShownTicked = shown.length > 0 && tickedShown.length === shown.length;
    const toggleAllShown = () => {
        if (allShownTicked) {
            setTicked(ticked.filter((id) => !shownIds.includes(id)));
        } else {
            setTicked([...new Set([...ticked, ...shownIds])]);
        }
    };

    const commitTicks = () => {
        if (tab === 'all') {
            form.setData('selected_ids', [...form.data.selected_ids, ...ticked.filter((id) => !selectedSet.has(id))]);
        } else {
            form.setData(
                'selected_ids',
                form.data.selected_ids.filter((id) => !ticked.includes(id)),
            );
        }
        setTicked([]);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const payload = {
            name: form.data.name,
            kind: form.data.kind,
            value: Math.round(parseFloat(form.data.value || '0') * 100),
            active: form.data.active,
            scope: form.data.scope,
            sort: form.data.sort,
            filter: form.data.scope === 'selected' ? { product_ids: form.data.selected_ids } : {},
        };
        form.transform(() => payload);
        if (schema) form.post(`/tax-schemas/${schema.id}/update`);
        else form.post('/tax-schemas');
    };

    return (
        <AppLayout title={schema ? `Edit ${schema.name}` : 'New tax schema'}>
            <Link href="/tax-schemas" className="text-sm font-medium text-accent hover:underline">
                ← Tax schemas
            </Link>

            <form id="tax-schema-form" className="mt-4" onSubmit={submit}>
                <div className="grid items-start gap-5 pb-24 lg:grid-cols-[340px_minmax(0,1fr)]">
                    <div className="min-w-0 space-y-5">
                        <SectionCard
                            icon={IconTag}
                            title="Schema"
                            subtitle="Name and status."
                            right={
                                form.data.active ? (
                                    <span className="rounded-full border border-accent/30 bg-accentsoft px-2 py-0.5 text-xs font-medium text-accent">
                                        Active
                                    </span>
                                ) : (
                                    <span className="rounded-full border border-line bg-panel2 px-2 py-0.5 text-xs font-medium text-faint">
                                        Inactive
                                    </span>
                                )
                            }
                        >
                            <div className="space-y-4">
                                <Field label="Name" error={errors.name}>
                                    <input
                                        className={inputCls}
                                        value={form.data.name}
                                        onChange={(e) => form.setData('name', e.target.value)}
                                        placeholder="VAT 13%"
                                    />
                                </Field>
                                <label className="flex items-center gap-2 text-sm">
                                    <input
                                        type="checkbox"
                                        checked={form.data.active}
                                        onChange={(e) => form.setData('active', e.target.checked)}
                                        className="accent-[var(--accent)]"
                                    />{' '}
                                    Active
                                </label>
                            </div>
                        </SectionCard>

                        <SectionCard icon={IconPercent} title="Tax" subtitle="How much, and how it is charged.">
                            <div className="space-y-4">
                                <Field label="Kind" error={errors.kind}>
                                    <select
                                        className={inputCls}
                                        value={form.data.kind}
                                        onChange={(e) => form.setData('kind', e.target.value)}
                                    >
                                        <option value="percent">Percent</option>
                                        <option value="flat">Flat amount per unit</option>
                                    </select>
                                </Field>
                                <Field
                                    label={form.data.kind === 'percent' ? 'Rate (%)' : 'Amount per unit (Rs)'}
                                    error={errors.value}
                                    hint={
                                        form.data.kind === 'percent'
                                            ? 'Backed out of the discounted price — prices already include tax.'
                                            : 'Fixed amount per unit, backed out of the price.'
                                    }
                                >
                                    <input
                                        className={`${inputCls} font-mono`}
                                        inputMode="decimal"
                                        value={form.data.value}
                                        onChange={(e) => form.setData('value', e.target.value)}
                                        placeholder={form.data.kind === 'percent' ? '13' : '5.00'}
                                    />
                                </Field>
                            </div>
                        </SectionCard>

                        <SectionCard icon={IconBox} title="Applies to" subtitle="Where this schema is charged.">
                            <div className="space-y-2">
                                {[
                                    {
                                        value: 'all',
                                        label: 'All products',
                                        desc: 'Every product in the catalogue.',
                                    },
                                    {
                                        value: 'selected',
                                        label: 'Selected products',
                                        desc: 'Only the products you pick.',
                                    },
                                ].map((o) => (
                                    <label
                                        key={o.value}
                                        className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3.5 py-3 transition-colors ${
                                            form.data.scope === o.value
                                                ? 'border-accent bg-accentsoft/60'
                                                : 'border-line hover:bg-rowhover'
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="applies-to"
                                            checked={form.data.scope === o.value}
                                            onChange={() => form.setData('scope', o.value)}
                                            className="mt-0.5 accent-[var(--accent)]"
                                        />
                                        <span>
                                            <span className="block text-sm font-medium">{o.label}</span>
                                            <span className="block text-xs text-faint">{o.desc}</span>
                                        </span>
                                    </label>
                                ))}
                                {form.data.scope === 'selected' ? (
                                    form.data.selected_ids.length === 0 ? (
                                        <p className="text-xs font-medium text-warn">
                                            No products selected — this schema will apply to nothing until you add some.
                                        </p>
                                    ) : (
                                        <p className="text-xs text-faint">
                                            {form.data.selected_ids.length} product
                                            {form.data.selected_ids.length === 1 ? '' : 's'} selected.
                                        </p>
                                    )
                                ) : null}
                                {errors.scope ? (
                                    <p className="text-xs font-medium text-danger">{errors.scope}</p>
                                ) : null}
                            </div>
                        </SectionCard>
                    </div>

                    <SectionCard
                        icon={IconBox}
                        title="Products"
                        subtitle={
                            form.data.scope === 'selected'
                                ? 'Tick products to add or remove them from this schema.'
                                : 'Pick individual products for this schema.'
                        }
                    >
                        {form.data.scope !== 'selected' ? (
                            <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-line2 bg-panel2 px-5 py-8">
                                <p className="text-sm text-muted">
                                    This schema applies to every product, so there is nothing to pick. Switch “Applies
                                    to” to Selected products to choose individual products.
                                </p>
                                <button
                                    type="button"
                                    className={btnGhost}
                                    onClick={() => form.setData('scope', 'selected')}
                                >
                                    Pick specific products
                                </button>
                            </div>
                        ) : (
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <div className="relative min-w-[170px] flex-1 basis-44">
                                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint">
                                            <IconSearch width={14} height={14} />
                                        </span>
                                        <input
                                            data-search-input=""
                                            className={`${inputCls} h-9 pl-9 pr-14`}
                                            placeholder="Search products…"
                                            value={query}
                                            onChange={(e) => setQuery(e.target.value)}
                                            aria-label="Search products to add"
                                        />
                                        {query ? null : (
                                            <KbdHint className="absolute right-2 top-1/2 -translate-y-1/2" />
                                        )}
                                    </div>
                                    <select
                                        className={`${inputCls} h-9 w-44 flex-none`}
                                        value={category}
                                        onChange={(e) => setCategory(e.target.value)}
                                        aria-label="Filter by category"
                                    >
                                        <option value="">All categories</option>
                                        {categories.map((c) => (
                                            <option key={c.id} value={c.id}>
                                                {c.name}
                                            </option>
                                        ))}
                                    </select>
                                    <input
                                        className={`${inputCls} h-9 w-28 flex-none font-mono`}
                                        inputMode="decimal"
                                        placeholder="Min Rs"
                                        value={minPrice}
                                        onChange={(e) => setMinPrice(e.target.value)}
                                        aria-label="Minimum price"
                                    />
                                    <input
                                        className={`${inputCls} h-9 w-28 flex-none font-mono`}
                                        inputMode="decimal"
                                        placeholder="Max Rs"
                                        value={maxPrice}
                                        onChange={(e) => setMaxPrice(e.target.value)}
                                        aria-label="Maximum price"
                                    />
                                </div>

                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                    <div
                                        className="inline-flex h-9 items-stretch rounded-lg border border-line2 bg-panel p-0.5"
                                        role="tablist"
                                        aria-label="Product list"
                                    >
                                        <button
                                            type="button"
                                            role="tab"
                                            aria-selected={tab === 'all'}
                                            onClick={() => switchTab('all')}
                                            className={`flex items-center rounded-md px-3 text-sm transition-colors ${
                                                tab === 'all'
                                                    ? 'bg-accentsoft font-medium text-accent'
                                                    : 'text-muted hover:text-ink'
                                            }`}
                                        >
                                            All products
                                        </button>
                                        <button
                                            type="button"
                                            role="tab"
                                            aria-selected={tab === 'selected'}
                                            onClick={() => switchTab('selected')}
                                            className={`flex items-center gap-1.5 rounded-md px-3 text-sm transition-colors ${
                                                tab === 'selected'
                                                    ? 'bg-accentsoft font-medium text-accent'
                                                    : 'text-muted hover:text-ink'
                                            }`}
                                        >
                                            Selected
                                            <span className="font-mono text-[11px] leading-none text-faint">
                                                {selectedAll.length}
                                            </span>
                                        </button>
                                    </div>
                                    <span className="text-xs text-faint">
                                        {shown.length} of {base.length} shown
                                        {ticked.length > 0 ? ` · ${ticked.length} ticked` : ''}
                                    </span>
                                    <span className="ml-auto">
                                        {tab === 'all' ? (
                                            <button
                                                type="button"
                                                disabled={ticked.length === 0}
                                                onClick={commitTicks}
                                                className={`${btnPrimary} h-9 px-3 text-[13px]`}
                                            >
                                                Add products{ticked.length > 0 ? ` (${ticked.length})` : ''}
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled={ticked.length === 0}
                                                onClick={commitTicks}
                                                className="inline-flex h-9 items-center rounded-lg bg-dangerbg px-3 text-[13px] font-medium text-danger transition-all hover:opacity-80 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                Remove products{ticked.length > 0 ? ` (${ticked.length})` : ''}
                                            </button>
                                        )}
                                    </span>
                                </div>

                                <div className="mt-3 max-h-[560px] overflow-y-auto rounded-xl border border-line">
                                    <table className="w-full text-left text-sm">
                                        <thead className="sticky top-0 z-10 bg-panel">
                                            <tr className="border-b border-line text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">
                                                <th className="w-10 px-3 py-2.5">
                                                    <input
                                                        type="checkbox"
                                                        checked={allShownTicked}
                                                        ref={(el) => {
                                                            if (el)
                                                                el.indeterminate =
                                                                    !allShownTicked && tickedShown.length > 0;
                                                        }}
                                                        onChange={toggleAllShown}
                                                        disabled={shown.length === 0}
                                                        aria-label="Tick all shown products"
                                                        className="accent-[var(--accent)]"
                                                    />
                                                </th>
                                                <th className="px-2 py-2.5">Product</th>
                                                <th className="px-2 py-2.5">Category</th>
                                                <th className="px-2 py-2.5 text-right">Price</th>
                                                <th className="px-3 py-2.5 text-right">Stock</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-line">
                                            {shown.length === 0 ? (
                                                <tr>
                                                    <td
                                                        colSpan={5}
                                                        className="px-3 py-10 text-center text-sm text-faint"
                                                    >
                                                        {tab === 'selected'
                                                            ? 'No products selected yet — tick products in “All products” and add them.'
                                                            : products.length === 0
                                                              ? 'No products yet — add some in Inventory first.'
                                                              : 'No products match. Try clearing the search or filters.'}
                                                    </td>
                                                </tr>
                                            ) : (
                                                shown.map((p) => {
                                                    const isTicked = ticked.includes(p.id);
                                                    return (
                                                        <tr
                                                            key={p.id}
                                                            onClick={() => toggleTick(p.id)}
                                                            className={`cursor-pointer transition-colors hover:bg-rowhover ${isTicked ? 'bg-accentsoft/50' : ''}`}
                                                        >
                                                            <td className="px-3 py-2.5">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={isTicked}
                                                                    onClick={(e) => e.stopPropagation()}
                                                                    onChange={() => toggleTick(p.id)}
                                                                    aria-label={`Tick ${p.name}`}
                                                                    className="accent-[var(--accent)]"
                                                                />
                                                            </td>
                                                            <td className="px-2 py-2.5">
                                                                <span className="flex min-w-0 items-center gap-2.5">
                                                                    {p.image_path ? (
                                                                        <img
                                                                            src={`/storage/${p.image_path}`}
                                                                            alt=""
                                                                            className="h-9 w-11 shrink-0 rounded-md border border-line object-cover"
                                                                        />
                                                                    ) : (
                                                                        <span className="flex h-9 w-11 shrink-0 items-center justify-center rounded-md border border-line bg-accentsoft text-[13px] font-semibold text-accent">
                                                                            {p.name.charAt(0).toUpperCase()}
                                                                        </span>
                                                                    )}
                                                                    <span className="min-w-0">
                                                                        <span className="block truncate font-medium">
                                                                            {p.name}
                                                                        </span>
                                                                        <span className="block font-mono text-xs text-faint">
                                                                            {10000000 + p.id}
                                                                        </span>
                                                                    </span>
                                                                </span>
                                                            </td>
                                                            <td className="px-2 py-2.5">
                                                                <span className="inline-flex rounded-md border border-line bg-panel2 px-2 py-0.5 text-xs text-muted">
                                                                    {categoryName(p.category_id)}
                                                                </span>
                                                            </td>
                                                            <td className="whitespace-nowrap px-2 py-2.5 text-right font-mono text-[13px]">
                                                                {npr(p.selling_paisa)}
                                                            </td>
                                                            <td className="px-3 py-2.5 text-right">
                                                                <span
                                                                    className={`font-mono text-[13px] font-medium ${p.stock <= 0 ? 'text-danger' : p.stock <= p.low_stock_at ? 'text-warn' : 'text-ink'}`}
                                                                >
                                                                    {p.stock}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    );
                                                })
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </SectionCard>
                </div>
            </form>

            <div className="no-print pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4">
                <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-line2 bg-panel p-1.5 shadow-[0_16px_40px_-12px_rgba(16,24,40,0.4)]">
                    <Link
                        href="/tax-schemas"
                        className="rounded-xl px-4 py-2 text-sm font-medium text-muted transition-colors hover:bg-rowhover hover:text-ink"
                    >
                        ← Tax schemas
                    </Link>
                    <button
                        type="submit"
                        form="tax-schema-form"
                        disabled={form.processing}
                        className={`${btnPrimary} rounded-xl px-5`}
                    >
                        {form.processing ? 'Saving…' : schema ? 'Save changes' : 'Create schema'}
                    </button>
                </div>
            </div>
        </AppLayout>
    );
}
