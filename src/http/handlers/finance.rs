use laravel::db::{self, col};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::models::{Sale, SaleItem};

#[laravel::query]
#[derive(serde::Serialize)]
pub struct FinanceFilters {
    pub from: Option<String>,
    pub to: Option<String>,
    #[default = 1]
    #[validate(min_value(1))]
    pub page: u32,
}

#[derive(db::FromRow, serde::Serialize)]
struct DayTotal {
    pub day: String,
    pub sales: i64,
    pub net: i64,
    pub tax: i64,
    pub discount: i64,
    pub cost: i64,
    pub profit: i64,
}

#[derive(db::FromRow, serde::Serialize)]
struct ProductTotal {
    pub product_id: i64,
    pub name_snapshot: String,
    pub qty: i64,
    pub net: i64,
    pub profit: i64,
    pub image_path: Option<String>,
    pub description: Option<String>,
    pub cost_paisa: i64,
    pub selling_paisa: i64,
    pub stock: i64,
    pub low_stock_at: i64,
    pub category_name: Option<String>,
}

pub async fn index(Query(filters): Query<FinanceFilters>) -> laravel::Result<Page> {
    let since = filters.from.clone().unwrap_or_else(|| "2000-01-01".into());
    let until = filters.to.clone().unwrap_or_else(|| "2999-12-31".into());

    let sales_page = Sale::query()
        .filter(
            Sale::status.eq("completed")
                & db::raw!("sold_at >= cast({since} as timestamp)")
                & db::raw!("sold_at < cast({until} as timestamp) + interval '1 day'"),
        )
        .order_by(Sale::id.desc())
        .paginate(15)
        .await?;

    let sale_ids: Vec<u64> = sales_page.items().iter().map(|s| s.id).collect();
    let mut items_by_sale: std::collections::HashMap<String, Vec<SaleItem>> = std::collections::HashMap::new();
    if !sale_ids.is_empty() {
        let items = SaleItem::query()
            .filter(SaleItem::sale_id.is_in(&sale_ids))
            .order_by(SaleItem::id.asc())
            .get()
            .await?;
        for item in items {
            items_by_sale.entry(item.sale_id.to_string()).or_default().push(item);
        }
    }

    let days: Vec<DayTotal> = db::table("sales")
        .add_select([
            db::raw!("date_trunc('day', sold_at)::date::text").alias("day"),
            db::raw!("coalesce(count(*),0)::bigint").alias("sales"),
            db::raw!("coalesce(sum(net_total),0)").alias("net"),
            db::raw!("coalesce(sum(tax_total),0)").alias("tax"),
            db::raw!("coalesce(sum(discount_total),0)").alias("discount"),
            db::raw!("coalesce(sum(cost_total),0)").alias("cost"),
            db::raw!("coalesce(sum(profit_total),0)").alias("profit"),
        ])
        .filter(
            col("status").eq("completed")
                & db::raw!("sold_at >= cast({since} as timestamp)")
                & db::raw!("sold_at < cast({until} as timestamp) + interval '1 day'"),
        )
        .group_by(["day"])
        .order_by("day")
        .get()
        .await?;

    let in_range = db::table("sales").select(["id"]).filter(
        col("status").eq("completed")
            & db::raw!("sold_at >= cast({since} as timestamp)")
            & db::raw!("sold_at < cast({until} as timestamp) + interval '1 day'"),
    );
    let products: Vec<ProductTotal> = db::table("sale_items")
        .add_select([
            db::raw!("sale_items.product_id").alias("product_id"),
            db::raw!("max(sale_items.name_snapshot)").alias("name_snapshot"),
            db::raw!("coalesce(sum(sale_items.qty),0)::bigint").alias("qty"),
            db::raw!("coalesce(sum(sale_items.net_paisa),0)").alias("net"),
            db::raw!("coalesce(sum(sale_items.net_paisa - sale_items.unit_cost_paisa * sale_items.qty),0)")
                .alias("profit"),
            db::raw!("max(products.image_path)").alias("image_path"),
            db::raw!("max(products.description)").alias("description"),
            db::raw!("coalesce(max(products.cost_paisa),0)::bigint").alias("cost_paisa"),
            db::raw!("coalesce(max(products.selling_paisa),0)::bigint").alias("selling_paisa"),
            db::raw!("coalesce(max(products.stock),0)::bigint").alias("stock"),
            db::raw!("coalesce(max(products.low_stock_at),0)::bigint").alias("low_stock_at"),
            db::raw!("max(categories.name)").alias("category_name"),
        ])
        .join("products", col("products.id").eq(col("sale_items.product_id")))
        .left_join("categories", col("categories.id").eq(col("products.category_id")))
        .filter(col("sale_items.sale_id").is_in(in_range))
        .group_by(["sale_items.product_id"])
        .order_by(db::raw!("net").desc())
        .limit(20)
        .get()
        .await?;

    Ok(inertia::render(
        "Finance/Index",
        props! { salesPage => sales_page, days, products, filters, itemsBySale => items_by_sale },
    ))
}
