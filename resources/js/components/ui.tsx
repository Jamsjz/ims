import { useEffect, useState, type ReactNode, type SVGProps } from 'react';

export function npr(paisa: number): string {
    const sign = paisa < 0 ? '-' : '';
    const abs = Math.abs(paisa);
    const rupees = Math.floor(abs / 100).toLocaleString('en-IN');
    const rem = String(abs % 100).padStart(2, '0');
    return `${sign}Rs ${rupees}.${rem}`;
}

export function parseRupees(value: string): number {
    const n = parseFloat(value.replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(n)) return 0;
    return Math.round(n * 100);
}

export function rupeesInput(paisa: number): string {
    return (paisa / 100).toFixed(2);
}

const iconProps = {
    width: 16,
    height: 16,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
};

export function IconGrid(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
    );
}

export function IconBox(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="M12 2.5 21 7v10l-9 4.5L3 17V7l9-4.5Z" />
            <path d="M3 7l9 4.5L21 7M12 11.5V21.5" />
        </svg>
    );
}

export function IconReceipt(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="M5 2.5h14V21l-2.3-1.6L14.4 21l-2.4-1.6L9.6 21l-2.3-1.6L5 21V2.5Z" />
            <path d="M8.5 8h7M8.5 12h7" />
        </svg>
    );
}

export function IconPercent(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="M19 5 5 19" />
            <circle cx="7.5" cy="7.5" r="2.5" />
            <circle cx="16.5" cy="16.5" r="2.5" />
        </svg>
    );
}

export function IconChart(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="M3.5 3.5v17h17" />
            <path d="M7 15.5l4-5 3.5 3L19 8" />
        </svg>
    );
}

export function IconGear(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <circle cx="12" cy="12" r="3.2" />
            <path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.2 5.2l2.1 2.1M16.7 16.7l2.1 2.1M18.8 5.2l-2.1 2.1M7.3 16.7l-2.1 2.1" />
        </svg>
    );
}

export function IconSearch(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="m21 21-5.2-5.2" />
        </svg>
    );
}

export function IconSun(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8" />
        </svg>
    );
}

export function IconMoon(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11Z" />
        </svg>
    );
}

export function IconPrinter(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="M7 8V3.5h10V8" />
            <rect x="3.5" y="8" width="17" height="8" rx="1.5" />
            <path d="M7 13.5h10v7H7z" />
        </svg>
    );
}

export function IconDownload(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="M12 3v12m0 0 4.5-4.5M12 15 7.5 10.5M4 20h16" />
        </svg>
    );
}

export function IconChevronLeft(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="m14.5 6-6 6 6 6" />
        </svg>
    );
}

export function IconChevronRight(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="m9.5 6 6 6-6 6" />
        </svg>
    );
}

export function IconCart(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="M3 4h2.5l2.2 12.2a1.5 1.5 0 0 0 1.5 1.3h7.9a1.5 1.5 0 0 0 1.5-1.2L20.5 8H6" />
            <circle cx="10" cy="21" r="1" />
            <circle cx="18" cy="21" r="1" />
        </svg>
    );
}

export function IconCopy(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <rect x="9" y="9" width="11" height="11" rx="2" />
            <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" />
        </svg>
    );
}

export function IconCheck(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="m4.5 12.5 5 5 10-11" />
        </svg>
    );
}

export function IconColumns(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M9 4v16M15 4v16" />
        </svg>
    );
}

export function IconBanknote(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <rect x="2.5" y="6" width="19" height="12" rx="2" />
            <circle cx="12" cy="12" r="2.6" />
            <path d="M6 9.5h.01M18 14.5h.01" />
        </svg>
    );
}

export function IconTag(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="M3.5 12.5v-9h9L21 12.5l-8.5 8.5-9-8.5Z" />
            <circle cx="8" cy="8" r="1.3" />
        </svg>
    );
}

export function IconTrending(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="M3.5 17.5 9 11l4 3.5L20.5 7" />
            <path d="M15.5 7h5v5" />
        </svg>
    );
}

export function IconCalendar(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <rect x="3.5" y="5" width="17" height="16" rx="2" />
            <path d="M3.5 10h17M8 3v4M16 3v4" />
        </svg>
    );
}

export function IconHash(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="M9.5 3.5 8 20.5M16 3.5l-1.5 17M4 9h17M3 15.5h17" />
        </svg>
    );
}

export function IconArrowRight(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="M4 12h15m0 0-5.5-5.5M19 12l-5.5 5.5" />
        </svg>
    );
}

export function IconImage(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <circle cx="9" cy="10" r="1.6" />
            <path d="m4 18 5.5-5.5 3.5 3.5L17 12l3 3" />
        </svg>
    );
}

export function IconFolder(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="M3.5 6.5a2 2 0 0 1 2-2h4l2 2.5h8a1.5 1.5 0 0 1 1.5 1.5v9a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2v-11Z" />
        </svg>
    );
}

export function IconClock(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7.5V12l3 2" />
        </svg>
    );
}

export function IconMinusCircle(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <circle cx="12" cy="12" r="8.5" />
            <path d="M8 12h8" />
        </svg>
    );
}

export function IconSliders(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="M5 7h9M18 7h1M5 12h3M12 12h7M5 17h11M20 17h-1" />
            <circle cx="16" cy="7" r="2" />
            <circle cx="10" cy="12" r="2" />
            <circle cx="18" cy="17" r="2" />
        </svg>
    );
}

export function IconLock(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
            <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.5v2" />
        </svg>
    );
}

export function IconAlert(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="M12 3.5 22 20H2L12 3.5Z" />
            <path d="M12 10v4.5M12 17.3h.01" />
        </svg>
    );
}

export function IconShield(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="M12 3 5 5.8v5.4c0 4.3 2.9 7.9 7 9.3 4.1-1.4 7-5 7-9.3V5.8L12 3Z" />
        </svg>
    );
}

export function IconChevronDown(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="m6 9.5 6 6 6-6" />
        </svg>
    );
}

export function IconX(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="M5 5l14 14M19 5 5 19" />
        </svg>
    );
}

export function IconFilter(p: SVGProps<SVGSVGElement>) {
    return (
        <svg {...iconProps} {...p}>
            <path d="M4 6h16M7 12h10M10 18h4" />
        </svg>
    );
}

export function LogoMark({ size = 26 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
            <path
                d="M4 20c3.5-9 8-13.5 12-13.5S24.5 11 28 20c-4 4.5-8.5 6.5-12 6.5S8 24.5 4 20Z"
                fill="var(--accent)"
            />
            <path
                d="M11 20.5c1.8-4.6 3.6-6.8 5-6.8s3.2 2.2 5 6.8c-1.8 2-3.4 2.9-5 2.9s-3.2-.9-5-2.9Z"
                fill="#fff"
                opacity="0.85"
            />
        </svg>
    );
}

export function Field({
    label,
    error,
    hint,
    children,
}: {
    label: string;
    error?: string;
    hint?: string;
    children: ReactNode;
}) {
    return (
        <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-ink">{label}</span>
            {children}
            {hint ? <span className="text-xs text-faint">{hint}</span> : null}
            {error ? <span className="text-xs font-medium text-danger">{error}</span> : null}
        </label>
    );
}

export const inputCls =
    'w-full rounded-lg border border-line2 bg-input px-3 py-2 text-sm text-ink shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-[border-color,box-shadow] placeholder:text-faint outline-none focus:border-accent focus:ring-2 focus:ring-accent/20';

export const btnPrimary =
    'inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white shadow-[0_1px_2px_rgba(16,24,40,0.12)] transition-all hover:bg-accent2 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-line2 disabled:text-muted disabled:shadow-none';

export const btnGhost =
    'inline-flex items-center justify-center gap-1.5 rounded-lg border border-line2 bg-panel px-3 py-2 text-sm font-medium text-ink shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-all hover:bg-rowhover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50';

export const iconBtn =
    'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line2 bg-panel text-muted shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-all hover:text-ink hover:bg-rowhover active:scale-[0.95]';

export function KbdHint({ className = '' }: { className?: string }) {
    const [mac, setMac] = useState(false);
    useEffect(() => {
        setMac(/Mac|iPhone|iPad/.test(navigator.userAgent));
    }, []);
    return (
        <kbd
            className={`pointer-events-none inline-flex items-center rounded border border-line2 bg-panel2 px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-faint ${className}`}
        >
            {mac ? '⌘K' : 'Ctrl K'}
        </kbd>
    );
}

export function useCtrlKSearchFocus() {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k') return;
            if (document.querySelector('[role="dialog"]')) return;
            const el = document.querySelector<HTMLInputElement>('[data-search-input]');
            if (!el) return;
            e.preventDefault();
            el.focus();
            el.select();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);
}

export function EmptyState({ title, body }: { title: string; body: string }) {
    return (
        <div className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-line2 bg-panel2 px-6 py-12 text-center">
            <p className="text-[15px] font-medium text-ink">{title}</p>
            <p className="max-w-[45ch] text-sm leading-relaxed text-muted">{body}</p>
        </div>
    );
}

export function SkeletonRows({ rows = 6 }: { rows?: number }) {
    return (
        <div className="flex flex-col gap-2" aria-label="Loading">
            {Array.from({ length: rows }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded-lg bg-line/60" />
            ))}
        </div>
    );
}

export function useTheme() {
    const apply = (dark: boolean) => {
        document.documentElement.classList.toggle('dark', dark);
        document.documentElement.dataset.theme = dark ? 'dark' : 'light';
        try {
            localStorage.setItem('ims-theme', dark ? 'dark' : 'light');
        } catch {
            /* storage unavailable */
        }
    };
    const isDark = () =>
        document.documentElement.classList.contains('dark') || document.documentElement.dataset.theme === 'dark';
    return { apply, isDark };
}
