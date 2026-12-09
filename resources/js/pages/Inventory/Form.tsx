import { Link, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState, type ReactNode } from 'react';
import AppLayout from '@/layouts/AppLayout';
import {
    Field,
    IconBox,
    IconCheck,
    IconClock,
    IconCopy,
    IconFolder,
    IconImage,
    IconMinusCircle,
    IconTag,
    IconX,
    btnGhost,
    btnPrimary,
    inputCls,
    npr,
    parseRupees,
    rupeesInput,
    EmptyState,
} from '@/components/ui';
import type { Category, Product, StockMovement, TaxSchema } from '@/types';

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

export default function Form({
    product,
    categories,
    taxLinks,
    movements,
    inheritedSchemaIds,
}: {
    product: Product | null;
    categories: Category[];
    taxLinks?: { schema_id: number; mode: string }[];
    movements?: StockMovement[];
    inheritedSchemaIds?: number[];
}) {
    const page = usePage().props as unknown as { setting?: { low_stock_default?: number } | null };
    const schemas = (usePage().props as unknown as { taxSchemas?: TaxSchema[] }).taxSchemas ?? [];
    const included = new Set((taxLinks ?? []).filter((l) => l.mode === 'include').map((l) => l.schema_id));
    const excluded = new Set((taxLinks ?? []).filter((l) => l.mode === 'exclude').map((l) => l.schema_id));

    const form = useForm({
        name: product?.name ?? '',
        description: product?.description ?? '',
        category_id: product?.category_id ? String(product.category_id) : '',
        cost_paisa: product?.cost_paisa ?? 0,
        selling_paisa: product?.selling_paisa ?? 0,
        stock: product?.stock ?? 0,
        low_stock_at: product?.low_stock_at ?? page.setting?.low_stock_default ?? 5,
        image_path: product?.image_path ?? '',
        image: null as File | null,
        tax_includes: [...included] as number[],
        tax_excludes: [...excluded] as number[],
    });
    const errors = form.errors as Record<string, string>;
    const catForm = useForm({ name: '' });
    const catErrors = catForm.errors as Record<string, string>;
    const addCategory = () => {
        if (!catForm.data.name.trim()) return;
        catForm.post('/categories', { preserveScroll: true, onSuccess: () => catForm.reset() });
    };

    const stockForm = useForm({ delta: 0, reason: 'purchase', note: '' });
    const [showStock, setShowStock] = useState(false);
    const [copied, setCopied] = useState(false);
    const taxSchemasLocal = schemas.length ? schemas : [];

    useEffect(() => {
        if (!showStock) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setShowStock(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [showStock]);

    // One override per schema at most: include and exclude are mutually exclusive.
    const setOverride = (id: number, val: 'default' | 'include' | 'exclude') => {
        form.setData(
            'tax_includes',
            val === 'include'
                ? [...new Set([...form.data.tax_includes, id])]
                : form.data.tax_includes.filter((x) => x !== id),
        );
        form.setData(
            'tax_excludes',
            val === 'exclude'
                ? [...new Set([...form.data.tax_excludes, id])]
                : form.data.tax_excludes.filter((x) => x !== id),
        );
    };

    const copyId = () => {
        if (!product) return;
        void navigator.clipboard?.writeText(String(10000000 + product.id)).catch(() => undefined);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
    };

    const nameTooLong = form.data.name.length > 70;
    const archived = Boolean(product?.archived_at);

    const pill = (active: boolean, kind: 'default' | 'include' | 'exclude') =>
        `rounded-full px-2.5 py-1 text-xs font-medium transition-all active:scale-95 ${
            active
                ? kind === 'include'
                    ? 'bg-accentsoft text-accent shadow-[0_1px_2px_rgba(16,24,40,0.08)]'
                    : kind === 'exclude'
                      ? 'bg-dangerbg text-danger shadow-[0_1px_2px_rgba(16,24,40,0.08)]'
                      : 'bg-panel text-muted shadow-[0_1px_2px_rgba(16,24,40,0.08)]'
                : 'text-faint hover:text-ink'
        }`;

    return (
        <AppLayout title={product ? 'Edit product' : 'Add product'}>
            <Link href="/inventory" className="text-sm font-medium text-accent hover:underline">
                ← Products
            </Link>

            <form
                id="product-form"
                className="mt-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.transform((d) => ({
                        ...d,
                        category_id: d.category_id ? Number(d.category_id) : null,
                    }));
                    if (product) form.post(`/inventory/${product.id}/update`, { forceFormData: true });
                    else form.post('/inventory', { forceFormData: true });
                }}
            >
                <div className="grid items-start gap-5 pb-24 lg:grid-cols-[minmax(0,1fr)_340px]">
                    <div className="min-w-0 space-y-5">
                        <SectionCard
                            icon={IconBox}
                            title="Product Details"
                            subtitle="Title, description and key highlights."
                            right={
                                product ? (
                                    <span className="flex items-center gap-1.5 rounded-lg border border-line bg-panel2 px-2.5 py-1.5 font-mono text-xs text-muted">
                                        Product ID&nbsp;
                                        <span className="font-semibold text-ink">{10000000 + product.id}</span>
                                        <button
                                            type="button"
                                            onClick={copyId}
                                            aria-label="Copy product ID"
                                            title="Copy ID"
                                            className={`rounded p-0.5 transition-all hover:bg-rowhover active:scale-90 ${copied ? 'text-ok' : 'text-faint hover:text-ink'}`}
                                        >
                                            {copied ? (
                                                <IconCheck width={13} height={13} />
                                            ) : (
                                                <IconCopy width={13} height={13} />
                                            )}
                                        </button>
                                    </span>
                                ) : undefined
                            }
                        >
                            <div className="flex flex-col gap-1.5">
                                <label className="flex items-center justify-between" htmlFor="product-name">
                                    <span className="text-[13px] font-medium text-ink">
                                        Product Title <span className="text-danger">*</span>
                                    </span>
                                    <span className={`font-mono text-xs ${nameTooLong ? 'text-warn' : 'text-faint'}`}>
                                        {form.data.name.length}/70
                                    </span>
                                </label>
                                <input
                                    id="product-name"
                                    className={inputCls}
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                />
                                {errors.name ? (
                                    <span className="text-xs font-medium text-danger">{errors.name}</span>
                                ) : nameTooLong ? (
                                    <span className="text-xs text-warn">
                                        Titles over 70 characters may be truncated in product listings.
                                    </span>
                                ) : null}
                            </div>
                            <div className="mt-5">
                                <Field label="Description (optional)" error={errors.description}>
                                    <textarea
                                        className={inputCls}
                                        rows={5}
                                        value={form.data.description}
                                        onChange={(e) => form.setData('description', e.target.value)}
                                        placeholder="What the customer should know before buying…"
                                    />
                                </Field>
                            </div>
                        </SectionCard>

                        <SectionCard
                            icon={IconImage}
                            title="Product Media"
                            subtitle="Photo shown at the counter and in previews."
                            right={
                                <span className="rounded-md bg-panel2 px-2 py-1 text-xs text-muted">
                                    {product?.image_path ? '1 media item' : 'No image'}
                                </span>
                            }
                        >
                            <div className="flex flex-wrap items-start gap-4">
                                {product?.image_path ? (
                                    <span className="relative shrink-0">
                                        <img
                                            src={`/storage/${product.image_path}`}
                                            alt={product.name}
                                            className="h-32 w-44 rounded-xl border border-line object-cover"
                                        />
                                        <span className="absolute left-2 top-2 rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                            Cover
                                        </span>
                                    </span>
                                ) : (
                                    <span className="flex h-32 w-44 shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line2 bg-panel2 text-faint">
                                        <IconImage width={22} height={22} />
                                        <span className="text-xs">No image yet</span>
                                    </span>
                                )}
                                <div className="min-w-56 flex-1">
                                    <Field
                                        label="Add image"
                                        error={errors.image}
                                        hint="JPEG, PNG, WebP up to 2 MB. Stored locally for now."
                                    >
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className={inputCls}
                                            onChange={(e) => form.setData('image', e.target.files?.[0] ?? null)}
                                        />
                                    </Field>
                                </div>
                            </div>
                        </SectionCard>

                        <SectionCard
                            icon={IconTag}
                            title="Pricing & Stock"
                            subtitle="Cost, selling price and how many are on the shelf."
                            right={
                                product ? (
                                    <button type="button" className={btnGhost} onClick={() => setShowStock(true)}>
                                        <IconMinusCircle width={15} height={15} /> Adjust stock
                                    </button>
                                ) : undefined
                            }
                        >
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Field label="Cost price (Rs)" error={errors.cost_paisa}>
                                    <input
                                        className={`${inputCls} font-mono`}
                                        inputMode="decimal"
                                        value={rupeesInput(form.data.cost_paisa)}
                                        onChange={(e) => form.setData('cost_paisa', parseRupees(e.target.value))}
                                    />
                                </Field>
                                <Field
                                    label="Selling price — includes tax (Rs)"
                                    error={errors.selling_paisa}
                                    hint="The shelf price. Tax is backed out of it at sale time."
                                >
                                    <input
                                        className={`${inputCls} font-mono`}
                                        inputMode="decimal"
                                        value={rupeesInput(form.data.selling_paisa)}
                                        onChange={(e) => form.setData('selling_paisa', parseRupees(e.target.value))}
                                    />
                                </Field>
                                <Field label="Stock" error={errors.stock}>
                                    <input
                                        type="number"
                                        min={0}
                                        className={`${inputCls} font-mono`}
                                        value={form.data.stock}
                                        onChange={(e) => form.setData('stock', Number(e.target.value))}
                                    />
                                </Field>
                                <Field label="Low-stock alert at" error={errors.low_stock_at}>
                                    <input
                                        type="number"
                                        min={0}
                                        className={`${inputCls} font-mono`}
                                        value={form.data.low_stock_at}
                                        onChange={(e) => form.setData('low_stock_at', Number(e.target.value))}
                                    />
                                </Field>
                            </div>
                        </SectionCard>

                        {product ? (
                            <SectionCard
                                icon={IconClock}
                                title="Stock ledger"
                                subtitle="Every stock change, with its reason."
                            >
                                {movements && movements.length > 0 ? (
                                    <ul className="-my-2 divide-y divide-line">
                                        {movements.map((m) => (
                                            <li
                                                key={m.id}
                                                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                                            >
                                                <span>
                                                    <span className="font-medium capitalize">{m.reason}</span>{' '}
                                                    <span className="text-muted">— {m.note}</span>
                                                </span>
                                                <span
                                                    className={`font-mono ${m.delta < 0 ? 'text-danger' : 'text-ok'}`}
                                                >
                                                    {m.delta > 0 ? '+' : ''}
                                                    {m.delta} → {m.balance_after}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <EmptyState
                                        title="No movements yet"
                                        body="Sales, refunds, and manual adjustments will be recorded here with their reason and note."
                                    />
                                )}
                                <p className="mt-3 text-xs text-faint">
                                    Selling price {npr(product.selling_paisa)} · Cost {npr(product.cost_paisa)}
                                </p>
                            </SectionCard>
                        ) : null}
                    </div>

                    <aside className="space-y-5 lg:sticky lg:top-24">
                        <SectionCard icon={IconFolder} title="Organization">
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-[13px] font-medium text-ink">Store visibility</p>
                                    {archived ? (
                                        <span className="rounded-full bg-dangerbg px-2 py-0.5 text-xs font-medium text-danger">
                                            Archived
                                        </span>
                                    ) : (
                                        <span className="rounded-full bg-okbg px-2 py-0.5 text-xs font-medium text-ok">
                                            Visible at POS
                                        </span>
                                    )}
                                </div>
                                <p className="mt-1.5 text-xs leading-relaxed text-faint">
                                    {archived
                                        ? 'Archived products are hidden from POS and inventory lists.'
                                        : product
                                          ? 'Active products can be sold at POS.'
                                          : 'New products start active.'}
                                </p>
                                {product && !archived ? (
                                    <button
                                        type="button"
                                        className="mt-3 text-sm font-medium text-danger hover:underline"
                                        onClick={() => {
                                            if (
                                                confirm(
                                                    `Archive ${product.name}? It will disappear from POS and inventory.`,
                                                )
                                            )
                                                router.post(`/inventory/${product.id}/archive`);
                                        }}
                                    >
                                        Archive product
                                    </button>
                                ) : null}
                            </div>

                            <div className="mt-6 border-t border-line pt-5">
                                <Field label="Category" error={errors.category_id}>
                                    <select
                                        className={inputCls}
                                        value={form.data.category_id}
                                        onChange={(e) => form.setData('category_id', e.target.value)}
                                    >
                                        <option value="">No category</option>
                                        {categories.map((c) => (
                                            <option key={c.id} value={c.id}>
                                                {c.name}
                                            </option>
                                        ))}
                                    </select>
                                    <span className="mt-2 flex flex-col gap-1">
                                        <span className="flex gap-2">
                                            <input
                                                className={inputCls}
                                                placeholder="New category name"
                                                aria-label="New category name"
                                                value={catForm.data.name}
                                                onChange={(e) => catForm.setData('name', e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') {
                                                        e.preventDefault();
                                                        addCategory();
                                                    }
                                                }}
                                            />
                                            <button
                                                type="button"
                                                className={`${btnGhost} shrink-0`}
                                                disabled={catForm.processing || !catForm.data.name.trim()}
                                                onClick={addCategory}
                                            >
                                                Add
                                            </button>
                                        </span>
                                        {catErrors.name ? (
                                            <span className="text-xs font-medium text-danger">{catErrors.name}</span>
                                        ) : catForm.wasSuccessful ? (
                                            <span className="text-xs text-ok">Category added — choose it above.</span>
                                        ) : null}
                                    </span>
                                </Field>
                            </div>

                            {taxSchemasLocal.length > 0 ? (
                                <div className="mt-6 border-t border-line pt-5">
                                    <p className="text-[13px] font-medium text-ink">Tax schemas</p>
                                    <p className="mt-1 text-xs leading-relaxed text-faint">
                                        Inherited schemas already apply by definition. Include forces one on; Exclude
                                        opts this product out.
                                    </p>
                                    <div className="mt-3 space-y-4">
                                        {taxSchemasLocal.map((s) => {
                                            const inherited = (inheritedSchemaIds ?? []).includes(s.id);
                                            const override = form.data.tax_includes.includes(s.id)
                                                ? 'include'
                                                : form.data.tax_excludes.includes(s.id)
                                                  ? 'exclude'
                                                  : 'default';
                                            return (
                                                <div key={s.id}>
                                                    <p className="text-sm font-medium">{s.name}</p>
                                                    <p className="text-xs text-faint">
                                                        {!s.active
                                                            ? 'Schema is inactive'
                                                            : inherited
                                                              ? 'Applied by this schema’s definition'
                                                              : 'Not applied by definition'}
                                                    </p>
                                                    <span
                                                        className="mt-1.5 inline-flex gap-0.5 rounded-full border border-line2 bg-panel2 p-0.5"
                                                        role="radiogroup"
                                                        aria-label={`Tax membership for ${s.name}`}
                                                    >
                                                        <button
                                                            type="button"
                                                            role="radio"
                                                            aria-checked={override === 'default'}
                                                            className={pill(override === 'default', 'default')}
                                                            onClick={() => setOverride(s.id, 'default')}
                                                        >
                                                            {inherited ? 'Inherited' : 'Off'}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            role="radio"
                                                            aria-checked={override === 'include'}
                                                            disabled={inherited}
                                                            title={
                                                                inherited
                                                                    ? 'Already applied by this schema’s definition'
                                                                    : 'Force this schema on for this product'
                                                            }
                                                            className={`${pill(override === 'include', 'include')} disabled:cursor-not-allowed disabled:opacity-40`}
                                                            onClick={() => setOverride(s.id, 'include')}
                                                        >
                                                            Include
                                                        </button>
                                                        <button
                                                            type="button"
                                                            role="radio"
                                                            aria-checked={override === 'exclude'}
                                                            title="Opt this product out of this schema"
                                                            className={pill(override === 'exclude', 'exclude')}
                                                            onClick={() => setOverride(s.id, 'exclude')}
                                                        >
                                                            Exclude
                                                        </button>
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ) : null}
                        </SectionCard>
                    </aside>
                </div>
            </form>

            <div className="no-print pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4">
                <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-line2 bg-panel p-1.5 shadow-[0_16px_40px_-12px_rgba(16,24,40,0.4)]">
                    <Link
                        href="/inventory"
                        className="rounded-xl px-4 py-2 text-sm font-medium text-muted transition-colors hover:bg-rowhover hover:text-ink"
                    >
                        ← Inventory
                    </Link>
                    <button
                        type="submit"
                        form="product-form"
                        disabled={form.processing}
                        className={`${btnPrimary} rounded-xl px-5`}
                    >
                        {form.processing ? 'Saving…' : product ? 'Save changes' : 'Add product'}
                    </button>
                </div>
            </div>

            {product && showStock ? (
                <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Adjust stock">
                    <button
                        type="button"
                        aria-label="Close adjust stock"
                        className="absolute inset-0 cursor-default bg-black/45"
                        onClick={() => setShowStock(false)}
                    />
                    <form
                        className="pop-in absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-line2 bg-panel shadow-[0_24px_60px_-16px_rgba(16,24,40,0.45)]"
                        onSubmit={(e) => {
                            e.preventDefault();
                            stockForm.post(`/inventory/${product.id}/stock`, {
                                onSuccess: () => {
                                    stockForm.reset();
                                    setShowStock(false);
                                },
                            });
                        }}
                    >
                        <header className="flex items-start gap-3 border-b border-line px-5 py-4">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-accentsoft text-accent">
                                <IconMinusCircle width={18} height={18} />
                            </span>
                            <span className="min-w-0 flex-1">
                                <h2 className="text-[15px] font-semibold tracking-tight">Adjust stock</h2>
                                <p className="truncate font-mono text-xs text-faint">
                                    {10000000 + product.id} · {product.name}
                                </p>
                            </span>
                            <button
                                type="button"
                                aria-label="Close"
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-all hover:bg-rowhover hover:text-ink active:scale-95"
                                onClick={() => setShowStock(false)}
                            >
                                <IconX width={16} height={16} />
                            </button>
                        </header>
                        <div className="flex-1 space-y-4 overflow-y-auto p-5">
                            <div className="flex items-center justify-between rounded-xl border border-line bg-panel2 px-4 py-3">
                                <span className="text-sm text-muted">On hand now</span>
                                <span className="font-mono text-base font-semibold">{product.stock}</span>
                            </div>
                            <Field
                                label="Amount to add or remove"
                                error={(stockForm.errors as Record<string, string>).delta}
                                hint="Use a minus sign to remove, e.g. -3"
                            >
                                <input
                                    type="number"
                                    className={`${inputCls} font-mono`}
                                    value={stockForm.data.delta}
                                    onChange={(e) => stockForm.setData('delta', Number(e.target.value))}
                                />
                            </Field>
                            <Field label="Reason" error={(stockForm.errors as Record<string, string>).reason}>
                                <select
                                    className={inputCls}
                                    value={stockForm.data.reason}
                                    onChange={(e) => stockForm.setData('reason', e.target.value)}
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
                                error={(stockForm.errors as Record<string, string>).note}
                                hint="Recorded in the stock ledger."
                            >
                                <textarea
                                    className={inputCls}
                                    rows={4}
                                    value={stockForm.data.note}
                                    onChange={(e) => stockForm.setData('note', e.target.value)}
                                    placeholder="Damaged in transit, miscounted at delivery, supplier short-shipped…"
                                />
                            </Field>
                        </div>
                        <footer className="flex justify-end gap-2 border-t border-line px-5 py-4">
                            <button type="button" className={btnGhost} onClick={() => setShowStock(false)}>
                                Cancel
                            </button>
                            <button type="submit" disabled={stockForm.processing} className={btnPrimary}>
                                {stockForm.processing ? 'Recording…' : 'Record adjustment'}
                            </button>
                        </footer>
                    </form>
                </div>
            ) : null}
        </AppLayout>
    );
}
