use std::collections::HashMap;

use laravel::db::seeder;
use laravel::model::{create, update};

use crate::models::{Category, Product, Sale, Setting, TaxSchema, User};

#[derive(serde::Deserialize)]
struct SeedProduct {
    name: String,
    category: String,
    cost_paisa: i64,
    selling_paisa: i64,
    stock: i64,
    image: String,
}

async fn ensure_user(username: &str, password: &str) -> laravel::Result<User> {
    if let Some(user) = User::query().filter(User::username.eq(username)).first().await? {
        return Ok(user);
    }
    create!(User { username, password }).await
}

async fn ensure_category(name: &str) -> laravel::Result<Category> {
    if let Some(category) = Category::query().filter(Category::name.eq(name)).first().await? {
        return Ok(category);
    }
    create!(Category { name }).await
}

async fn ensure_product(
    name: &str,
    category_id: u64,
    cost_paisa: i64,
    selling_paisa: i64,
    stock: i64,
    image_path: Option<String>,
) -> laravel::Result<Product> {
    if let Some(product) = Product::query().filter(Product::name.eq(name)).first().await? {
        return Ok(product);
    }
    create!(Product {
        name,
        description: None::<String>,
        category_id: Some(category_id),
        image_path,
        cost_paisa,
        selling_paisa,
        stock,
        low_stock_at: 5,
        archived_at: None,
    })
    .await
}

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    ensure_user("owner", "password").await?;
    ensure_user("admin", "admin123").await?;

    if !Setting::query().exists().await? {
        create!(Setting {
            store_name: "Himalaya General Store",
            address: "Thamel, Kathmandu",
            phone: "+977-1-4700000",
            pan_vat: "612034875",
            invoice_prefix: "INV",
            receipt_size: 80,
            show_tax_breakdown: true,
            flat_tax_discountable: false,
            kiosk_timeout_minutes: 5,
            low_stock_default: 5,
            date_format: "ad",
            ..
        })
        .await?;
    }

    let electronics = ensure_category("Electronics").await?;
    let home = ensure_category("Home").await?;
    let tools = ensure_category("Tools").await?;

    if TaxSchema::query()
        .filter(TaxSchema::name.eq("VAT 13%"))
        .first()
        .await?
        .is_none()
    {
        create!(TaxSchema {
            name: "VAT 13%",
            kind: "percent",
            value: 1300,
            active: true,
            scope: "all",
            filter: serde_json::json!({}),
            sort: 1,
        })
        .await?;
    }

    let seed: &[(&str, u64, i64, i64, i64)] = &[
        ("Wireless Headphones", electronics.id, 320000, 450000, 24),
        ("LED Desk Lamp", home.id, 140000, 219900, 3),
        ("Ceramic Dinner Set", home.id, 185000, 285000, 12),
        ("Adjustable Wrench", tools.id, 95000, 149900, 40),
        ("Smart Thermostat", electronics.id, 410000, 589900, 0),
        ("Portable Speaker", electronics.id, 260000, 379900, 18),
        ("Steel Flask 1L", home.id, 78000, 119900, 55),
        ("Cordless Screwdriver", tools.id, 210000, 329900, 9),
    ];
    let mut first_id = 0u64;
    let mut home_product_ids: Vec<i64> = Vec::new();
    for (name, cat, cost, price, stock) in seed {
        let created = ensure_product(name, *cat, *cost, *price, *stock, None).await?;
        if first_id == 0 {
            first_id = created.id;
        }
        if *cat == home.id {
            home_product_ids.push(created.id as i64);
        }
    }

    if TaxSchema::query()
        .filter(TaxSchema::name.eq("Packaging Levy"))
        .first()
        .await?
        .is_none()
    {
        create!(TaxSchema {
            name: "Packaging Levy",
            kind: "flat",
            value: 500,
            active: true,
            scope: "selected",
            filter: serde_json::json!({ "product_ids": home_product_ids }),
            sort: 2,
        })
        .await?;
    }

    if Product::query().count().await? < 208 {
        let generated: Vec<SeedProduct> = serde_json::from_str(include_str!("products.json"))?;
        let mut categories: HashMap<String, Category> = HashMap::new();
        for p in &generated {
            let category = match categories.get(&p.category) {
                Some(c) => c.clone(),
                None => {
                    let c = ensure_category(&p.category).await?;
                    categories.insert(p.category.clone(), c.clone());
                    c
                }
            };
            let mut created = ensure_product(
                &p.name,
                category.id,
                p.cost_paisa,
                p.selling_paisa,
                p.stock,
                Some(format!("products/{}", p.image)),
            )
            .await?;
            if created.image_path.is_none() {
                let image_path = format!("products/{}", p.image);
                update!(created {
                    image_path: Some(image_path)
                })
                .await?;
            }
        }
    }

    if first_id != 0 && Sale::query().count().await? == 0 {
        crate::actions::sales::complete_sale(
            vec![crate::actions::sales::SaleLineRequest {
                product_id: first_id,
                qty: 2,
                price_override_paisa: None,
                discount_kind: "none".into(),
                discount_value: 0,
            }],
            "none",
            0,
            None,
            false,
            "INV",
        )
        .await?;
    }

    Ok(())
}
