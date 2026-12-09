use std::collections::BTreeMap;

use laravel::db::{self, col, values};
use laravel::model::create;
use laravel::validation::InvalidInput;

use crate::actions::tax::resolve_for_product;
use crate::models::{Product, Sale, SaleItem, StockMovement};
use crate::support::pricing::{LineInput, fiscal_year_for, price_sale};

#[derive(Clone, Debug)]
pub struct SaleLineRequest {
    pub product_id: u64,
    pub qty: i64,
    pub price_override_paisa: Option<i64>,
    pub discount_kind: String,
    pub discount_value: i64,
}

pub async fn complete_sale(
    requests: Vec<SaleLineRequest>,
    bill_discount_kind: &str,
    bill_discount_value: i64,
    customer_name: Option<String>,
    flat_tax_discountable: bool,
    invoice_prefix: &str,
) -> laravel::Result<Sale> {
    let now = laravel::now();
    let date = now.date();
    let fiscal_year = fiscal_year_for(date.year() as i64, date.month() as u32, date.day() as u32);
    let prefix = if invoice_prefix.trim().is_empty() {
        "INV".to_string()
    } else {
        invoice_prefix.trim().to_string()
    };

    let sale = db::transaction(async |_| {
        let mut qty_by_product: BTreeMap<u64, i64> = BTreeMap::new();
        for req in &requests {
            *qty_by_product.entry(req.product_id).or_default() += req.qty;
        }

        let mut products: BTreeMap<u64, Product> = BTreeMap::new();
        let mut shortages: Vec<String> = Vec::new();
        for (product_id, qty) in &qty_by_product {
            let locked_stock: Option<i64> = db::table("products")
                .filter(col("id").eq(*product_id))
                .filter(col("archived_at").is_null())
                .lock_for_update()
                .value("stock")
                .await?;
            let Some(stock) = locked_stock else {
                laravel::abort!(404, "A product in this sale no longer exists.");
            };
            let product = Product::find_or_fail(*product_id).await?;
            if *qty > stock {
                shortages.push(format!("{}: only {} left ({} requested)", product.name, stock, qty));
            }
            products.insert(*product_id, product);
        }
        if !shortages.is_empty() {
            let mut errors = InvalidInput::new();
            errors.add("lines", shortages.join("; "));
            return Err(errors.into());
        }

        let mut inputs = Vec::new();
        for req in &requests {
            let product = &products[&req.product_id];
            let taxes = resolve_for_product(product).await?;
            inputs.push(LineInput {
                product_id: product.id as i64,
                name: product.name.clone(),
                unit_price_paisa: req.price_override_paisa.unwrap_or(product.selling_paisa),
                unit_cost_paisa: product.cost_paisa,
                qty: req.qty,
                item_discount_kind: req.discount_kind.clone(),
                item_discount_value: req.discount_value,
                taxes,
            });
        }
        let priced = price_sale(&inputs, bill_discount_kind, bill_discount_value, flat_tax_discountable);

        db::table("invoice_sequence")
            .insert_or_ignore(values! { fiscal_year: fiscal_year, next_number: 1 })
            .await?;
        let next: i64 = db::table("invoice_sequence")
            .filter(col("fiscal_year").eq(fiscal_year))
            .lock_for_update()
            .value("next_number")
            .await?
            .unwrap_or(1);
        db::table("invoice_sequence")
            .filter(col("fiscal_year").eq(fiscal_year))
            .increment("next_number", 1)
            .await?;

        let invoice_number = format!("{prefix}-{fiscal_year}-{next:04}");
        let sale = create!(Sale {
            invoice_number: &invoice_number,
            fiscal_year,
            sold_at: laravel::now(),
            customer_name: &customer_name,
            gross_total: priced.gross_total,
            discount_total: priced.discount_total,
            tax_total: priced.tax_total,
            net_total: priced.net_total,
            cost_total: priced.cost_total,
            profit_total: priced.profit_total,
            status: "completed",
        })
        .await?;

        for line in priced.lines.iter() {
            create!(SaleItem {
                sale_id: sale.id,
                product_id: line.product_id as u64,
                name_snapshot: &line.name,
                unit_price_paisa: line.unit_price_paisa,
                unit_cost_paisa: line.unit_cost_paisa,
                qty: line.qty,
                gross_paisa: line.gross_paisa,
                discount_paisa: line.discount_paisa,
                tax_paisa: line.tax_paisa,
                net_paisa: line.net_paisa,
                tax_breakdown: serde_json::json!(line.tax_breakdown),
            })
            .await?;
        }

        for (product_id, qty) in &qty_by_product {
            let affected = db::table("products")
                .filter(col("id").eq(*product_id))
                .filter(col("stock").ge(*qty))
                .decrement("stock", *qty)
                .await?;
            if affected != 1 {
                laravel::abort!(422, "Stock changed while completing this sale. Please try again.");
            }
            let balance: i64 = db::table("products")
                .filter(col("id").eq(*product_id))
                .value("stock")
                .await?
                .unwrap_or(0);
            create!(StockMovement {
                product_id: *product_id,
                delta: -*qty,
                reason: "sale",
                note: format!("Sale {invoice_number}"),
                sale_id: sale.id,
                balance_after: balance,
            })
            .await?;
        }
        Ok(sale)
    })
    .await?;

    Ok(sale)
}

pub async fn refund_sale(mut sale: Sale) -> laravel::Result<Sale> {
    db::transaction(async |_| {
        let status: Option<String> = db::table("sales")
            .filter(col("id").eq(sale.id))
            .lock_for_update()
            .value("status")
            .await?;
        if status.as_deref() == Some("refunded") {
            return Ok(());
        }

        let items = SaleItem::query().filter(SaleItem::sale_id.eq(sale.id)).get().await?;
        let mut qty_by_product: BTreeMap<u64, i64> = BTreeMap::new();
        for item in &items {
            *qty_by_product.entry(item.product_id).or_default() += item.qty;
        }
        for (product_id, qty) in &qty_by_product {
            db::table("products")
                .filter(col("id").eq(*product_id))
                .increment("stock", *qty)
                .await?;
            let balance: i64 = db::table("products")
                .filter(col("id").eq(*product_id))
                .value("stock")
                .await?
                .unwrap_or(0);
            create!(StockMovement {
                product_id: *product_id,
                delta: *qty,
                reason: "refund",
                note: format!("Refund {}", sale.invoice_number),
                sale_id: sale.id,
                balance_after: balance,
            })
            .await?;
        }

        laravel::model::update!(sale { status: "refunded" }).await?;
        Ok(())
    })
    .await?;

    sale.status = "refunded".to_string();
    Ok(sale)
}
