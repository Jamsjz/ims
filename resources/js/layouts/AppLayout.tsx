import { Link, useForm, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
    IconBox,
    IconCart,
    IconChart,
    IconChevronLeft,
    IconChevronRight,
    IconGear,
    IconGrid,
    IconMoon,
    IconPercent,
    IconReceipt,
    IconSun,
    LogoMark,
    useCtrlKSearchFocus,
    useTheme,
} from '@/components/ui';
import ToastHost from '@/components/Toasts';
import type { Setting } from '@/types';

const mainLinks = [
    { href: '/', label: 'Dashboard', icon: IconGrid },
    { href: '/inventory', label: 'Inventory', icon: IconBox },
    { href: '/pos', label: 'POS', icon: IconCart },
    { href: '/sales', label: 'Sales', icon: IconReceipt },
];
const toolLinks = [
    { href: '/tax-schemas', label: 'Tax schemas', icon: IconPercent },
    { href: '/finance', label: 'Finance', icon: IconChart },
];

export default function AppLayout({
    title,
    action,
    children,
    settingsMode = false,
    settingsNav,
}: {
    title: string;
    action?: ReactNode;
    children: ReactNode;
    settingsMode?: boolean;
    settingsNav?: ReactNode;
}) {
    const page = usePage().props as unknown as {
        authUser?: { username: string } | null;
        setting?: Setting | null;
        lowStockCount?: number;
    };
    const logout = useForm({});
    const { apply, isDark } = useTheme();
    const [dark, setDark] = useState(false);
    const [collapsedState, setCollapsedState] = useState<boolean>(() => {
        try {
            return localStorage.getItem('ims-sidebar') === 'collapsed';
        } catch {
            return false;
        }
    });
    const path = typeof window !== 'undefined' ? window.location.pathname : '/';
    useCtrlKSearchFocus();

    useEffect(() => {
        setDark(isDark());
    }, [isDark]);

    const setCollapsed = setCollapsedState;
    // Entering Settings collapses the rail with an animation: mount expanded
    // (unless the stored preference is already collapsed), collapse next frame.
    const [settingsEntered, setSettingsEntered] = useState<boolean>(() => collapsedState);
    useEffect(() => {
        if (!settingsMode) {
            setSettingsEntered(collapsedState);
            return;
        }
        const raf = requestAnimationFrame(() => requestAnimationFrame(() => setSettingsEntered(true)));
        return () => cancelAnimationFrame(raf);
    }, [settingsMode, collapsedState]);
    const collapsed = settingsMode ? settingsEntered : collapsedState;

    const toggleSidebar = () => {
        setCollapsed((v) => {
            const next = !v;
            try {
                localStorage.setItem('ims-sidebar', next ? 'collapsed' : 'expanded');
            } catch {
                /* storage unavailable */
            }
            return next;
        });
    };

    const toggleTheme = () => {
        const next = !dark;
        setDark(next);
        apply(next);
    };

    const initials = (page.authUser?.username ?? 'OP').slice(0, 2).toUpperCase();
    const lowCount = page.lowStockCount ?? 0;

    // Instant tooltip rail: first hover waits briefly, then moving between
    // icons shows the next tooltip immediately (menubar behaviour).
    const [tip, setTip] = useState<{ label: string; x: number; y: number } | null>(null);
    const tipTimer = useRef<number | undefined>(undefined);
    const tipReady = useRef(false);

    const showTip = (label: string, el: HTMLElement) => {
        const rect = el.getBoundingClientRect();
        const pos = { label, x: rect.right + 10, y: rect.top + rect.height / 2 };
        if (tipReady.current) {
            setTip(pos);
            return;
        }
        window.clearTimeout(tipTimer.current);
        tipTimer.current = window.setTimeout(() => {
            tipReady.current = true;
            setTip(pos);
        }, 380);
    };

    // Leaving an item only hides its tooltip; readiness survives while the
    // pointer stays inside the rail, so the next icon shows instantly.
    // Leaving the rail itself (resetTips) clears readiness.
    const hideTip = (label: string) => {
        window.clearTimeout(tipTimer.current);
        setTip((cur) => (cur && cur.label !== label ? cur : null));
    };

    const resetTips = () => {
        window.clearTimeout(tipTimer.current);
        tipReady.current = false;
        setTip(null);
    };

    const tipHandlers = (label: string) => ({
        onMouseEnter: (e: React.MouseEvent<HTMLElement>) => showTip(label, e.currentTarget),
        onMouseLeave: () => hideTip(label),
        onFocus: (e: React.FocusEvent<HTMLElement>) => showTip(label, e.currentTarget),
        onBlur: () => hideTip(label),
    });

    const navItem = (href: string, label: string, Icon: typeof IconGrid) => (
        <Link
            key={href}
            data-page-link=""
            href={href}
            aria-current={path === href ? 'page' : undefined}
            aria-label={collapsed ? label : undefined}
            {...(collapsed ? tipHandlers(label) : {})}
            className={`relative flex items-center rounded-lg px-3 py-2 text-sm transition-colors ${
                collapsed ? 'justify-center' : 'gap-2.5'
            } ${path === href ? 'bg-accentsoft font-medium text-accent' : 'text-muted hover:bg-rowhover hover:text-ink'}`}
        >
            <Icon />
            {!collapsed ? label : null}
            {href === '/inventory' && lowCount > 0 ? (
                collapsed ? (
                    <span
                        className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-warn"
                        aria-label={`${lowCount} low stock`}
                    />
                ) : (
                    <span className="ml-auto rounded-full bg-warnbg px-1.5 py-0.5 font-mono text-[11px] font-medium text-warn">
                        {lowCount} low
                    </span>
                )
            ) : null}
        </Link>
    );

    return (
        <div className="bg-shell font-sans text-ink md:flex md:h-[100dvh] md:overflow-hidden">
            <aside
                onMouseLeave={resetTips}
                className={`no-print hidden h-full shrink-0 flex-col overflow-y-auto border-r border-line bg-sidebar py-5 transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] md:flex ${
                    collapsed ? 'w-[76px] px-2.5' : 'w-64 px-4'
                }`}
            >
                <div
                    className={`flex items-center rounded-xl border border-line bg-panel shadow-[0_1px_2px_rgba(16,24,40,0.04)] ${collapsed ? 'flex-col px-1.5 py-2.5' : 'gap-2.5 px-3 py-2.5'}`}
                >
                    <span className="flex min-w-0 items-center gap-2.5">
                        <LogoMark />
                        {!collapsed ? (
                            <span className="min-w-0" title={page.setting?.store_name}>
                                <span className="block truncate text-sm font-semibold tracking-tight">
                                    {page.setting?.store_name ?? 'IMS'}
                                </span>
                                <span className="block truncate text-xs text-faint">
                                    {page.setting?.phone || 'Single store'}
                                </span>
                            </span>
                        ) : null}
                    </span>
                    {!settingsMode ? (
                        <button
                            type="button"
                            onClick={toggleSidebar}
                            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                            aria-expanded={!collapsed}
                            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                            className={`flex h-7 w-7 items-center justify-center rounded-md text-faint transition-colors hover:bg-rowhover hover:text-ink active:scale-95 ${collapsed ? '' : 'ml-auto'}`}
                        >
                            {collapsed ? (
                                <IconChevronRight width={15} height={15} />
                            ) : (
                                <IconChevronLeft width={15} height={15} />
                            )}
                        </button>
                    ) : null}
                </div>

                {!collapsed ? (
                    <p className="mt-6 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">
                        Main menu
                    </p>
                ) : (
                    <div className="mx-2 mt-6 border-t border-line" />
                )}
                <nav className="mt-2 flex flex-col gap-0.5" aria-label="Main">
                    {mainLinks.map((l) => navItem(l.href, l.label, l.icon))}
                </nav>

                {!collapsed ? (
                    <p className="mt-6 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">Tools</p>
                ) : (
                    <div className="mx-2 mt-6 border-t border-line" />
                )}
                <nav className="mt-2 flex flex-col gap-0.5" aria-label="Tools">
                    {toolLinks.map((l) => navItem(l.href, l.label, l.icon))}
                </nav>

                {!collapsed ? (
                    <p className="mt-6 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">
                        Support
                    </p>
                ) : (
                    <div className="mx-2 mt-6 border-t border-line" />
                )}
                <nav className="mt-2 flex flex-col gap-0.5" aria-label="Support">
                    {navItem('/settings', 'Settings', IconGear)}
                </nav>

                <div className="mt-auto pt-6">
                    {!collapsed ? (
                        <div className="rounded-xl border border-line bg-panel p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                            <p className="text-sm font-medium">
                                {lowCount > 0
                                    ? `${lowCount} item${lowCount === 1 ? '' : 's'} running low`
                                    : 'Stock looks healthy'}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-muted">
                                {lowCount > 0
                                    ? 'Restock before they sell out at the counter.'
                                    : 'Nothing is at or under the low-stock threshold.'}
                            </p>
                            <Link
                                href="/inventory?stock=low"
                                className="mt-2 inline-block text-sm font-medium text-accent hover:underline"
                            >
                                Review stock →
                            </Link>
                        </div>
                    ) : null}
                    <div
                        className={`mt-3 flex items-center rounded-xl px-2 py-2 ${collapsed ? 'justify-center' : 'gap-3'}`}
                        {...(collapsed && page.authUser?.username ? tipHandlers(page.authUser.username) : {})}
                    >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-white">
                            {initials}
                        </span>
                        {!collapsed ? (
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium">{page.authUser?.username}</span>
                                <span className="block text-xs text-faint">Store owner</span>
                            </span>
                        ) : null}
                    </div>
                    <button
                        type="button"
                        title="Sign out"
                        className={`mt-3 w-full rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-rowhover hover:text-ink active:scale-[0.99] ${collapsed ? 'text-center text-xs' : 'text-left'}`}
                        onClick={() => logout.post('/logout')}
                    >
                        {collapsed ? 'Exit' : 'Sign out'}
                    </button>
                </div>
            </aside>

            {settingsMode && settingsNav ? (
                <div className="slide-in-left sticky top-0 hidden h-full w-64 shrink-0 flex-col overflow-y-auto border-r border-line bg-sidebar md:flex">
                    {settingsNav}
                </div>
            ) : null}

            <div className="min-w-0 flex-1 md:h-full md:overflow-y-auto">
                <div className="mx-auto max-w-[1440px] px-4 pb-6 pt-5 sm:px-6 lg:px-8">
                    <nav className="no-print mb-5 flex gap-1.5 overflow-x-auto pb-1 md:hidden" aria-label="Main">
                        {[...mainLinks, ...toolLinks].map((l) => (
                            <Link
                                key={l.href}
                                data-page-link=""
                                href={l.href}
                                className={`shrink-0 rounded-lg border px-3 py-1.5 text-sm ${
                                    path === l.href
                                        ? 'border-accent bg-accentsoft font-medium text-accent'
                                        : 'border-line2 bg-panel text-muted'
                                }`}
                            >
                                {l.label}
                            </Link>
                        ))}
                        <Link
                            data-page-link=""
                            href="/settings"
                            className="shrink-0 rounded-lg border border-line2 bg-panel px-3 py-1.5 text-sm text-muted"
                        >
                            Settings
                        </Link>
                    </nav>

                    <header className="sticky top-0 z-20 -mt-5 flex flex-wrap items-center gap-3 bg-shell/95 py-4 backdrop-blur-sm">
                        <h1 className="text-[22px] font-semibold tracking-tight">{title}</h1>
                        <div className="no-print ml-auto flex items-center gap-2">
                            <button
                                type="button"
                                onClick={toggleTheme}
                                aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
                                title={dark ? 'Light mode' : 'Dark mode'}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line2 bg-panel text-muted shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-all hover:text-ink active:scale-95"
                            >
                                {dark ? <IconSun /> : <IconMoon />}
                            </button>
                            {action}
                        </div>
                    </header>

                    <main className="page-enter mt-2">{children}</main>
                </div>
            </div>
            <ToastHost />
            {collapsed && tip ? (
                <div
                    role="tooltip"
                    className="pointer-events-none fixed z-50 -translate-y-1/2 whitespace-nowrap rounded-md border border-line2 bg-panel px-2.5 py-1 text-xs font-medium text-ink shadow-[0_8px_20px_-8px_rgba(16,24,40,0.4)]"
                    style={{ left: tip.x, top: tip.y }}
                >
                    {tip.label}
                </div>
            ) : null}
        </div>
    );
}
