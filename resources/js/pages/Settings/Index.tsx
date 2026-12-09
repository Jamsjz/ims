import { Link, useForm, usePage } from '@inertiajs/react';
import { useMemo, useState, type ReactNode } from 'react';
import AppLayout from '@/layouts/AppLayout';
import {
    Field,
    IconBox,
    IconChevronLeft,
    IconGear,
    IconLock,
    IconPercent,
    IconPrinter,
    IconReceipt,
    IconSliders,
    btnGhost,
    inputCls,
} from '@/components/ui';
import { BILL_FORMATS, BillPreview, sampleBill, useBillPrinter } from '@/components/BillPreview';
import type { Setting } from '@/types';

type SectionId = 'general' | 'invoices' | 'tax' | 'kiosk' | 'display';

const groups: { label: string; items: { id: SectionId; label: string; Icon: typeof IconGear; subtitle: string }[] }[] =
    [
        {
            label: 'Your store',
            items: [
                {
                    id: 'general',
                    label: 'General',
                    Icon: IconSliders,
                    subtitle: 'Store name, address, phone and PAN/VAT.',
                },
            ],
        },
        {
            label: 'Operations',
            items: [
                {
                    id: 'invoices',
                    label: 'Invoices & Receipts',
                    Icon: IconReceipt,
                    subtitle: 'Invoice numbers and printed bill format.',
                },
                {
                    id: 'tax',
                    label: 'Tax & Pricing',
                    Icon: IconPercent,
                    subtitle: 'How discounts interact with flat-amount tax.',
                },
            ],
        },
        {
            label: 'System',
            items: [
                { id: 'kiosk', label: 'Kiosk & Security', Icon: IconLock, subtitle: 'POS kiosk PIN and idle lock.' },
                {
                    id: 'display',
                    label: 'Inventory & Display',
                    Icon: IconBox,
                    subtitle: 'Low-stock threshold and date format.',
                },
            ],
        },
    ];
const allItems = groups.flatMap((g) => g.items);

function Card({
    icon: Icon,
    title,
    subtitle,
    children,
}: {
    icon: typeof IconGear;
    title: string;
    subtitle: string;
    children: ReactNode;
}) {
    return (
        <section className="rounded-2xl border border-line bg-panel shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <header className="flex items-center gap-3 border-b border-line px-5 py-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-accentsoft text-accent">
                    <Icon width={18} height={18} />
                </span>
                <span className="min-w-0">
                    <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
                    <p className="text-[13px] text-faint">{subtitle}</p>
                </span>
            </header>
            <div className="p-5">{children}</div>
        </section>
    );
}

export default function Index({ setting }: { setting: Setting }) {
    const form = useForm({
        store_name: setting.store_name,
        address: setting.address,
        phone: setting.phone,
        pan_vat: setting.pan_vat,
        invoice_prefix: setting.invoice_prefix,
        receipt_size: setting.receipt_size,
        show_tax_breakdown: setting.show_tax_breakdown,
        flat_tax_discountable: setting.flat_tax_discountable,
        kiosk_pin: '',
        kiosk_timeout_minutes: setting.kiosk_timeout_minutes,
        low_stock_default: setting.low_stock_default,
        date_format: setting.date_format,
    });
    const errors = form.errors as Record<string, string>;
    const [savedSnapshot, setSavedSnapshot] = useState(() => ({ ...form.data }));
    const changedCount = Object.keys(savedSnapshot).filter(
        (k) => form.data[k as keyof typeof form.data] !== savedSnapshot[k as keyof typeof savedSnapshot],
    ).length;
    const [section, setSection] = useState<SectionId>('general');
    const previewSetting: Setting = {
        ...setting,
        store_name: form.data.store_name,
        address: form.data.address,
        phone: form.data.phone,
        pan_vat: form.data.pan_vat,
        show_tax_breakdown: form.data.show_tax_breakdown,
        receipt_size: form.data.receipt_size,
    };
    const sample = useMemo(() => sampleBill(), []);
    const { printBill, node: printerNode } = useBillPrinter(previewSetting, sample.sale, sample.items);
    const page = usePage().props as unknown as { authUser?: { username: string } | null };
    const active = allItems.find((i) => i.id === section) ?? allItems[0];

    const navButton = (id: SectionId, label: string, Icon: typeof IconGear) => (
        <button
            key={id}
            type="button"
            onClick={() => setSection(id)}
            aria-current={section === id ? 'page' : undefined}
            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-all active:scale-[0.99] ${
                section === id
                    ? 'border border-line bg-panel font-medium text-accent shadow-[0_1px_2px_rgba(16,24,40,0.06)]'
                    : 'text-muted hover:bg-rowhover hover:text-ink'
            }`}
        >
            <Icon width={16} height={16} />
            {label}
        </button>
    );

    const settingsNav = (
        <div className="flex h-full flex-col">
            <div className="px-4 pt-4">
                <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-medium hover:text-accent">
                    <IconChevronLeft width={15} height={15} /> Settings
                </Link>
            </div>
            <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Settings sections">
                {groups.map((g) => (
                    <div key={g.label}>
                        <p className="px-2.5 pb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">
                            {g.label}
                        </p>
                        <div className="space-y-0.5">{g.items.map((i) => navButton(i.id, i.label, i.Icon))}</div>
                    </div>
                ))}
            </nav>
            <div className="flex items-center gap-2.5 border-t border-line px-4 py-3.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-semibold text-white">
                    {(page.authUser?.username ?? 'OP').slice(0, 2).toUpperCase()}
                </span>
                <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{page.authUser?.username}</span>
                    <span className="block text-xs text-faint">Store owner</span>
                </span>
            </div>
        </div>
    );

    return (
        <AppLayout
            title={active.label}
            settingsMode
            settingsNav={settingsNav}
            action={
                <button
                    type="submit"
                    form="settings-form"
                    disabled={form.processing || changedCount === 0}
                    className="relative inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-medium text-white shadow-[0_1px_2px_rgba(16,24,40,0.12)] transition-all hover:bg-accent2 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-line2 disabled:text-muted disabled:shadow-none"
                    aria-label={
                        changedCount > 0
                            ? `Save settings (${changedCount} unsaved change${changedCount === 1 ? '' : 's'})`
                            : 'Save settings'
                    }
                >
                    Save settings
                    {changedCount > 0 ? (
                        <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-warnbg px-1 font-mono text-[11px] font-semibold leading-none text-warn ring-2 ring-shell">
                            {changedCount}
                        </span>
                    ) : null}
                </button>
            }
        >
            <p className="-mt-3 mb-4 text-sm text-faint">{active.subtitle}</p>

            <div
                className="mb-4 flex gap-1.5 overflow-x-auto pb-1 md:hidden"
                role="tablist"
                aria-label="Settings sections"
            >
                {allItems.map((i) => (
                    <button
                        key={i.id}
                        type="button"
                        role="tab"
                        aria-selected={section === i.id}
                        onClick={() => setSection(i.id)}
                        className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm ${
                            section === i.id
                                ? 'border-accent bg-accentsoft font-medium text-accent'
                                : 'border-line2 bg-panel text-muted'
                        }`}
                    >
                        <i.Icon width={14} height={14} /> {i.label}
                    </button>
                ))}
            </div>

            <form
                key={section}
                id="settings-form"
                className="pop-in max-w-3xl"
                onSubmit={(e) => {
                    e.preventDefault();
                    form.post('/settings', { onSuccess: () => setSavedSnapshot({ ...form.data }) });
                }}
            >
                {section === 'general' ? (
                    <Card icon={IconSliders} title="Store identity" subtitle="Shown on bills and receipts.">
                        <div className="grid gap-4 md:grid-cols-2">
                            <Field label="Store name" error={errors.store_name}>
                                <input
                                    className={inputCls}
                                    value={form.data.store_name}
                                    onChange={(e) => form.setData('store_name', e.target.value)}
                                />
                            </Field>
                            <Field label="PAN / VAT number" error={errors.pan_vat}>
                                <input
                                    className={inputCls}
                                    value={form.data.pan_vat}
                                    onChange={(e) => form.setData('pan_vat', e.target.value)}
                                />
                            </Field>
                            <Field label="Address" error={errors.address}>
                                <input
                                    className={inputCls}
                                    value={form.data.address}
                                    onChange={(e) => form.setData('address', e.target.value)}
                                />
                            </Field>
                            <Field label="Phone" error={errors.phone}>
                                <input
                                    className={inputCls}
                                    value={form.data.phone}
                                    onChange={(e) => form.setData('phone', e.target.value)}
                                />
                            </Field>
                        </div>
                    </Card>
                ) : null}

                {section === 'invoices' ? (
                    <Card icon={IconReceipt} title="Invoice & receipt" subtitle="Numbering and printed bill format.">
                        <div className="grid gap-4 md:grid-cols-2">
                            <Field
                                label="Invoice prefix"
                                error={errors.invoice_prefix}
                                hint="Number looks like INV-2083-0001."
                            >
                                <input
                                    className={inputCls}
                                    value={form.data.invoice_prefix}
                                    onChange={(e) => form.setData('invoice_prefix', e.target.value)}
                                />
                            </Field>
                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={form.data.show_tax_breakdown}
                                    onChange={(e) => form.setData('show_tax_breakdown', e.target.checked)}
                                />
                                Show tax breakdown on bills
                            </label>
                        </div>
                        <div className="mt-5">
                            <p className="text-[13px] font-medium text-ink">Bill formats</p>
                            <p className="mt-0.5 text-xs text-faint">
                                Live preview with your store details above. Pick the default format, or test-print any
                                of them.
                            </p>
                            <div className="mt-3 grid gap-3 sm:grid-cols-3">
                                {BILL_FORMATS.map((f) => {
                                    const isDefault = form.data.receipt_size === f.mm;
                                    return (
                                        <div
                                            key={f.mm}
                                            className={`rounded-xl border p-3 transition-colors ${
                                                isDefault ? 'border-accent bg-accentsoft/40' : 'border-line bg-panel'
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-sm font-medium">{f.label}</span>
                                                {isDefault ? (
                                                    <span className="rounded-full border border-accent/30 bg-accentsoft px-2 py-0.5 text-[11px] font-medium text-accent">
                                                        Default
                                                    </span>
                                                ) : null}
                                            </div>
                                            <p className="text-xs text-faint">{f.hint}</p>
                                            <div className="mt-2 h-44 overflow-hidden rounded-lg border border-line bg-white">
                                                <div
                                                    className="pointer-events-none origin-top-left select-none"
                                                    style={{ zoom: f.mm <= 100 ? 0.82 : f.mm <= 160 ? 0.5 : 0.37 }}
                                                >
                                                    <BillPreview
                                                        setting={previewSetting}
                                                        sale={sample.sale}
                                                        items={sample.items}
                                                        widthMm={f.mm}
                                                    />
                                                </div>
                                            </div>
                                            <div className="mt-2.5 flex gap-2">
                                                <button
                                                    type="button"
                                                    disabled={isDefault}
                                                    onClick={() => form.setData('receipt_size', f.mm)}
                                                    className={`${btnGhost} h-8 flex-1 px-2 text-xs`}
                                                >
                                                    {isDefault ? 'Default format' : 'Use as default'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => printBill(f.mm)}
                                                    className={`${btnGhost} h-8 px-2.5 text-xs`}
                                                    aria-label={`Test print ${f.label}`}
                                                >
                                                    <IconPrinter width={13} height={13} /> Print
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                            {errors.receipt_size ? (
                                <p className="mt-2 text-xs font-medium text-danger">{errors.receipt_size}</p>
                            ) : null}
                        </div>
                    </Card>
                ) : null}

                {section === 'tax' ? (
                    <Card icon={IconPercent} title="Tax & pricing defaults" subtitle="How discounts interact with tax.">
                        <label className="flex items-start gap-2 text-sm">
                            <input
                                type="checkbox"
                                className="mt-1"
                                checked={form.data.flat_tax_discountable}
                                onChange={(e) => form.setData('flat_tax_discountable', e.target.checked)}
                            />
                            <span>
                                Discounts also reduce flat-amount tax
                                <span className="block text-xs leading-relaxed text-faint">
                                    Off: a Rs 50/unit levy stays Rs 50 even after a discount. On: it shrinks in
                                    proportion to the discounted price. Percent tax always shrinks proportionally.
                                </span>
                            </span>
                        </label>
                    </Card>
                ) : null}

                {section === 'kiosk' ? (
                    <Card icon={IconLock} title="Kiosk & security" subtitle="POS kiosk PIN and idle lock.">
                        <div className="grid gap-4 md:grid-cols-2">
                            <Field label="New kiosk PIN (leave blank to keep)" error={errors.kiosk_pin}>
                                <input
                                    className={inputCls}
                                    inputMode="numeric"
                                    value={form.data.kiosk_pin}
                                    onChange={(e) => form.setData('kiosk_pin', e.target.value)}
                                    placeholder={setting.kiosk_pin_hash ? 'PIN is set' : 'Not set'}
                                />
                            </Field>
                            <Field label="Idle lock after (minutes, 0 = never)" error={errors.kiosk_timeout_minutes}>
                                <input
                                    type="number"
                                    min={0}
                                    className={`${inputCls} font-mono`}
                                    value={form.data.kiosk_timeout_minutes}
                                    onChange={(e) => form.setData('kiosk_timeout_minutes', Number(e.target.value))}
                                />
                            </Field>
                        </div>
                    </Card>
                ) : null}

                {section === 'display' ? (
                    <Card icon={IconBox} title="Inventory & display" subtitle="Low-stock alerts and date format.">
                        <div className="grid gap-4 md:grid-cols-2">
                            <Field label="Default low-stock threshold" error={errors.low_stock_default}>
                                <input
                                    type="number"
                                    min={0}
                                    className={`${inputCls} font-mono`}
                                    value={form.data.low_stock_default}
                                    onChange={(e) => form.setData('low_stock_default', Number(e.target.value))}
                                />
                            </Field>
                            <Field label="Date format" error={errors.date_format}>
                                <select
                                    className={inputCls}
                                    value={form.data.date_format}
                                    onChange={(e) => form.setData('date_format', e.target.value)}
                                >
                                    <option value="ad">AD (2026-12-09)</option>
                                    <option value="bs">BS fiscal year used for invoices</option>
                                </select>
                            </Field>
                        </div>
                    </Card>
                ) : null}
            </form>
            {printerNode}
        </AppLayout>
    );
}
