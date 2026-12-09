import { usePage } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import { IconAlert, IconCheck, IconX } from '@/components/ui';

export type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
    id: number;
    type: ToastType;
    message: string;
}

const EVENT = 'ims-toast';

export function toast(message: string, type: ToastType = 'success') {
    window.dispatchEvent(new CustomEvent(EVENT, { detail: { message, type } }));
}

export function toastError(message: string) {
    toast(message, 'error');
}

let seq = 0;

function normalize(raw: unknown): { type: ToastType; message: string } | null {
    if (typeof raw === 'string' && raw.trim()) return { type: 'success', message: raw };
    if (raw && typeof raw === 'object') {
        const o = raw as Record<string, unknown>;
        if (typeof o.message === 'string' && o.message.trim()) {
            const type = o.type === 'error' || o.type === 'info' ? o.type : 'success';
            return { type, message: o.message };
        }
        if (typeof o.error === 'string' && o.error.trim()) return { type: 'error', message: o.error };
        if (typeof o.success === 'string' && o.success.trim()) return { type: 'success', message: o.success };
    }
    return null;
}

function IconInfo({ width = 16, height = 16 }: { width?: number; height?: number }) {
    return (
        <svg
            width={width}
            height={height}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            aria-hidden="true"
        >
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 11v5M12 7.8h.01" />
        </svg>
    );
}

const TONE: Record<ToastType, { box: string; Icon: ComponentType<{ width?: number; height?: number }> }> = {
    success: { box: 'bg-okbg text-ok', Icon: IconCheck },
    error: { box: 'bg-dangerbg text-danger', Icon: IconAlert },
    info: { box: 'bg-accentsoft text-accent', Icon: IconInfo },
};

export default function ToastHost() {
    const flash = usePage().flash as { toast?: unknown };
    const [items, setItems] = useState<ToastItem[]>([]);
    const activeKeys = useRef(new Set<string>());
    const timers = useRef(new Map<number, number>());
    const lastFlash = useRef<string | null>(null);

    const dismiss = useCallback((id: number) => {
        setItems((prev) => prev.filter((t) => t.id !== id));
        const timer = timers.current.get(id);
        if (timer) window.clearTimeout(timer);
        timers.current.delete(id);
    }, []);

    const push = useCallback(
        (type: ToastType, message: string) => {
            const key = `${type}:${message}`;
            if (activeKeys.current.has(key)) return;
            activeKeys.current.add(key);
            const id = ++seq;
            setItems((prev) => [...prev.slice(-2), { id, type, message }]);
            const timer = window.setTimeout(
                () => {
                    activeKeys.current.delete(key);
                    dismiss(id);
                },
                type === 'error' ? 6000 : 4000,
            );
            timers.current.set(id, timer);
        },
        [dismiss],
    );

    useEffect(() => {
        const normalized = normalize(flash?.toast);
        if (!normalized) return;
        const key = JSON.stringify(normalized);
        if (lastFlash.current === key) return;
        lastFlash.current = key;
        push(normalized.type, normalized.message);
    }, [flash?.toast, push]);

    useEffect(() => {
        const onToast = (e: Event) => {
            const detail = (e as CustomEvent<{ message?: unknown; type?: unknown }>).detail;
            const normalized = normalize(detail);
            if (normalized) push(normalized.type, normalized.message);
        };
        window.addEventListener(EVENT, onToast);
        return () => window.removeEventListener(EVENT, onToast);
    }, [push]);

    useEffect(() => {
        const timersRef = timers.current;
        return () => {
            timersRef.forEach((timer) => window.clearTimeout(timer));
        };
    }, []);

    if (items.length === 0) return null;

    return (
        <div className="pointer-events-none fixed bottom-5 right-5 z-[70] flex w-[min(360px,calc(100vw-2rem))] flex-col items-end gap-2">
            {items.map((t) => {
                const tone = TONE[t.type];
                const Icon = tone.Icon;
                return (
                    <div
                        key={t.id}
                        role={t.type === 'error' ? 'alert' : 'status'}
                        className="pop-in pointer-events-auto flex w-full items-start gap-3 rounded-xl border border-line2 bg-panel px-4 py-3 shadow-[0_16px_40px_-12px_rgba(16,24,40,0.35)]"
                    >
                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tone.box}`}>
                            <Icon width={16} height={16} />
                        </span>
                        <p className="min-w-0 flex-1 pt-1 text-sm leading-snug text-ink">{t.message}</p>
                        <button
                            type="button"
                            aria-label="Dismiss notification"
                            onClick={() => dismiss(t.id)}
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-faint transition-all hover:bg-rowhover hover:text-ink active:scale-95"
                        >
                            <IconX width={13} height={13} />
                        </button>
                    </div>
                );
            })}
        </div>
    );
}
