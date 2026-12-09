use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;

use crate::actions::tax::{filter_matches, selected_product_ids};
use crate::models::{Category, Product, TaxSchema};

pub async fn index() -> laravel::Result<Page> {
    let schemas = TaxSchema::query().order_by(TaxSchema::sort.asc()).get().await?;
    let products = Product::query()
        .filter(Product::archived_at.is_null())
        .order_by(Product::name.asc())
        .get()
        .await?;
    let mut counts = Vec::new();
    for s in &schemas {
        let n = if s.scope == "all" {
            products.len()
        } else if s.scope == "selected" {
            let ids = selected_product_ids(&s.filter);
            products.iter().filter(|p| ids.contains(&(p.id as i64))).count()
        } else {
            products.iter().filter(|p| filter_matches(&s.filter, p)).count()
        };
        counts.push(serde_json::json!({ "id": s.id, "count": n }));
    }
    Ok(inertia::render("Tax/Index", props! { schemas, counts }))
}

#[laravel::query]
pub struct NewTaxSchemaQuery {
    pub kind: Option<String>,
}

async fn picker_props() -> laravel::Result<(Vec<Category>, Vec<Product>)> {
    let categories = Category::query().order_by(Category::name.asc()).get().await?;
    let products = Product::query()
        .filter(Product::archived_at.is_null())
        .order_by(Product::name.asc())
        .get()
        .await?;
    Ok((categories, products))
}

pub async fn create(Query(q): Query<NewTaxSchemaQuery>) -> laravel::Result<Page> {
    let (categories, products) = picker_props().await?;
    let kind = if q.kind.as_deref() == Some("flat") {
        "flat"
    } else {
        "percent"
    };
    Ok(inertia::render(
        "Tax/Form",
        props! { schema => None::<TaxSchema>, categories, products, kind },
    ))
}

pub async fn show(Params(id): Params<u64>) -> laravel::Result<Page> {
    let schema = TaxSchema::find_or_fail(id).await?;
    let (categories, products) = picker_props().await?;
    Ok(inertia::render(
        "Tax/Form",
        props! { schema => Some(&schema), categories, products, kind => &schema.kind },
    ))
}

#[laravel::input(fills = TaxSchema)]
#[validate(authenticated)]
pub struct TaxSchemaInput {
    #[validate(required, max_length(120))]
    pub name: String,
    #[validate(required, one_of("percent", "flat"))]
    pub kind: String,
    #[validate(min_value(0))]
    pub value: i64,
    #[serde(default = "default_true")]
    pub active: bool,
    #[validate(required, one_of("all", "selected"))]
    pub scope: String,
    #[fill(skip)]
    pub filter: Option<serde_json::Value>,
    #[serde(default)]
    pub sort: i64,
}

fn default_true() -> bool {
    true
}

pub async fn store(Valid(form): Valid<TaxSchemaInput>) -> laravel::Result<Redirect> {
    let filter_value: serde_json::Value = form.filter.clone().unwrap_or_else(|| serde_json::json!({}));
    let schema = create!(TaxSchema {
        name: &form.name,
        kind: &form.kind,
        value: form.value,
        active: form.active,
        scope: &form.scope,
        filter: &filter_value,
        sort: form.sort,
    })
    .await?;
    crate::support::toast::success("Tax schema created")?;
    Ok(redirect!(show, schema.id))
}

pub async fn update(Params(id): Params<u64>, Valid(form): Valid<TaxSchemaInput>) -> laravel::Result<Redirect> {
    let mut schema = TaxSchema::find_or_fail(id).await?;
    let filter_value: serde_json::Value = form.filter.clone().unwrap_or_else(|| serde_json::json!({}));
    update!(schema {
        name: &form.name,
        kind: &form.kind,
        value: form.value,
        active: form.active,
        scope: &form.scope,
        filter: &filter_value,
        sort: form.sort,
    })
    .await?;
    crate::support::toast::success("Tax schema saved")?;
    Ok(redirect!(show, id))
}

pub async fn destroy(Params(id): Params<u64>) -> laravel::Result<Redirect> {
    let schema = TaxSchema::find_or_fail(id).await?;
    schema.delete().await?;
    crate::support::toast::success("Tax schema deleted")?;
    Ok(redirect!(index))
}
