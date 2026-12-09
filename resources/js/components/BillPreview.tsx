import { useEffect, useState } from 'react';
import { npr } from '@/components/ui';
import type { Sale, SaleItem, Setting } from '@/types';

export const BILL_FORMATS: { mm: number; label: string; hint: string }[] = [
    { mm: 80, label: '80mm thermal', hint: 'Counter thermal printer' },
    { mm: 148, label: 'A5 sheet', hint: 'Half-sheet, for files' },
    { mm: 210, label: 'A4 sheet', hint: 'Full-sheet invoice' },
];

export function billFormatLabel(mm: number): string {
    return BILL_FORMATS.find((f) => f.mm === mm)?.label ?? `${mm}mm`;
}

export function sampleBill(): { sale: Sale; items: SaleItem[] } {
    const items: SaleItem[] = [
        {
            id: 1,
            sale_id: 0,
            product_id: 1,
            name_snapshot: 'Wireless Headphones',
            unit_price_paisa: 450000,
            unit_cost_paisa: 320000,
            qty: 1,
            gross_paisa: 450000,
            discount_paisa: 45000,
            tax_paisa: 46593,
            net_paisa: 358407,
            tax_breakdown: [
                { schema_id: 1, name: 'VAT 13%', kind: 'percent', rate_or_amount: 1300, amount_paisa: 46593 },
            ],
        },
        {
            id: 2,
            sale_id: 0,
            product_id: 2,
            name_snapshot: 'LED Desk Lamp',
            unit_price_paisa: 226000,
            unit_cost_paisa: 140000,
            qty: 2,
            gross_paisa: 452000,
            discount_paisa: 0,
            tax_paisa: 52000,
            net_paisa: 400000,
            tax_breakdown: [
                { schema_id: 1, name: 'VAT 13%', kind: 'percent', rate_or_amount: 1300, amount_paisa: 52000 },
            ],
        },
    ];
    const sale: Sale = {
        id: 0,
        invoice_number: 'INV-2083-0001',
        fiscal_year: 2083,
        sold_at: new Date().toISOString(),
        customer_name: 'Walk-in customer',
        gross_total: 902000,
        discount_total: 45000,
        tax_total: 98593,
        net_total: 758407,
        cost_total: 600000,
        profit_total: 158407,
        status: 'completed',
    };
    return { sale, items };
}

export function BillPreview({
    setting,
    sale,
    items,
    widthMm,
}: {
    setting: Setting;
    sale: Sale;
    items: SaleItem[];
    widthMm: number;
}) {
    const thermal = widthMm <= 100;
    return (
        <div
            className="bg-white p-6 font-mono text-zinc-900"
            style={{ width: `${widthMm}mm`, maxWidth: '100%', fontSize: thermal ? '11px' : '13px' }}
        >
            <div className="text-center">
                <p className="text-base font-bold">{setting.store_name}</p>
                <p>{setting.address}</p>
                <p>
                    {setting.phone}
                    {setting.pan_vat ? ` · PAN/VAT ${setting.pan_vat}` : ''}
                </p>
            </div>
            <div className="mt-4 flex justify-between border-t border-dashed border-zinc-400 pt-3">
                <span>{sale.invoice_number}</span>
                <span>{new Date(sale.sold_at).toLocaleString()}</span>
            </div>
            {sale.customer_name ? <p>Customer: {sale.customer_name}</p> : null}
            <table className="mt-3 w-full border-t border-dashed border-zinc-400">
                <tbody>
                    {items.map((it) => (
                        <tr key={it.id} className="align-top">
                            <td className="py-1 pr-2">
                                {it.name_snapshot}
                                <span className="block text-zinc-600">
                                    {it.qty} × {npr(it.unit_price_paisa)}
                                </span>
                                {setting.show_tax_breakdown && it.tax_breakdown.length ? (
                                    <span className="block text-zinc-600">
                                        {it.tax_breakdown.map((t) => `${t.name} ${npr(t.amount_paisa)}`).join(' · ')}
                                    </span>
                                ) : null}
                            </td>
                            <td className="py-1 text-right">{npr(it.net_paisa)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <dl className="mt-3 space-y-1 border-t border-dashed border-zinc-400 pt-3">
                <div className="flex justify-between">
                    <dt>Subtotal</dt>
                    <dd>{npr(sale.gross_total)}</dd>
                </div>
                <div className="flex justify-between">
                    <dt>Discount</dt>
                    <dd>−{npr(sale.discount_total)}</dd>
                </div>
                {sale.tax_total > 0 ? (
                    <div className="flex justify-between border-t border-dashed border-zinc-400 pt-1">
                        <dt>Total incl. tax</dt>
                        <dd>{npr(sale.gross_total - sale.discount_total)}</dd>
                    </div>
                ) : null}
                {setting.show_tax_breakdown && sale.tax_total > 0 ? (
                    <div className="flex justify-between pl-4 text-xs">
                        <dt>of which tax</dt>
                        <dd>{npr(sale.tax_total)}</dd>
                    </div>
                ) : null}
                <div className="flex justify-between text-base font-bold">
                    <dt>{sale.tax_total > 0 ? 'Total (excl. tax)' : 'Total (NPR)'}</dt>
                    <dd>{npr(sale.net_total)}</dd>
                </div>
            </dl>
            <p className="mt-4 text-center">Thank you for shopping with us.</p>
            {sale.status === 'refunded' ? <p className="mt-2 text-center font-bold">REFUNDED</p> : null}
        </div>
    );
}

export function useBillPrinter(setting: Setting, sale: Sale, items: SaleItem[]) {
    const [jobMm, setJobMm] = useState<number | null>(null);

    useEffect(() => {
        if (jobMm === null) return;
        document.documentElement.classList.add('bill-printing');
        const clear = () => {
            document.documentElement.classList.remove('bill-printing');
            setJobMm(null);
        };
        window.addEventListener('afterprint', clear);
        const fallback = window.setTimeout(clear, 2000);
        return () => {
            window.removeEventListener('afterprint', clear);
            window.clearTimeout(fallback);
            document.documentElement.classList.remove('bill-printing');
        };
    }, [jobMm]);

    const printBill = (mm: number) => {
        setJobMm(mm);
        window.setTimeout(() => window.print(), 80);
    };

    const node =
        jobMm !== null ? (
            <div id="bill-print-root" aria-hidden="true">
                <BillPreview setting={setting} sale={sale} items={items} widthMm={jobMm} />
            </div>
        ) : null;

    return { printBill, node };
}
