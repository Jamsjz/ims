use laravel::inertia::{self, Page, props};
use laravel::prelude::*;

use crate::actions::sales::{SaleLineRequest, complete_sale};
use crate::actions::tax::resolve_for_product;
use crate::models::{Category, Product, Setting};

#[laravel::query]
#[derive(serde::Serialize)]
pub struct PosFilters {
    pub search: Option<String>,
    pub category_id: Option<u64>,
    #[default = 1]
    #[validate(min_value(1))]
    pub page: u32,
}

fn token_score(token: &str, candidate: &[char]) -> Option<i64> {
    let q: Vec<char> = token.to_lowercase().chars().collect();
    if q.is_empty() {
        return Some(0);
    }
    let mut score: i64 = 0;
    let mut qi = 0;
    let mut prev_matched: Option<usize> = None;
    let mut first_match: Option<usize> = None;
    for (ci, &ch) in candidate.iter().enumerate() {
        if qi < q.len() && ch == q[qi] {
            if first_match.is_none() {
                first_match = Some(ci);
            }
            score += 10;
            if let Some(pm) = prev_matched {
                if ci == pm + 1 {
                    score += 6;
                } else {
                    score -= (ci - pm - 1) as i64;
                }
            }
            if ci == 0 || !candidate[ci - 1].is_alphanumeric() {
                score += 8;
            }
            qi += 1;
            prev_matched = Some(ci);
        }
    }
    if qi < q.len() {
        return None;
    }
    score -= first_match.unwrap_or(0) as i64;
    Some(score)
}

fn fuzzy_score(query: &str, candidate: &str) -> Option<i64> {
    let chars: Vec<char> = candidate.to_lowercase().chars().collect();
    let mut total: i64 = 0;
    for token in query.split_whitespace() {
        total += token_score(token, &chars)?;
    }
    Some(total)
}

pub async fn index(Query(filters): Query<PosFilters>) -> laravel::Result<Page> {
    let all_products = Product::query()
        .filter(Product::archived_at.is_null())
        .order_by(Product::name.asc())
        .get()
        .await?;
    let mut category_counts: std::collections::HashMap<String, u64> = std::collections::HashMap::new();
    category_counts.insert("all".to_string(), all_products.len() as u64);
    for p in &all_products {
        if let Some(cid) = p.category_id {
            *category_counts.entry(cid.to_string()).or_default() += 1;
        }
    }

    let mut matched: Vec<&Product> = all_products
        .iter()
        .filter(|p| filters.category_id.is_none() || p.category_id == filters.category_id)
        .collect();
    let q = filters.search.as_deref().unwrap_or("").trim();
    if !q.is_empty() {
        let mut scored: Vec<(i64, &Product)> = matched
            .iter()
            .filter_map(|p| fuzzy_score(q, &p.name).map(|s| (s, *p)))
            .collect();
        scored.sort_by(|a, b| b.0.cmp(&a.0).then_with(|| a.1.name.cmp(&b.1.name)));
        matched = scored.into_iter().map(|(_, p)| p).collect();
    }

    let per_page = 24u32;
    let total = matched.len() as u32;
    let last_page = total.div_ceil(per_page).max(1);
    let page = filters.page.clamp(1, last_page);
    let start = ((page - 1) * per_page) as usize;
    let end = ((page * per_page) as usize).min(matched.len());
    let page_products: Vec<&Product> = matched.get(start..end).unwrap_or(&[]).to_vec();

    let mut with_taxes = Vec::new();
    for p in &page_products {
        let taxes = resolve_for_product(p).await?;
        with_taxes.push(serde_json::json!({
            "product": p,
            "taxes": taxes,
        }));
    }
    let paginator = serde_json::json!({
        "data": with_taxes,
        "current_page": page,
        "per_page": per_page,
        "total": total,
        "last_page": last_page,
    });

    let categories = Category::query().order_by(Category::name.asc()).get().await?;
    let setting = Setting::current().await?;
    Ok(inertia::render(
        "Pos/Index",
        props! { items => paginator, categories, setting, filters, categoryCounts => category_counts },
    ))
}

#[laravel::input]
#[derive(Clone, Debug)]
pub struct SaleLineIn {
    #[validate(min_value(1))]
    pub product_id: u64,
    #[validate(min_value(1))]
    pub qty: i64,
    pub price_override_paisa: Option<i64>,
    #[serde(default = "default_none_kind")]
    pub discount_kind: String,
    #[serde(default)]
    pub discount_value: i64,
}

fn default_none_kind() -> String {
    "none".into()
}

#[laravel::input]
#[validate(authenticated)]
pub struct CheckoutInput {
    #[validate(required, min_items(1))]
    pub lines: Vec<SaleLineIn>,
    #[serde(default = "default_none_kind")]
    pub bill_discount_kind: String,
    #[serde(default)]
    pub bill_discount_value: i64,
    pub customer_name: Option<String>,
}

pub async fn checkout(Valid(form): Valid<CheckoutInput>) -> laravel::Result<Redirect> {
    let setting = Setting::current().await?;
    let lines: Vec<SaleLineRequest> = form
        .lines
        .iter()
        .map(|l| SaleLineRequest {
            product_id: l.product_id,
            qty: l.qty,
            price_override_paisa: l.price_override_paisa,
            discount_kind: l.discount_kind.clone(),
            discount_value: l.discount_value,
        })
        .collect();
    let sale = complete_sale(
        lines,
        &form.bill_discount_kind,
        form.bill_discount_value,
        form.customer_name.clone(),
        setting.flat_tax_discountable,
        &setting.invoice_prefix,
    )
    .await?;
    crate::support::toast::success(&format!("Sale {} completed", sale.invoice_number))?;
    Ok(redirect!(crate::http::handlers::sales::show, sale.id))
}
