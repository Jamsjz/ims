import { Link, useForm } from '@inertiajs/react';
import { useState } from 'react';
import AppLayout from '@/layouts/AppLayout';
import { BILL_FORMATS, BillPreview, billFormatLabel, useBillPrinter } from '@/components/BillPreview';
import { IconPrinter, btnGhost, btnPrimary } from '@/components/ui';
import type { Sale, SaleItem, Setting } from '@/types';

export default function Show({ sale, items, setting }: { sale: Sale; items: SaleItem[]; setting: Setting }) {
    const form = useForm({});
    const [formatMm, setFormatMm] = useState(setting.receipt_size);
    const { printBill, node: printerNode } = useBillPrinter(setting, sale, items);

    return (
        <AppLayout title={sale.invoice_number}>
            <div className="no-print mb-4 flex flex-wrap items-center gap-2">
                <Link href="/sales" className={btnGhost}>
                    ← All sales
                </Link>
                <div
                    className="inline-flex h-9 items-stretch rounded-lg border border-line2 bg-panel p-0.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
                    role="tablist"
                    aria-label="Bill format"
                >
                    {BILL_FORMATS.map((f) => (
                        <button
                            key={f.mm}
                            type="button"
                            role="tab"
                            aria-selected={formatMm === f.mm}
                            onClick={() => setFormatMm(f.mm)}
                            className={`flex items-center rounded-md px-3 text-sm transition-colors ${
                                formatMm === f.mm
                                    ? 'bg-accentsoft font-medium text-accent'
                                    : 'text-muted hover:text-ink'
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
                <button type="button" className={btnPrimary} onClick={() => printBill(formatMm)}>
                    <IconPrinter width={15} height={15} /> Print bill
                </button>
                <Link href="/pos" className={btnGhost}>
                    New sale
                </Link>
                {sale.status === 'completed' ? (
                    <button
                        type="button"
                        disabled={form.processing}
                        className="text-sm font-medium text-danger hover:underline"
                        onClick={() => {
                            if (confirm('Refund this sale? Stock will be restored.'))
                                form.post(`/sales/${sale.id}/refund`);
                        }}
                    >
                        Refund sale
                    </button>
                ) : (
                    <span className="self-center text-sm font-medium text-danger">Refunded — stock restored</span>
                )}
            </div>
            <p className="no-print mb-3 text-xs text-faint">
                Previewing in {billFormatLabel(formatMm)}
                {formatMm !== setting.receipt_size
                    ? ` — store default is ${billFormatLabel(setting.receipt_size)}.`
                    : '.'}{' '}
                Printing uses the format selected here.
            </p>

            <div className="overflow-x-auto pb-10">
                <div className="mx-auto w-fit max-w-full shadow-[0_1px_3px_rgba(16,24,40,0.08)]">
                    <BillPreview setting={setting} sale={sale} items={items} widthMm={formatMm} />
                </div>
            </div>
            {printerNode}
        </AppLayout>
    );
}
