use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::actions::sales::refund_sale;
use crate::models::{Sale, SaleItem, Setting};

#[laravel::query]
#[derive(serde::Serialize)]
pub struct SaleFilters {
    pub search: Option<String>,
    #[default = "all".to_string()]
    pub status: String,
    #[default = 1]
    #[validate(min_value(1))]
    pub page: u32,
}

pub async fn index(Query(filters): Query<SaleFilters>) -> laravel::Result<Page> {
    let all = Sale::query().order_by(Sale::id.desc()).get().await?;
    let status_counts = serde_json::json!({
        "all": all.len(),
        "completed": all.iter().filter(|s| s.status == "completed").count(),
        "refunded": all.iter().filter(|s| s.status == "refunded").count(),
    });

    let q = filters.search.as_deref().unwrap_or("").trim().to_lowercase();
    let filtered: Vec<&Sale> = all
        .iter()
        .filter(|s| filters.status == "all" || s.status == filters.status)
        .filter(|s| {
            q.is_empty()
                || s.invoice_number.to_lowercase().contains(&q)
                || s.customer_name.as_deref().unwrap_or("").to_lowercase().contains(&q)
        })
        .collect();

    let completed: Vec<&&Sale> = filtered.iter().filter(|s| s.status == "completed").collect();
    let revenue: i64 = completed.iter().map(|s| s.net_total).sum();
    let tax: i64 = completed.iter().map(|s| s.tax_total).sum();
    let count = completed.len() as i64;
    let stats = serde_json::json!({
        "revenue": revenue,
        "count": count,
        "tax": tax,
        "avg": if count > 0 { revenue / count } else { 0 },
    });

    let per_page = 15u32;
    let total = filtered.len() as u32;
    let last_page = total.div_ceil(per_page).max(1);
    let page = filters.page.clamp(1, last_page);
    let start = ((page - 1) * per_page) as usize;
    let end = ((page * per_page) as usize).min(filtered.len());
    let page_data: Vec<&Sale> = filtered.get(start..end).unwrap_or(&[]).to_vec();
    let paginator = serde_json::json!({
        "data": page_data,
        "current_page": page,
        "per_page": per_page,
        "total": total,
        "last_page": last_page,
    });

    Ok(inertia::render(
        "Sales/Index",
        props! { sales => paginator, filters, stats, statusCounts => status_counts },
    ))
}

pub async fn show(Params(id): Params<u64>) -> laravel::Result<Page> {
    let sale = Sale::find_or_fail(id).await?;
    let items = SaleItem::query().filter(SaleItem::sale_id.eq(id)).get().await?;
    let setting = Setting::current().await?;
    Ok(inertia::render("Sales/Show", props! { sale, items, setting }))
}

pub async fn refund(Params(id): Params<u64>) -> laravel::Result<Redirect> {
    let sale = Sale::find_or_fail(id).await?;
    refund_sale(sale).await?;
    crate::support::toast::success("Refund recorded — stock restored")?;
    Ok(redirect!(show, id))
}
