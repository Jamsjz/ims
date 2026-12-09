import { Link, useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import AppLayout from '@/layouts/AppLayout';
import {
    IconBanknote,
    IconChevronRight,
    IconPercent,
    IconSearch,
    IconX,
    KbdHint,
    btnGhost,
    btnPrimary,
    inputCls,
    npr,
    EmptyState,
} from '@/components/ui';
import type { TaxSchema } from '@/types';

interface CountRow {
    id: number;
    count: number;
}

function scopeLabel(scope: string): string {
    if (scope === 'all') return 'All products';
    if (scope === 'selected') return 'Selected products';
    return 'Filtered products';
}

const kindTabs: { key: string; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'percent', label: 'Percent' },
    { key: 'flat', label: 'Flat amount' },
];

export default function Index({ schemas, counts }: { schemas: TaxSchema[]; counts: CountRow[] }) {
    const [tab, setTab] = useState('all');
    const [search, setSearch] = useState('');
    const [chooserOpen, setChooserOpen] = useState(false);
    const deleteForm = useForm({});

    useEffect(() => {
        if (!chooserOpen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setChooserOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [chooserOpen]);

    const countFor = (id: number) => counts.find((c) => c.id === id)?.count ?? 0;
    const tabCount = (key: string) => (key === 'all' ? schemas.length : schemas.filter((s) => s.kind === key).length);

    const filtered = schemas.filter((s) => {
        if (tab !== 'all' && s.kind !== tab) return false;
        if (search && !s.name.toLowerCase().includes(search.trim().toLowerCase())) return false;
        return true;
    });

    const kindChoices = [
        {
            href: '/tax-schemas/new?kind=percent',
            Icon: IconPercent,
            title: 'Percent tax',
            desc: 'A percentage backed out of the price — e.g. VAT 13%.',
        },
        {
            href: '/tax-schemas/new?kind=flat',
            Icon: IconBanknote,
            title: 'Flat amount per unit',
            desc: 'A fixed amount per unit — e.g. a packaging levy.',
        },
    ];

    return (
        <AppLayout
            title="Tax schemas"
            action={
                <button type="button" className={btnPrimary} onClick={() => setChooserOpen(true)}>
                    + New tax schema
                </button>
            }
        >
            <p className="max-w-[65ch] text-sm text-muted">
                Prices already include tax. A percent schema backs its share out of the discounted price; a flat schema
                adds a fixed amount per unit. Multiple schemas stack on one product.
            </p>

            <div
                className="mt-5 inline-flex h-9 items-stretch rounded-lg border border-line2 bg-panel p-0.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
                role="tablist"
                aria-label="Tax kind"
            >
                {kindTabs.map((t) => (
                    <button
                        key={t.key}
                        type="button"
                        role="tab"
                        aria-selected={tab === t.key}
                        onClick={() => setTab(t.key)}
                        className={`flex items-center gap-1.5 rounded-md px-3 text-sm transition-colors ${
                            tab === t.key ? 'bg-accentsoft font-medium text-accent' : 'text-muted hover:text-ink'
                        }`}
                    >
                        {t.label}
                        <span className="font-mono text-[11px] leading-none text-faint">{tabCount(t.key)}</span>
                    </button>
                ))}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
                <div className="relative min-w-[170px] flex-1 basis-52 sm:max-w-[300px]">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint">
                        <IconSearch width={14} height={14} />
                    </span>
                    <input
                        data-search-input=""
                        className={`${inputCls} h-9 pl-9 pr-14`}
                        placeholder="Search tax schemas…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        aria-label="Search tax schemas"
                    />
                    {search ? null : <KbdHint className="absolute right-2 top-1/2 -translate-y-1/2" />}
                </div>
                <span className="ml-auto text-xs text-faint">
                    {filtered.length} schema{filtered.length === 1 ? '' : 's'}
                </span>
            </div>

            {schemas.length === 0 ? (
                <div className="mt-4">
                    <EmptyState
                        title="No tax schemas"
                        body="Create one — for example VAT at 13% applied to all products — then refine who it applies to."
                    />
                    <button
                        type="button"
                        className={`${btnGhost} mx-auto mt-3 flex`}
                        onClick={() => setChooserOpen(true)}
                    >
                        + Create tax schema
                    </button>
                </div>
            ) : (
                <div className="mt-3 overflow-x-auto rounded-2xl border border-line bg-panel shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                    <table className="w-full min-w-[640px] text-left text-sm">
                        <thead>
                            <tr className="border-b border-line text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">
                                <th className="px-4 py-3">Schema</th>
                                <th className="px-2 py-3">Kind</th>
                                <th className="px-2 py-3">Applies to</th>
                                <th className="px-2 py-3 text-right">Rate</th>
                                <th className="px-2 py-3 text-right">Products</th>
                                <th className="px-2 py-3">Status</th>
                                <th className="w-24 px-2 py-3" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-faint">
                                        No schemas match.
                                    </td>
                                </tr>
                            ) : (
                                filtered.map((s) => (
                                    <tr key={s.id} className="transition-colors hover:bg-rowhover">
                                        <td className="px-4 py-3">
                                            <Link
                                                href={`/tax-schemas/${s.id}`}
                                                className="font-medium text-ink transition-colors hover:text-accent"
                                            >
                                                {s.name}
                                            </Link>
                                        </td>
                                        <td className="px-2 py-3 text-muted">
                                            {s.kind === 'percent' ? 'Percent' : 'Flat'}
                                        </td>
                                        <td className="px-2 py-3 text-muted">{scopeLabel(s.scope)}</td>
                                        <td className="px-2 py-3 text-right font-mono">
                                            {s.kind === 'percent' ? `${s.value / 100}%` : npr(s.value)}
                                        </td>
                                        <td className="px-2 py-3 text-right font-mono">{countFor(s.id)}</td>
                                        <td className="px-2 py-3">
                                            {s.active ? (
                                                <span className="inline-flex rounded-full border border-accent/30 bg-accentsoft px-2 py-0.5 text-xs font-medium text-accent">
                                                    Active
                                                </span>
                                            ) : (
                                                <span className="inline-flex rounded-full border border-line bg-panel2 px-2 py-0.5 text-xs font-medium text-faint">
                                                    Inactive
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-2 py-3">
                                            <span className="flex items-center justify-end gap-2">
                                                <Link href={`/tax-schemas/${s.id}`} className={btnGhost}>
                                                    Edit
                                                </Link>
                                                <button
                                                    type="button"
                                                    className="text-sm text-danger hover:underline"
                                                    onClick={() => {
                                                        if (confirm(`Delete ${s.name}?`))
                                                            deleteForm.post(`/tax-schemas/${s.id}/delete`, {
                                                                preserveScroll: true,
                                                            });
                                                    }}
                                                >
                                                    Delete
                                                </button>
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {chooserOpen ? (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Create a tax schema"
                >
                    <button
                        type="button"
                        aria-label="Close"
                        className="absolute inset-0 cursor-default bg-black/45"
                        onClick={() => setChooserOpen(false)}
                    />
                    <div className="pop-in relative w-full max-w-md rounded-2xl border border-line2 bg-panel p-6 shadow-[0_24px_60px_-16px_rgba(16,24,40,0.45)]">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h2 className="text-lg font-semibold tracking-tight">Create a tax schema</h2>
                                <p className="mt-1 text-sm text-muted">Choose what kind of tax to make.</p>
                            </div>
                            <button
                                type="button"
                                aria-label="Close"
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-all hover:bg-rowhover hover:text-ink active:scale-95"
                                onClick={() => setChooserOpen(false)}
                            >
                                <IconX width={16} height={16} />
                            </button>
                        </div>
                        <div className="mt-4 divide-y divide-line">
                            {kindChoices.map((c) => (
                                <Link key={c.href} href={c.href} className="group flex items-center gap-3 py-3.5">
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-panel2 text-muted transition-colors group-hover:border-accent group-hover:text-accent">
                                        <c.Icon width={18} height={18} />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block text-sm font-medium">{c.title}</span>
                                        <span className="block text-[13px] text-faint">{c.desc}</span>
                                    </span>
                                    <span className="text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-accent">
                                        <IconChevronRight width={16} height={16} />
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            ) : null}
            <p className="mt-3 text-xs text-faint">
                Per-product include/exclude lives on each product page.{' '}
                <Link href="/inventory" className="underline">
                    Open inventory
                </Link>
            </p>
        </AppLayout>
    );
}
