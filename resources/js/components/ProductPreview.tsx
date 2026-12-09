import { Link } from '@inertiajs/react';
import { useRef, useState } from 'react';
import { btnPrimary, npr } from '@/components/ui';

export interface PreviewProduct {
    id: number;
    name: string;
    image_path: string | null;
    category_name?: string | null;
    description?: string | null;
    cost_paisa: number;
    selling_paisa: number;
    stock: number;
    low_stock_at: number;
}

export interface PreviewState {
    product: PreviewProduct;
    soldQty?: number;
    x: number;
    y: number;
}

const CARD_W = 288;

/**
 * Hover preview behaviour: first hover waits ~250ms, then moving between
 * products shows the next card instantly. Readiness resets only when the
 * pointer leaves the whole region (call reset() on the container).
 */
export function useHoverPreview() {
    const [state, setState] = useState<PreviewState | null>(null);
    const ready = useRef(false);
    const showTimer = useRef<number | undefined>(undefined);
    const hideTimer = useRef<number | undefined>(undefined);

    const clearTimers = () => {
        window.clearTimeout(showTimer.current);
        window.clearTimeout(hideTimer.current);
    };

    const positionFor = (el: HTMLElement, product: PreviewProduct, soldQty?: number): PreviewState => {
        const rect = el.getBoundingClientRect();
        const flip = rect.right + 12 + CARD_W > window.innerWidth;
        const x = flip ? Math.max(8, rect.left - CARD_W - 12) : rect.right + 12;
        const y = Math.min(Math.max(8, rect.top), Math.max(8, window.innerHeight - 340));
        return { product, soldQty, x, y };
    };

    const show = (next: PreviewState) => {
        window.clearTimeout(hideTimer.current);
        setState(next);
    };

    const scheduleHide = () => {
        window.clearTimeout(showTimer.current);
        window.clearTimeout(hideTimer.current);
        hideTimer.current = window.setTimeout(() => setState(null), 160);
    };

    const reset = () => {
        clearTimers();
        ready.current = false;
        setState(null);
    };

    const handlersFor = (product: PreviewProduct, soldQty?: number) => ({
        onMouseEnter: (e: React.MouseEvent<Element>) => {
            const next = positionFor(e.currentTarget as HTMLElement, product, soldQty);
            if (ready.current) {
                show(next);
                return;
            }
            window.clearTimeout(showTimer.current);
            window.clearTimeout(hideTimer.current);
            showTimer.current = window.setTimeout(() => {
                ready.current = true;
                show(next);
            }, 250);
        },
        onMouseLeave: scheduleHide,
        onFocus: (e: React.FocusEvent<Element>) => show(positionFor(e.currentTarget as HTMLElement, product, soldQty)),
        onBlur: scheduleHide,
        onClick: (e: React.MouseEvent<Element>) => {
            // touch devices have no hover: tap toggles the card
            const next = positionFor(e.currentTarget as HTMLElement, product, soldQty);
            setState((cur) => {
                if (cur && cur.product.id === product.id) return null;
                ready.current = true;
                return next;
            });
        },
    });

    const cardHandlers = {
        onMouseEnter: () => window.clearTimeout(hideTimer.current),
        onMouseLeave: scheduleHide,
    };

    return { state, handlersFor, cardHandlers, reset, hide: scheduleHide };
}

export function HoverPreviewCard({
    state,
    handlers,
}: {
    state: PreviewState;
    handlers: { onMouseEnter: () => void; onMouseLeave: () => void };
}) {
    const { product, soldQty } = state;
    return (
        <div
            role="tooltip"
            className="pop-in pointer-events-auto fixed z-50 w-[288px] rounded-2xl border border-line2 bg-panel p-3 shadow-[0_20px_48px_-16px_rgba(16,24,40,0.45)]"
            style={{ left: state.x, top: state.y, width: CARD_W }}
            {...handlers}
        >
            {product.image_path ? (
                <img
                    src={`/storage/${product.image_path}`}
                    alt={product.name}
                    className="h-24 w-full rounded-lg border border-line object-cover"
                />
            ) : (
                <span
                    className="flex h-16 items-center justify-center rounded-lg bg-accentsoft text-2xl font-semibold text-accent"
                    aria-hidden="true"
                >
                    {product.name.charAt(0).toUpperCase()}
                </span>
            )}
            <h3 className="mt-2.5 truncate text-[15px] font-semibold tracking-tight">{product.name}</h3>
            <p className="mt-1 flex flex-wrap items-center gap-2">
                <span className="inline-flex rounded-md border border-line bg-panel2 px-2 py-0.5 text-xs text-muted">
                    {product.category_name ?? 'Uncategorised'}
                </span>
                <span className="font-mono text-xs text-faint">{10000000 + product.id}</span>
            </p>
            {product.description ? (
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">{product.description}</p>
            ) : null}
            <dl className="mt-3 grid grid-cols-4 gap-2 border-t border-line pt-3 text-center">
                <div>
                    <dt className="text-[11px] text-faint">Price</dt>
                    <dd className="whitespace-nowrap mt-0.5 font-mono text-[13px] font-medium">
                        {npr(product.selling_paisa).replace('Rs ', '')}
                    </dd>
                </div>
                <div>
                    <dt className="text-[11px] text-faint">Cost</dt>
                    <dd className="whitespace-nowrap mt-0.5 font-mono text-[13px] text-muted">
                        {npr(product.cost_paisa).replace('Rs ', '')}
                    </dd>
                </div>
                <div>
                    <dt className="text-[11px] text-faint">Stock</dt>
                    <dd
                        className={`mt-0.5 font-mono text-[13px] font-medium ${
                            product.stock <= 0
                                ? 'text-danger'
                                : product.stock <= product.low_stock_at
                                  ? 'text-warn'
                                  : ''
                        }`}
                    >
                        {product.stock}
                    </dd>
                </div>
                <div>
                    <dt className="text-[11px] text-faint">Sold</dt>
                    <dd className="whitespace-nowrap mt-0.5 font-mono text-[13px] text-muted">
                        {(soldQty ?? 0).toLocaleString('en-IN')}
                    </dd>
                </div>
            </dl>
            <Link href={`/inventory/${product.id}`} className={`${btnPrimary} mt-3 w-full`}>
                Edit product
            </Link>
        </div>
    );
}
