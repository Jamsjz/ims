use laravel::db::{self, col, values};
use laravel::http::UploadedFile;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::prelude::*;

use crate::models::{Category, Product, Setting, StockMovement, TaxSchema};

#[laravel::query]
#[derive(serde::Serialize)]
pub struct ProductFilters {
    pub search: Option<String>,
    pub category_id: Option<u64>,
    #[default = "all".to_string()]
    pub stock: String,
    #[default = 1]
    #[validate(min_value(1))]
    pub page: u32,
}

pub async fn index(Query(filters): Query<ProductFilters>) -> laravel::Result<Page> {
    let mut query = Product::query().filter(Product::archived_at.is_null());
    if let Some(q) = &filters.search
        && !q.trim().is_empty()
    {
        query = query.filter(Product::name.contains(q.trim()));
    }
    if let Some(cat) = filters.category_id {
        query = query.filter(Product::category_id.eq(cat));
    }
    let setting = Setting::current().await?;
    if filters.stock == "low" {
        query = query.filter(Product::stock.le(setting.low_stock_default));
    } else if filters.stock == "out" {
        query = query.filter(Product::stock.le(0));
    }
    let products = query.order_by(Product::name.asc()).paginate(15).await?;
    let categories = Category::query().order_by(Category::name.asc()).get().await?;
    let total: u64 = Product::query().filter(Product::archived_at.is_null()).count().await?;
    let sold_rows: Vec<(i64, i64)> = db::table("sale_items")
        .select(["product_id", "qty"])
        .get()
        .await
        .unwrap_or_default();
    let mut sold_map = std::collections::HashMap::<i64, i64>::new();
    for (pid, qty) in sold_rows {
        *sold_map.entry(pid).or_insert(0) += qty;
    }
    let low_count: u64 = Product::query()
        .filter(Product::archived_at.is_null() & Product::stock.le(setting.low_stock_default))
        .count()
        .await?;
    let out_count: u64 = Product::query()
        .filter(Product::archived_at.is_null() & Product::stock.le(0))
        .count()
        .await?;
    let inventory_value: i64 = db::table("products")
        .filter(col("archived_at").is_null())
        .value::<i64>(db::raw!("coalesce(sum(stock::bigint * cost_paisa),0)"))
        .await
        .unwrap_or(Some(0))
        .unwrap_or(0);
    let category_count: u64 = Category::query().count().await?;
    let page_ids: Vec<u64> = products.items().iter().map(|p| p.id).collect();
    let mut movements_by_product: std::collections::HashMap<String, Vec<StockMovement>> =
        std::collections::HashMap::new();
    if !page_ids.is_empty() {
        let rows = StockMovement::query()
            .filter(StockMovement::product_id.is_in(&page_ids))
            .order_by(StockMovement::id.desc())
            .get()
            .await?;
        for row in rows {
            let entry = movements_by_product.entry(row.product_id.to_string()).or_default();
            if entry.len() < 10 {
                entry.push(row);
            }
        }
    }
    let all_products = Product::query()
        .filter(Product::archived_at.is_null())
        .order_by(Product::name.asc())
        .get()
        .await?;

    Ok(inertia::render(
        "Inventory/Index",
        props! { products, categories, filters, total, sold => sold_map, lowCount => low_count, outCount => out_count, inventoryValue => inventory_value, categoryCount => category_count, movementsByProduct => movements_by_product, allProducts => all_products },
    ))
}

pub async fn create() -> laravel::Result<Page> {
    let categories = Category::query().order_by(Category::name.asc()).get().await?;
    let setting = Setting::current().await?;
    let tax_schemas = TaxSchema::query().order_by(TaxSchema::sort.asc()).get().await?;
    Ok(inertia::render(
        "Inventory/Form",
        props! { product => None::<Product>, categories, lowStockDefault => setting.low_stock_default, taxSchemas => tax_schemas },
    ))
}

pub async fn show(Params(id): Params<u64>) -> laravel::Result<Page> {
    let product = Product::find_or_fail(id).await?;
    let categories = Category::query().order_by(Category::name.asc()).get().await?;
    let links: Vec<serde_json::Value> = db::table("tax_schema_products")
        .filter(col("product_id").eq(id as i64))
        .get()
        .await
        .unwrap_or_default();
    let tax_schemas = TaxSchema::query().order_by(TaxSchema::sort.asc()).get().await?;
    let inherited_ids: Vec<i64> = tax_schemas
        .iter()
        .filter(|s| s.active && crate::actions::tax::scope_applies(s, &product))
        .map(|s| s.id as i64)
        .collect();
    let movements = StockMovement::query()
        .filter(StockMovement::product_id.eq(id))
        .order_by(StockMovement::id.desc())
        .limit(50)
        .get()
        .await?;
    Ok(inertia::render(
        "Inventory/Form",
        props! { product => Some(&product), categories, taxLinks => links, movements, taxSchemas => tax_schemas, inheritedSchemaIds => inherited_ids },
    ))
}

#[laravel::input(fills = Product)]
#[validate(authenticated)]
pub struct ProductInput {
    #[validate(required, max_length(255))]
    pub name: String,
    pub description: Option<String>,
    pub category_id: Option<u64>,
    pub image_path: Option<String>,
    #[validate(min_value(0))]
    pub cost_paisa: i64,
    #[validate(min_value(0))]
    pub selling_paisa: i64,
    #[validate(min_value(0))]
    pub stock: i64,
    #[validate(min_value(0))]
    pub low_stock_at: i64,
    #[fill(skip)]
    #[validate(image, max_kilobytes(2048))]
    pub image: Option<UploadedFile>,
    #[fill(skip)]
    #[serde(default)]
    pub tax_excludes: Vec<i64>,
    #[fill(skip)]
    #[serde(default)]
    pub tax_includes: Vec<i64>,
}

async fn apply_tax_links(product_id: u64, includes: &[i64], excludes: &[i64]) -> laravel::Result<()> {
    db::table("tax_schema_products")
        .filter(col("product_id").eq(product_id as i64))
        .delete()
        .await?;
    // A schema flagged both ways resolves to exclude, never include.
    let includes: Vec<i64> = includes.iter().copied().filter(|id| !excludes.contains(id)).collect();
    for id in &includes {
        db::table("tax_schema_products")
            .insert_or_ignore(values! { schema_id: *id, product_id: product_id as i64, mode: "include" })
            .await?;
    }
    for id in excludes {
        db::table("tax_schema_products")
            .insert_or_ignore(values! { schema_id: *id, product_id: product_id as i64, mode: "exclude" })
            .await?;
    }
    Ok(())
}

async fn store_image(form: &ProductInput) -> laravel::Result<Option<String>> {
    match &form.image {
        Some(file) => Ok(Some(file.store("products").disk("public").await?)),
        None => Ok(None),
    }
}

pub async fn store(Valid(form): Valid<ProductInput>) -> laravel::Result<Redirect> {
    let image_path = store_image(&form).await?;
    let product = create!(Product {
        name: &form.name,
        description: &form.description,
        category_id: form.category_id,
        image_path: &image_path,
        cost_paisa: form.cost_paisa,
        selling_paisa: form.selling_paisa,
        stock: form.stock,
        low_stock_at: form.low_stock_at,
        archived_at: None::<laravel::time::Timestamp>,
    })
    .await?;
    apply_tax_links(product.id, &form.tax_includes, &form.tax_excludes).await?;
    if form.stock != 0 {
        create!(StockMovement {
            product_id: product.id,
            delta: form.stock,
            reason: "opening",
            note: "Opening stock",
            sale_id: None::<u64>,
            balance_after: form.stock,
        })
        .await?;
    }
    crate::support::toast::success("Product created")?;
    Ok(redirect!(show, product.id))
}

pub async fn update(Params(id): Params<u64>, Valid(form): Valid<ProductInput>) -> laravel::Result<Redirect> {
    let mut product = Product::find_or_fail(id).await?;
    let image_path = store_image(&form).await?;
    let new_image = image_path.clone().or_else(|| form.image_path.clone());
    update!(product {
        name: &form.name,
        description: &form.description,
        category_id: form.category_id,
        image_path: &new_image,
        cost_paisa: form.cost_paisa,
        selling_paisa: form.selling_paisa,
        low_stock_at: form.low_stock_at,
    })
    .await?;
    let _ = &mut product;
    apply_tax_links(id, &form.tax_includes, &form.tax_excludes).await?;
    crate::support::toast::success("Product updated")?;
    Ok(redirect!(show, id))
}

pub async fn destroy(Params(id): Params<u64>) -> laravel::Result<Redirect> {
    let mut product = Product::find_or_fail(id).await?;
    update!(product {
        archived_at: Some(laravel::now())
    })
    .await?;
    crate::support::toast::success("Product archived")?;
    Ok(redirect!(index))
}

#[laravel::input]
#[validate(authenticated)]
pub struct LowStockInput {
    #[validate(min_value(0))]
    pub low_stock_at: i64,
}

pub async fn update_low_stock(Params(id): Params<u64>, Valid(form): Valid<LowStockInput>) -> laravel::Result<Redirect> {
    let mut product = Product::find_or_fail(id).await?;
    update!(product {
        low_stock_at: form.low_stock_at
    })
    .await?;
    crate::support::toast::success("Safety buffer updated")?;
    Ok(Redirect::back())
}

#[laravel::input]
#[validate(authenticated)]
pub struct StockAdjustInput {
    #[validate(required, one_of("purchase", "damage", "theft", "correction", "return"))]
    pub reason: String,
    #[validate(required, min_length(3), max_length(500))]
    pub note: String,
    pub delta: i64,
}

pub async fn adjust_stock(Params(id): Params<u64>, Valid(form): Valid<StockAdjustInput>) -> laravel::Result<Redirect> {
    if form.delta == 0 {
        return Ok(Redirect::back());
    }
    let _product = Product::find_or_fail(id).await?;
    db::transaction(async |_| {
        db::table("products")
            .filter(col("id").eq(id as i64))
            .increment("stock", form.delta)
            .await?;
        let balance: i64 = db::table("products")
            .filter(col("id").eq(id as i64))
            .value("stock")
            .await?
            .unwrap_or(0);
        create!(StockMovement {
            product_id: id,
            delta: form.delta,
            reason: &form.reason,
            note: &form.note,
            sale_id: None::<u64>,
            balance_after: balance,
        })
        .await?;
        Ok(())
    })
    .await?;
    crate::support::toast::success("Stock adjusted")?;
    Ok(Redirect::back())
}
