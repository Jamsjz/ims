import { router, useForm } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    IconCart,
    IconChevronDown,
    IconSearch,
    IconX,
    btnPrimary,
    inputCls,
    KbdHint,
    npr,
    parseRupees,
    useCtrlKSearchFocus,
} from '@/components/ui';
import ToastHost, { toastError } from '@/components/Toasts';
import type { Category, Paginator, Product, ResolvedTax, Setting } from '@/types';

interface Item {
    product: Product;
    taxes: ResolvedTax[];
}
interface CartLine {
    product_id: number;
    name: string;
    qty: number;
    max_qty: number;
    unit_price: number;
    unit_cost: number;
    price_override: string;
    discount_kind: string;
    discount_value: string;
    taxes: ResolvedTax[];
}

function roundDiv(n: number, d: number): number {
    return Math.floor(n / d + 0.5);
}

function lineDiscount(l: CartLine, gross: number): number {
    let d = 0;
    if (l.discount_kind === 'percent') d = roundDiv(gross * parseFloat(l.discount_value || '0') * 100, 10000);
    else if (l.discount_kind === 'amount') d = parseRupees(l.discount_value) * l.qty;
    return Math.max(0, Math.min(d, gross));
}

export default function Pos({
    items,
    categories,
    setting,
    filters,
    categoryCounts = {},
}: {
    items: Paginator<Item>;
    categories: Category[];
    setting: Setting;
    filters: { search?: string | null; category_id?: number | null; page: number };
    categoryCounts?: Record<string, number>;
}) {
    const [search, setSearch] = useState(filters.search ?? '');
    const activeCategory = filters.category_id ? String(filters.category_id) : '';
    const [cart, setCart] = useState<CartLine[]>([]);
    const [customer, setCustomer] = useState('');
    const [billKind, setBillKind] = useState('none');
    const [billValue, setBillValue] = useState('');
    const [expandedLines, setExpandedLines] = useState<number[]>([]);
    const [cartOpen, setCartOpen] = useState(false);
    const [lockOpen, setLockOpen] = useState(false);
    const [pin, setPin] = useState('');
    const [pinError, setPinError] = useState('');
    const idleRef = useRef<number | undefined>(undefined);
    const form = useForm({});
    useCtrlKSearchFocus();

    const [visibleItems, setVisibleItems] = useState<Item[]>(items.data);
    const [loadingMore, setLoadingMore] = useState(false);
    const appendingRef = useRef(false);
    const loadingRef = useRef(false);
    const loadNextRef = useRef<() => void>(() => undefined);
    const searchRef = useRef(search);
    searchRef.current = search;
    const filtersRef = useRef(filters);
    filtersRef.current = filters;
    const itemsRef = useRef(items);
    itemsRef.current = items;
    const sentinelRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (appendingRef.current) {
            appendingRef.current = false;
            setVisibleItems((prev) => {
                const ids = new Set(prev.map((i) => i.product.id));
                return [...prev, ...items.data.filter((i) => !ids.has(i.product.id))];
            });
        } else {
            setVisibleItems(items.data);
        }
    }, [items]);

    useEffect(() => {
        setSearch(filters.search ?? '');
    }, [filters.search]);

    useEffect(() => {
        if (search === (filters.search ?? '')) return;
        const t = window.setTimeout(() => {
            router.get(
                '/pos',
                { search: search || undefined, category_id: filtersRef.current.category_id ?? undefined, page: 1 },
                { preserveState: true, only: ['items', 'filters'] },
            );
        }, 250);
        return () => window.clearTimeout(t);
    }, [search, filters.search]);

    loadNextRef.current = () => {
        const current = itemsRef.current;
        if (loadingRef.current || current.current_page >= current.last_page) return;
        loadingRef.current = true;
        setLoadingMore(true);
        appendingRef.current = true;
        router.get(
            '/pos',
            {
                search: searchRef.current || undefined,
                category_id: filtersRef.current.category_id ?? undefined,
                page: current.current_page + 1,
            },
            {
                preserveState: true,
                only: ['items', 'filters'],
                onFinish: () => {
                    appendingRef.current = false;
                    loadingRef.current = false;
                    setLoadingMore(false);
                },
            },
        );
    };

    useEffect(() => {
        const el = sentinelRef.current;
        if (!el) return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) loadNextRef.current();
            },
            { rootMargin: '600px' },
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const applyCategory = (cid: string) =>
        router.get(
            '/pos',
            { search: searchRef.current || undefined, category_id: cid ? Number(cid) : undefined, page: 1 },
            { preserveState: true, only: ['items', 'filters'] },
        );

    const clearProductFilters = () => {
        setSearch('');
        router.get('/pos', { page: 1 }, { preserveState: true, only: ['items', 'filters'] });
    };

    const add = (it: Item) => {
        const inCart = cart.find((l) => l.product_id === it.product.id)?.qty ?? 0;
        if (inCart >= it.product.stock) return;
        setCart((c) => {
            const found = c.find((l) => l.product_id === it.product.id);
            if (found) return c.map((l) => (l.product_id === it.product.id ? { ...l, qty: l.qty + 1 } : l));
            return [
                ...c,
                {
                    product_id: it.product.id,
                    name: it.product.name,
                    qty: 1,
                    max_qty: it.product.stock,
                    unit_price: it.product.selling_paisa,
                    unit_cost: it.product.cost_paisa,
                    price_override: '',
                    discount_kind: 'none',
                    discount_value: '',
                    taxes: it.taxes,
                },
            ];
        });
    };

    const decrement = (productId: number) =>
        setCart((c) =>
            c.flatMap((l) => {
                if (l.product_id !== productId) return [l];
                return l.qty > 1 ? [{ ...l, qty: l.qty - 1 }] : [];
            }),
        );

    const removeLine = (productId: number) => {
        setCart((c) => c.filter((x) => x.product_id !== productId));
        setExpandedLines((s) => s.filter((x) => x !== productId));
    };

    const totals = useMemo(() => {
        let gross = 0,
            discount = 0,
            tax = 0,
            net = 0;
        const lineCalc = cart.map((l) => {
            const price = l.price_override ? parseRupees(l.price_override) : l.unit_price;
            const g = price * l.qty;
            const d = lineDiscount(l, g);
            return { l, g, d, price };
        });
        const afterItem = lineCalc.reduce((s, x) => s + x.g - x.d, 0);
        let bill = 0;
        if (billKind === 'percent') bill = roundDiv(afterItem * parseFloat(billValue || '0') * 100, 10000);
        else if (billKind === 'amount') bill = parseRupees(billValue);
        bill = Math.max(0, Math.min(bill, afterItem));

        for (const { l, g, d, price } of lineCalc) {
            const share = afterItem > 0 ? roundDiv(bill * (g - d), afterItem) : 0;
            const totalDisc = d + share;
            const discounted = g - totalDisc;
            const flatRaw = l.taxes.filter((t) => t.kind === 'flat').reduce((s, t) => s + t.value * l.qty, 0);
            const flat =
                setting.flat_tax_discountable && g > 0
                    ? Math.min(discounted, roundDiv(flatRaw * discounted, g))
                    : Math.min(flatRaw, discounted);
            const rate = l.taxes.filter((t) => t.kind === 'percent').reduce((s, t) => s + t.value, 0);
            const base = Math.max(0, discounted - flat);
            const pctTax = rate > 0 ? roundDiv(base * rate, 10000 + rate) : 0;
            gross += g;
            discount += totalDisc;
            tax += flat + pctTax;
            net += discounted - flat - pctTax;
            void price;
        }
        return { gross, discount, tax, net };
    }, [cart, billKind, billValue, setting.flat_tax_discountable]);

    const cartCount = cart.reduce((s, l) => s + l.qty, 0);
    const lineError = (form.errors as Record<string, string>).lines;
    const lastToastedError = useRef<string | undefined>(undefined);
    useEffect(() => {
        if (lineError && lastToastedError.current !== lineError) {
            lastToastedError.current = lineError;
            toastError(lineError);
        }
    }, [lineError]);

    useEffect(() => {
        const enter = () => {
            if (!document.fullscreenElement) void document.documentElement.requestFullscreen().catch(() => undefined);
        };
        enter();
        window.addEventListener('pointerdown', enter);
        window.addEventListener('keydown', enter);
        return () => {
            window.removeEventListener('pointerdown', enter);
            window.removeEventListener('keydown', enter);
        };
    }, []);

    useEffect(() => {
        window.history.pushState({ imsPos: true }, '', window.location.href);
        const trapBack = () => {
            window.history.pushState({ imsPos: true }, '', window.location.href);
            if (!document.fullscreenElement) void document.documentElement.requestFullscreen().catch(() => undefined);
        };
        window.addEventListener('popstate', trapBack);
        return () => window.removeEventListener('popstate', trapBack);
    }, []);

    useEffect(() => {
        const reset = () => {
            window.clearTimeout(idleRef.current);
            const mins = setting.kiosk_timeout_minutes;
            if (mins > 0) idleRef.current = window.setTimeout(() => setLockOpen(true), mins * 60 * 1000);
        };
        const events = ['keydown', 'pointerdown', 'touchstart'];
        events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
        reset();
        return () => {
            events.forEach((e) => window.removeEventListener(e, reset));
            window.clearTimeout(idleRef.current);
        };
    }, [setting.kiosk_timeout_minutes]);

    useEffect(() => {
        if (!cartOpen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setCartOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [cartOpen]);

    const verifyPin = async () => {
        setPinError('');
        try {
            const match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
            const res = await fetch('/kiosk/pin', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json',
                    ...(match ? { 'X-XSRF-TOKEN': decodeURIComponent(match[1]) } : {}),
                },
                body: JSON.stringify({ pin }),
            });
            const data = await res.json().catch(() => ({ ok: false }));
            if (data.ok) {
                setLockOpen(false);
                setPin('');
            } else {
                setPinError('That PIN does not match.');
            }
        } catch {
            setPinError('Could not verify the PIN. Try again.');
        }
    };

    const checkout = () => {
        setCartOpen(false);
        form.transform(() => ({
            lines: cart.map((l) => ({
                product_id: l.product_id,
                qty: l.qty,
                price_override_paisa: l.price_override ? parseRupees(l.price_override) : null,
                discount_kind: l.discount_kind,
                discount_value:
                    l.discount_kind === 'percent'
                        ? Math.round(parseFloat(l.discount_value || '0') * 100)
                        : l.discount_kind === 'amount'
                          ? parseRupees(l.discount_value)
                          : 0,
            })),
            bill_discount_kind: billKind,
            bill_discount_value:
                billKind === 'percent'
                    ? Math.round(parseFloat(billValue || '0') * 100)
                    : billKind === 'amount'
                      ? parseRupees(billValue)
                      : 0,
            customer_name: customer || null,
        }));
        form.post('/pos/checkout');
    };

    const stepperBtn =
        'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line2 bg-panel text-base font-medium text-ink transition-all hover:bg-rowhover active:scale-95 disabled:cursor-not-allowed disabled:opacity-40';
    const stepperPlus =
        'flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-medium text-white transition-all hover:bg-accent2 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40';

    const cartBody = (
        <>
            {cart.length === 0 ? (
                <div className="flex flex-col items-center gap-1.5 py-10 text-center">
                    <span className="text-faint">
                        <IconCart width={36} height={36} />
                    </span>
                    <p className="text-sm font-medium text-ink">No items selected</p>
                    <p className="text-xs text-faint">Tap a product to get started.</p>
                </div>
            ) : (
                <ul className="flex flex-col gap-2.5">
                    {cart.map((l) => {
                        const price = l.price_override ? parseRupees(l.price_override) : l.unit_price;
                        const gross = price * l.qty;
                        const ext = gross - lineDiscount(l, gross);
                        const isOpen = expandedLines.includes(l.product_id);
                        return (
                            <li key={l.product_id} className="row-in rounded-xl border border-line bg-panel2/60 p-3">
                                <div className="flex items-start gap-2">
                                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{l.name}</span>
                                    <span className="whitespace-nowrap font-mono text-sm font-medium">{npr(ext)}</span>
                                    <button
                                        type="button"
                                        aria-label={`Remove ${l.name}`}
                                        onClick={() => removeLine(l.product_id)}
                                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-faint transition-all hover:bg-dangerbg hover:text-danger active:scale-95"
                                    >
                                        <IconX width={13} height={13} />
                                    </button>
                                </div>
                                <div className="mt-2 flex items-center gap-2">
                                    <button
                                        type="button"
                                        className={stepperBtn}
                                        aria-label={`Remove one ${l.name}`}
                                        onClick={() => decrement(l.product_id)}
                                    >
                                        −
                                    </button>
                                    <span className="min-w-8 text-center font-mono text-[15px] font-medium">
                                        {l.qty}
                                    </span>
                                    <button
                                        type="button"
                                        className={stepperPlus}
                                        disabled={l.qty >= l.max_qty}
                                        aria-label={
                                            l.qty >= l.max_qty
                                                ? `${l.name}: stock limit reached`
                                                : `Add one more ${l.name}`
                                        }
                                        onClick={() =>
                                            setCart((c) =>
                                                c.map((x) =>
                                                    x.product_id === l.product_id
                                                        ? { ...x, qty: Math.min(x.max_qty, x.qty + 1) }
                                                        : x,
                                                ),
                                            )
                                        }
                                    >
                                        +
                                    </button>
                                    <span className="ml-auto font-mono text-xs text-faint">{npr(price)} ea</span>
                                    <button
                                        type="button"
                                        aria-expanded={isOpen}
                                        onClick={() =>
                                            setExpandedLines((s) =>
                                                isOpen ? s.filter((x) => x !== l.product_id) : [...s, l.product_id],
                                            )
                                        }
                                        className="inline-flex items-center gap-0.5 text-xs font-medium text-accent hover:text-accent2"
                                    >
                                        Price / discount
                                        <span
                                            className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                                        >
                                            <IconChevronDown width={13} height={13} />
                                        </span>
                                    </button>
                                </div>
                                {l.qty >= l.max_qty ? (
                                    <p className="mt-1.5 text-xs font-medium text-warn">
                                        All {l.max_qty} in stock are in the cart
                                    </p>
                                ) : null}
                                {isOpen ? (
                                    <div className="mt-2.5 flex flex-wrap gap-2 border-t border-line pt-2.5">
                                        <input
                                            className={`${inputCls} h-9 w-28 font-mono text-base lg:text-sm`}
                                            inputMode="decimal"
                                            placeholder={`Rs ${l.unit_price / 100}`}
                                            value={l.price_override}
                                            aria-label="One-time price in rupees"
                                            onChange={(e) =>
                                                setCart((c) =>
                                                    c.map((x) =>
                                                        x.product_id === l.product_id
                                                            ? { ...x, price_override: e.target.value }
                                                            : x,
                                                    ),
                                                )
                                            }
                                        />
                                        <select
                                            className={`${inputCls} h-9 min-w-0 flex-1 text-base lg:text-sm`}
                                            value={l.discount_kind}
                                            aria-label="Line discount type"
                                            onChange={(e) =>
                                                setCart((c) =>
                                                    c.map((x) =>
                                                        x.product_id === l.product_id
                                                            ? { ...x, discount_kind: e.target.value }
                                                            : x,
                                                    ),
                                                )
                                            }
                                        >
                                            <option value="none">No discount</option>
                                            <option value="percent">% off</option>
                                            <option value="amount">Rs off per unit</option>
                                        </select>
                                        {l.discount_kind !== 'none' ? (
                                            <input
                                                className={`${inputCls} h-9 w-24 font-mono text-base lg:text-sm`}
                                                inputMode="decimal"
                                                value={l.discount_value}
                                                placeholder={l.discount_kind === 'percent' ? '10' : '50'}
                                                aria-label="Discount value"
                                                onChange={(e) =>
                                                    setCart((c) =>
                                                        c.map((x) =>
                                                            x.product_id === l.product_id
                                                                ? { ...x, discount_value: e.target.value }
                                                                : x,
                                                        ),
                                                    )
                                                }
                                            />
                                        ) : null}
                                    </div>
                                ) : null}
                            </li>
                        );
                    })}
                </ul>
            )}

            <div className="mt-4 flex flex-col gap-2">
                <input
                    className={`${inputCls} text-base lg:text-sm`}
                    placeholder="Customer name (optional)"
                    value={customer}
                    onChange={(e) => setCustomer(e.target.value)}
                    aria-label="Customer name (optional)"
                />
                <div className="flex gap-2">
                    <select
                        className={`${inputCls} text-base lg:text-sm`}
                        value={billKind}
                        onChange={(e) => setBillKind(e.target.value)}
                        aria-label="Bill discount type"
                    >
                        <option value="none">Bill discount: none</option>
                        <option value="percent">Bill % off</option>
                        <option value="amount">Bill Rs off</option>
                    </select>
                    {billKind !== 'none' ? (
                        <input
                            className={`${inputCls} font-mono text-base lg:text-sm`}
                            inputMode="decimal"
                            value={billValue}
                            onChange={(e) => setBillValue(e.target.value)}
                            placeholder={billKind === 'percent' ? '5' : '200'}
                            aria-label="Bill discount value"
                        />
                    ) : null}
                </div>
            </div>

            <dl className="mt-4 space-y-1 border-t border-line pt-3 font-mono text-sm">
                <div className="flex justify-between">
                    <dt className="text-faint">Subtotal</dt>
                    <dd>{npr(totals.gross)}</dd>
                </div>
                <div className="flex justify-between">
                    <dt className="text-faint">Discount</dt>
                    <dd>−{npr(totals.discount)}</dd>
                </div>
                {totals.tax > 0 ? (
                    <>
                        <div className="flex justify-between border-t border-line pt-2 font-medium">
                            <dt>Total incl. tax</dt>
                            <dd>{npr(totals.gross - totals.discount)}</dd>
                        </div>
                        <div className="flex justify-between pl-3 text-xs text-faint">
                            <dt>of which tax</dt>
                            <dd>{npr(totals.tax)}</dd>
                        </div>
                    </>
                ) : null}
                <div className="flex justify-between text-base font-semibold">
                    <dt>{totals.tax > 0 ? 'Total excl. tax' : 'Total'}</dt>
                    <dd>{npr(totals.net)}</dd>
                </div>
            </dl>
            <button
                type="button"
                disabled={cart.length === 0 || form.processing || cart.some((l) => l.qty > l.max_qty)}
                onClick={checkout}
                className={`${btnPrimary} mt-4 w-full justify-center py-3 text-base`}
            >
                {form.processing ? 'Saving sale…' : `Complete sale · ${npr(totals.net)}`}
            </button>
            {lineError ? <p className="mt-2 text-xs text-danger">{lineError}</p> : null}
        </>
    );

    const cartHeader = (onClear?: () => void) => (
        <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight">Current sale</h2>
            {cartCount > 0 ? (
                <span className="rounded-full bg-accentsoft px-2 py-0.5 font-mono text-[11px] font-semibold text-accent">
                    {cartCount} item{cartCount === 1 ? '' : 's'}
                </span>
            ) : null}
            {cart.length > 0 ? (
                <button
                    type="button"
                    onClick={() => {
                        setCart([]);
                        setExpandedLines([]);
                        onClear?.();
                    }}
                    className="ml-auto text-xs font-medium text-danger hover:underline"
                >
                    Clear all
                </button>
            ) : null}
        </div>
    );

    return (
        <div className="page-enter min-h-[100dvh] bg-bg font-sans text-ink">
            <div className="mx-auto max-w-[1440px] px-4 pb-28 pt-4 lg:px-6 lg:pb-6">
                <header className="no-print flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h1 className="text-[22px] font-semibold tracking-tight">POS</h1>
                    <span className="truncate text-sm text-faint">{setting.store_name}</span>
                    <span className="ml-auto font-mono text-xs text-faint">
                        {cartCount} item{cartCount === 1 ? '' : 's'} in cart
                    </span>
                </header>

                <div className="mt-4 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
                    <section className="min-w-0">
                        <div className="relative">
                            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint">
                                <IconSearch width={17} height={17} />
                            </span>
                            <input
                                data-search-input=""
                                className={`${inputCls} h-11 pl-11 pr-20 text-base shadow-[0_1px_2px_rgba(16,24,40,0.06)]`}
                                placeholder="Search products…"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                aria-label="Search products"
                                autoFocus
                            />
                            {search ? (
                                <button
                                    type="button"
                                    aria-label="Clear search"
                                    onClick={() => setSearch('')}
                                    className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-faint transition-colors hover:bg-rowhover hover:text-ink active:scale-95"
                                >
                                    <IconX width={14} height={14} />
                                </button>
                            ) : (
                                <KbdHint className="absolute right-3 top-1/2 -translate-y-1/2" />
                            )}
                        </div>

                        <div
                            className="-mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0"
                            role="tablist"
                            aria-label="Product categories"
                        >
                            <button
                                type="button"
                                role="tab"
                                aria-selected={activeCategory === ''}
                                onClick={() => applyCategory('')}
                                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                                    activeCategory === ''
                                        ? 'border-accent bg-accent font-medium text-white'
                                        : 'border-line2 bg-panel text-muted hover:text-ink'
                                }`}
                            >
                                All products
                                <span
                                    className={`font-mono text-[11px] leading-none ${activeCategory === '' ? 'text-white/80' : 'text-faint'}`}
                                >
                                    {categoryCounts['all'] ?? items.total}
                                </span>
                            </button>
                            {categories.map((c) => (
                                <button
                                    key={c.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={activeCategory === String(c.id)}
                                    onClick={() => applyCategory(activeCategory === String(c.id) ? '' : String(c.id))}
                                    className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                                        activeCategory === String(c.id)
                                            ? 'border-accent bg-accent font-medium text-white'
                                            : 'border-line2 bg-panel text-muted hover:text-ink'
                                    }`}
                                >
                                    {c.name}
                                    <span
                                        className={`font-mono text-[11px] leading-none ${activeCategory === String(c.id) ? 'text-white/80' : 'text-faint'}`}
                                    >
                                        {categoryCounts[String(c.id)] ?? 0}
                                    </span>
                                </button>
                            ))}
                        </div>

                        <p className="mt-2 text-xs text-faint">
                            {visibleItems.length} of {items.total} shown
                        </p>

                        {visibleItems.length === 0 ? (
                            <div className="mt-6 rounded-2xl border border-dashed border-line2 bg-panel2 px-6 py-12 text-center">
                                <p className="text-[15px] font-medium text-ink">No products match</p>
                                <p className="mx-auto mt-1 max-w-[45ch] text-sm leading-relaxed text-muted">
                                    Clear the search or pick another category — or add stock in Inventory.
                                </p>
                                {search || activeCategory ? (
                                    <button
                                        type="button"
                                        className="mt-3 text-sm font-medium text-accent hover:text-accent2"
                                        onClick={clearProductFilters}
                                    >
                                        Clear search and filters
                                    </button>
                                ) : null}
                            </div>
                        ) : (
                            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                {visibleItems.map((it) => {
                                    const inCartQty = cart.find((l) => l.product_id === it.product.id)?.qty ?? 0;
                                    const available = it.product.stock - inCartQty;
                                    return (
                                        <div
                                            key={it.product.id}
                                            className={`flex gap-3 rounded-2xl border bg-panel p-2.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-colors ${
                                                inCartQty > 0 ? 'border-accent' : 'border-line'
                                            } ${available <= 0 ? 'opacity-70' : ''}`}
                                        >
                                            <button
                                                type="button"
                                                onClick={() => add(it)}
                                                disabled={available <= 0}
                                                aria-label={
                                                    it.product.stock <= 0
                                                        ? `${it.product.name} out of stock`
                                                        : available <= 0
                                                          ? `${it.product.name}: all ${it.product.stock} in stock are already in the cart`
                                                          : `Add ${it.product.name}, ${available} available`
                                                }
                                                className="relative shrink-0 self-start disabled:cursor-not-allowed"
                                            >
                                                {it.product.image_path ? (
                                                    <img
                                                        src={`/storage/${it.product.image_path}`}
                                                        alt=""
                                                        loading="lazy"
                                                        decoding="async"
                                                        className="h-24 w-24 rounded-xl object-cover"
                                                    />
                                                ) : (
                                                    <span className="flex h-24 w-24 items-center justify-center rounded-xl bg-accentsoft text-2xl font-semibold text-accent">
                                                        {it.product.name.charAt(0).toUpperCase()}
                                                    </span>
                                                )}
                                                {inCartQty > 0 ? (
                                                    <span className="absolute -right-1.5 -top-1.5 rounded-full bg-accent px-1.5 py-0.5 font-mono text-[11px] font-semibold leading-none text-white shadow-[0_2px_6px_rgba(16,24,40,0.3)]">
                                                        ×{inCartQty}
                                                    </span>
                                                ) : null}
                                            </button>
                                            <div className="flex min-w-0 flex-1 flex-col py-0.5">
                                                <div className="flex items-start justify-between gap-2">
                                                    <span className="truncate text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">
                                                        {categories.find((c) => c.id === it.product.category_id)
                                                            ?.name ?? 'Uncategorised'}
                                                    </span>
                                                    <span className="whitespace-nowrap font-mono text-sm font-medium">
                                                        {npr(it.product.selling_paisa)}
                                                    </span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => add(it)}
                                                    disabled={available <= 0}
                                                    className="mt-0.5 truncate text-left text-sm font-medium text-ink disabled:cursor-not-allowed"
                                                >
                                                    {it.product.name}
                                                </button>
                                                <span
                                                    className={`mt-1 inline-flex w-fit rounded px-1.5 py-0.5 text-[11px] font-medium ${
                                                        it.product.stock <= 0
                                                            ? 'bg-dangerbg text-danger'
                                                            : available <= 0
                                                              ? 'bg-warnbg text-warn'
                                                              : it.product.stock <= it.product.low_stock_at
                                                                ? 'bg-warnbg text-warn'
                                                                : 'text-faint'
                                                    }`}
                                                >
                                                    {it.product.stock <= 0
                                                        ? 'Out of stock'
                                                        : available <= 0
                                                          ? `All ${it.product.stock} in cart`
                                                          : `${available} left`}
                                                </span>
                                                <div className="mt-auto flex items-center gap-2 pt-2">
                                                    <button
                                                        type="button"
                                                        className={stepperBtn}
                                                        disabled={inCartQty === 0}
                                                        aria-label={`Remove one ${it.product.name}`}
                                                        onClick={() => decrement(it.product.id)}
                                                    >
                                                        −
                                                    </button>
                                                    <span className="min-w-7 text-center font-mono text-[15px] font-medium">
                                                        {inCartQty}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className={stepperPlus}
                                                        disabled={available <= 0}
                                                        aria-label={
                                                            available <= 0
                                                                ? `${it.product.name}: no more available`
                                                                : `Add ${it.product.name}`
                                                        }
                                                        onClick={() => add(it)}
                                                    >
                                                        +
                                                    </button>
                                                    <span className="ml-auto text-[11px] text-faint">
                                                        {it.product.stock} in stock
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                        <div ref={sentinelRef} aria-hidden="true" className="h-px" />
                        {loadingMore ? (
                            <p className="mt-4 text-center text-sm text-faint">Loading more products…</p>
                        ) : visibleItems.length > 0 && items.current_page >= items.last_page ? (
                            <p className="mt-4 text-center text-xs text-faint">All {items.total} products loaded</p>
                        ) : null}
                    </section>

                    <aside className="hidden lg:sticky lg:top-5 lg:block">
                        <div className="rounded-2xl border border-line bg-panel p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                            <div className="mb-3">{cartHeader()}</div>
                            {cartBody}
                        </div>
                    </aside>
                </div>
            </div>

            <div className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-panel/95 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-sm lg:hidden">
                <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4">
                    <div className="min-w-0">
                        <p className="text-[11px] text-faint">
                            {cartCount} item{cartCount === 1 ? '' : 's'}
                        </p>
                        <p className="truncate font-mono text-[15px] font-semibold leading-tight">{npr(totals.net)}</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setCartOpen(true)}
                        className={`${btnPrimary} flex-1 justify-center py-3 text-base`}
                    >
                        View cart{cartCount > 0 ? ` (${cartCount})` : ''}
                    </button>
                </div>
            </div>

            {cartOpen ? (
                <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Current sale">
                    <button
                        type="button"
                        aria-label="Close cart"
                        className="absolute inset-0 cursor-default bg-black/45"
                        onClick={() => setCartOpen(false)}
                    />
                    <div className="pop-in absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto rounded-t-3xl border-t border-line2 bg-panel p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                        <div className="mb-3 flex items-center gap-2">
                            <div className="min-w-0 flex-1">{cartHeader(() => setCartOpen(false))}</div>
                            <button
                                type="button"
                                aria-label="Close cart"
                                onClick={() => setCartOpen(false)}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition-all hover:bg-rowhover hover:text-ink active:scale-95"
                            >
                                <IconX width={16} height={16} />
                            </button>
                        </div>
                        {cartBody}
                    </div>
                </div>
            ) : null}

            <ToastHost />
            {lockOpen ? (
                <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-bg/90 px-4">
                    <div className="w-full max-w-xs rounded-2xl border border-line2 bg-panel p-6">
                        <h2 className="font-semibold">Locked</h2>
                        <p className="mt-1 text-sm text-muted">Enter the store PIN to continue.</p>
                        <input
                            type="password"
                            inputMode="numeric"
                            className={`${inputCls} mt-4`}
                            value={pin}
                            onChange={(e) => setPin(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') void verifyPin();
                            }}
                            placeholder="PIN"
                            autoFocus
                        />
                        {pinError ? <p className="mt-2 text-xs text-danger">{pinError}</p> : null}
                        <button
                            type="button"
                            className={`${btnPrimary} mt-4 w-full justify-center`}
                            onClick={() => void verifyPin()}
                        >
                            Unlock sale
                        </button>
                        <button
                            type="button"
                            className="mt-2 w-full text-sm text-muted hover:text-ink"
                            onClick={() => {
                                setLockOpen(false);
                                setPin('');
                            }}
                        >
                            Back to sale
                        </button>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
