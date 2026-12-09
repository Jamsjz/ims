export interface Setting {
    id?: number;
    store_name: string;
    address: string;
    phone: string;
    pan_vat: string;
    invoice_prefix: string;
    receipt_size: number;
    show_tax_breakdown: boolean;
    flat_tax_discountable: boolean;
    kiosk_pin_hash?: string | null;
    has_kiosk_pin?: boolean;
    kiosk_timeout_minutes: number;
    low_stock_default: number;
    date_format: string;
}

export interface Category {
    id: number;
    name: string;
}
export interface Product {
    id: number;
    name: string;
    description: string | null;
    category_id: number | null;
    image_path: string | null;
    cost_paisa: number;
    selling_paisa: number;
    stock: number;
    low_stock_at: number;
    archived_at: string | null;
}
export interface TaxSchema {
    id: number;
    name: string;
    kind: string;
    value: number;
    active: boolean;
    scope: string;
    filter: Record<string, unknown>;
    sort: number;
}
export interface TaxShare {
    schema_id: number;
    name: string;
    kind: string;
    rate_or_amount: number;
    amount_paisa: number;
}
export interface ResolvedTax {
    schema_id: number;
    name: string;
    kind: string;
    value: number;
}
export interface Sale {
    id: number;
    invoice_number: string;
    fiscal_year: number;
    sold_at: string;
    customer_name: string | null;
    gross_total: number;
    discount_total: number;
    tax_total: number;
    net_total: number;
    cost_total: number;
    profit_total: number;
    status: string;
}
export interface SaleItem {
    id: number;
    sale_id: number;
    product_id: number;
    name_snapshot: string;
    unit_price_paisa: number;
    unit_cost_paisa: number;
    qty: number;
    gross_paisa: number;
    discount_paisa: number;
    tax_paisa: number;
    net_paisa: number;
    tax_breakdown: TaxShare[];
}
export interface StockMovement {
    id: number;
    product_id: number;
    delta: number;
    reason: string;
    note: string;
    sale_id: number | null;
    balance_after: number;
    created_at: string;
}
export interface Paginator<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}
