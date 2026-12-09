use laravel::db::{self, col};
use laravel::inertia::{self, Page, props};
use laravel::prelude::*;
use laravel::time::ToSpan;

use crate::models::{Product, Sale, Setting};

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
struct TopProduct {
    pub product_id: i64,
    pub name_snapshot: String,
    pub qty: i64,
    pub net: i64,
    pub profit: i64,
}

#[laravel::auth::page(home)]
pub async fn show() -> laravel::Result<Page> {
    let setting = Setting::current().await?;
    let threshold = setting.low_stock_default;
    let low_stock = Product::query()
        .filter(Product::archived_at.is_null() & Product::stock.le(threshold))
        .order_by(Product::stock.asc())
        .limit(8)
        .get()
        .await?;

    let recent_sales = Sale::query().order_by(Sale::id.desc()).limit(8).get().await?;

    let today_sales: i64 = db::table("sales")
        .filter(col("status").eq("completed") & col("sold_at").ge(db::raw!("current_date")))
        .sum("net_total")
        .await?
        .unwrap_or(0);
    let today_count: u64 = db::table("sales")
        .filter(col("status").eq("completed") & col("sold_at").ge(db::raw!("current_date")))
        .count()
        .await?;
    let product_count: u64 = Product::query().filter(Product::archived_at.is_null()).count().await?;
    let out_count: u64 = Product::query()
        .filter(Product::archived_at.is_null() & Product::stock.le(0))
        .count()
        .await?;

    let since = laravel::now().minus(29.days()).format("%Y-%m-%d");
    let until = laravel::now().format("%Y-%m-%d");

    let finance_days: Vec<DayTotal> = db::table("sales")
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
    let finance_products: Vec<TopProduct> = db::table("sale_items")
        .add_select([
            db::raw!("sale_items.product_id").alias("product_id"),
            db::raw!("max(sale_items.name_snapshot)").alias("name_snapshot"),
            db::raw!("coalesce(sum(sale_items.qty),0)::bigint").alias("qty"),
            db::raw!("coalesce(sum(sale_items.net_paisa),0)").alias("net"),
            db::raw!("coalesce(sum(sale_items.net_paisa - sale_items.unit_cost_paisa * sale_items.qty),0)")
                .alias("profit"),
        ])
        .filter(col("sale_items.sale_id").is_in(in_range))
        .group_by(["sale_items.product_id"])
        .order_by(db::raw!("net").desc())
        .limit(5)
        .get()
        .await?;

    Ok(inertia::render(
        "Dashboard",
        props! {
            setting,
            lowStock => low_stock,
            recentSales => recent_sales,
            todaySales => today_sales,
            todayCount => today_count,
            productCount => product_count,
            outCount => out_count,
            financeDays => finance_days,
            financeProducts => finance_products,
        },
    ))
}
