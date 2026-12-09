use laravel::db::{self, col};

use crate::models::{Product, TaxSchema};
use crate::support::pricing::ResolvedTax;

#[derive(db::FromRow)]
pub struct TaxLink {
    pub schema_id: i64,
    pub product_id: i64,
    pub mode: String,
}

pub fn selected_product_ids(filter: &serde_json::Value) -> Vec<i64> {
    filter
        .get("product_ids")
        .and_then(|v| v.as_array())
        .map(|a| a.iter().filter_map(|v| v.as_i64()).collect())
        .unwrap_or_default()
}

pub fn scope_applies(schema: &TaxSchema, product: &Product) -> bool {
    schema.scope == "all"
        || (schema.scope == "selected" && selected_product_ids(&schema.filter).contains(&(product.id as i64)))
        || (schema.scope == "filter" && filter_matches(&schema.filter, product))
}

pub fn filter_matches(filter: &serde_json::Value, product: &Product) -> bool {
    let obj = match filter.as_object() {
        Some(o) => o,
        None => return true,
    };
    if let Some(cats) = obj.get("category_ids").and_then(|v| v.as_array())
        && !cats.is_empty()
    {
        let ids: Vec<i64> = cats.iter().filter_map(|v| v.as_i64()).collect();
        match product.category_id {
            Some(cid) if ids.contains(&(cid as i64)) => {}
            _ => return false,
        }
    }
    if let Some(min) = obj.get("min_price_paisa").and_then(|v| v.as_i64())
        && product.selling_paisa < min
    {
        return false;
    }
    if let Some(max) = obj.get("max_price_paisa").and_then(|v| v.as_i64())
        && max > 0
        && product.selling_paisa > max
    {
        return false;
    }
    if let Some(q) = obj.get("query").and_then(|v| v.as_str()) {
        let q = q.trim().to_lowercase();
        if !q.is_empty() && !product.name.to_lowercase().contains(&q) {
            return false;
        }
    }
    true
}

pub async fn resolve_for_product(product: &Product) -> laravel::Result<Vec<ResolvedTax>> {
    let schemas = TaxSchema::query()
        .filter(TaxSchema::active.eq(true))
        .order_by(TaxSchema::sort.asc())
        .get()
        .await?;
    let links: Vec<TaxLink> = db::table("tax_schema_products")
        .filter(col("product_id").eq(product.id as i64))
        .get()
        .await
        .unwrap_or_default();

    let mut out = Vec::new();
    for schema in &schemas {
        let mode = links
            .iter()
            .find(|l| l.schema_id == schema.id as i64)
            .map(|l| l.mode.as_str());
        if mode == Some("exclude") {
            continue;
        }
        let applies = mode == Some("include") || scope_applies(schema, product);
        if applies {
            out.push(ResolvedTax {
                schema_id: schema.id as i64,
                name: schema.name.clone(),
                kind: schema.kind.clone(),
                value: schema.value,
            });
        }
    }
    Ok(out)
}

pub async fn resolve_for_products(
    products: &[Product],
) -> laravel::Result<std::collections::HashMap<u64, Vec<ResolvedTax>>> {
    let mut map = std::collections::HashMap::new();
    for p in products {
        map.insert(p.id, resolve_for_product(p).await?);
    }
    Ok(map)
}
