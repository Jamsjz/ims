use app::models::{Product, Sale, Setting, StockMovement, TaxSchema, User};
use laravel::model::create;
use laravel::testing::prelude::*;

async fn catalog() -> laravel::Result<Product> {
    create!(Product {
        name: "Widget",
        description: None::<String>,
        category_id: None::<u64>,
        image_path: None::<String>,
        cost_paisa: 800,
        selling_paisa: 1130,
        stock: 10,
        low_stock_at: 2,
        archived_at: None,
    })
    .await
}

#[laravel::test]
async fn guests_are_sent_to_login(app: Application) {
    app.get("/inventory").await.assert_redirect();
    app.get("/login").await.assert_ok();
}

#[laravel::test]
async fn sale_deducts_stock_and_refund_restores_it(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _setting = Setting::current().await?;
    let product = catalog().await?;
    create!(TaxSchema {
        name: "VAT",
        kind: "percent",
        value: 1300,
        active: true,
        scope: "all",
        filter: serde_json::json!({}),
        sort: 1,
    })
    .await?;

    app.post("/pos/checkout")
        .acting_as(&user)
        .json(json!({
            "lines": [{ "product_id": product.id, "qty": 1, "price_override_paisa": null, "discount_kind": "amount", "discount_value": 130 }],
            "bill_discount_kind": "none",
            "bill_discount_value": 0,
            "customer_name": null,
        }))
        .await
        .assert_redirect();

    let sale = Sale::query().first().await?.expect("sale");
    assert_eq!(sale.tax_total, 115);
    assert_eq!(sale.net_total, 885);
    assert!(sale.invoice_number.contains("-2083-") || sale.invoice_number.starts_with("INV-"));
    let after = Product::find_or_fail(product.id).await?;
    assert_eq!(after.stock, 9);
    assert_eq!(after.selling_paisa, 1130);

    app.post(format!("/sales/{}/refund", sale.id))
        .acting_as(&user)
        .await
        .assert_redirect();
    let restored = Product::find_or_fail(product.id).await?;
    assert_eq!(restored.stock, 10);
    Ok(())
}

#[laravel::test]
async fn manual_stock_change_requires_a_note(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let product = catalog().await?;

    app.post(format!("/inventory/{}/stock", product.id))
        .acting_as(&user)
        .json(json!({ "delta": 3, "reason": "purchase", "note": "" }))
        .await;

    let movements = StockMovement::query()
        .filter(StockMovement::product_id.eq(product.id))
        .count()
        .await?;
    assert_eq!(movements, 0);
    let unchanged = Product::find_or_fail(product.id).await?;
    assert_eq!(unchanged.stock, 10);
    Ok(())
}

#[laravel::test]
async fn stacked_percent_and_flat_taxes_apply(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _setting = Setting::current().await?;
    let product = catalog().await?;
    create!(TaxSchema {
        name: "VAT",
        kind: "percent",
        value: 1300,
        active: true,
        scope: "all",
        filter: serde_json::json!({}),
        sort: 1,
    })
    .await?;
    create!(TaxSchema {
        name: "Levy",
        kind: "flat",
        value: 50,
        active: true,
        scope: "all",
        filter: serde_json::json!({}),
        sort: 2,
    })
    .await?;

    app.post("/pos/checkout")
        .acting_as(&user)
        .json(json!({
            "lines": [{ "product_id": product.id, "qty": 2, "price_override_paisa": null, "discount_kind": "none", "discount_value": 0 }],
            "bill_discount_kind": "none",
            "bill_discount_value": 0,
            "customer_name": null,
        }))
        .await
        .assert_redirect();

    let sale = Sale::query().first().await?.expect("sale");
    // gross 2260, flat 100, pct base 2160 -> 2160*1300/11300 = 248.5 -> 248 or 249 by rounding rule
    assert!(
        sale.tax_total == 348 || sale.tax_total == 349,
        "tax was {}",
        sale.tax_total
    );
    Ok(())
}

async fn low_stock_product() -> laravel::Result<Product> {
    create!(Product {
        name: "Desk Lamp",
        description: None::<String>,
        category_id: None::<u64>,
        image_path: None::<String>,
        cost_paisa: 1000,
        selling_paisa: 2199,
        stock: 3,
        low_stock_at: 5,
        archived_at: None,
    })
    .await
}

fn checkout_body(product_id: u64, qty: i64) -> serde_json::Value {
    json!({
        "lines": [{ "product_id": product_id, "qty": qty, "price_override_paisa": null, "discount_kind": "none", "discount_value": 0 }],
        "bill_discount_kind": "none",
        "bill_discount_value": 0,
        "customer_name": null,
    })
}

#[laravel::test]
async fn checkout_rejects_quantity_above_stock(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _setting = Setting::current().await?;
    let product = low_stock_product().await?;

    app.post("/pos/checkout")
        .acting_as(&user)
        .json(checkout_body(product.id, 7))
        .await
        .assert_unprocessable();

    assert_eq!(Sale::query().count().await?, 0);
    assert_eq!(StockMovement::query().count().await?, 0);
    assert_eq!(Product::find_or_fail(product.id).await?.stock, 3);
    Ok(())
}

#[laravel::test]
async fn checkout_sums_duplicate_lines_before_checking_stock(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _setting = Setting::current().await?;
    let product = low_stock_product().await?;

    let line = |qty| json!({ "product_id": product.id, "qty": qty, "price_override_paisa": null, "discount_kind": "none", "discount_value": 0 });
    app.post("/pos/checkout")
        .acting_as(&user)
        .json(json!({
            "lines": [line(2), line(2)],
            "bill_discount_kind": "none",
            "bill_discount_value": 0,
            "customer_name": null,
        }))
        .await
        .assert_unprocessable();
    assert_eq!(Sale::query().count().await?, 0);
    assert_eq!(Product::find_or_fail(product.id).await?.stock, 3);

    app.post("/pos/checkout")
        .acting_as(&user)
        .json(json!({
            "lines": [line(1), line(2)],
            "bill_discount_kind": "none",
            "bill_discount_value": 0,
            "customer_name": null,
        }))
        .await
        .assert_redirect();
    assert_eq!(Product::find_or_fail(product.id).await?.stock, 0);
    assert_eq!(StockMovement::query().count().await?, 1);
    Ok(())
}

#[laravel::test]
async fn concurrent_checkouts_cannot_oversell(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _setting = Setting::current().await?;
    let product = low_stock_product().await?;

    let first = app
        .post("/pos/checkout")
        .acting_as(&user)
        .json(checkout_body(product.id, 3));
    let second = app
        .post("/pos/checkout")
        .acting_as(&user)
        .json(checkout_body(product.id, 3));
    let (one, two) = tokio::join!(first, second);
    let _ = (one, two);

    assert_eq!(Sale::query().count().await?, 1);
    assert_eq!(Product::find_or_fail(product.id).await?.stock, 0);
    Ok(())
}

#[laravel::test]
async fn selected_scope_taxes_only_picked_products(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _setting = Setting::current().await?;
    let picked = low_stock_product().await?;
    let other = catalog().await?;
    create!(TaxSchema {
        name: "Selected VAT",
        kind: "percent",
        value: 1300,
        active: true,
        scope: "selected",
        filter: serde_json::json!({ "product_ids": [picked.id] }),
        sort: 1,
    })
    .await?;

    app.post("/pos/checkout")
        .acting_as(&user)
        .json(checkout_body(picked.id, 1))
        .await
        .assert_redirect();
    app.post("/pos/checkout")
        .acting_as(&user)
        .json(checkout_body(other.id, 1))
        .await
        .assert_redirect();

    let sales = Sale::query().order_by(Sale::id.asc()).get().await?;
    assert_eq!(sales.len(), 2);
    assert!(sales[0].tax_total > 0, "picked product should be taxed");
    assert_eq!(sales[1].tax_total, 0, "unpicked product should not be taxed");
    Ok(())
}

#[laravel::test]
async fn tax_schema_created_from_form_page_applies_to_picked_products(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _setting = Setting::current().await?;
    let picked = low_stock_product().await?;
    let other = catalog().await?;

    app.get("/tax-schemas/new?kind=flat")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Tax/Form");

    app.post("/tax-schemas")
        .acting_as(&user)
        .json(json!({
            "name": "Picked VAT",
            "kind": "percent",
            "value": 1300,
            "active": true,
            "scope": "selected",
            "filter": { "product_ids": [picked.id] },
            "sort": 1,
        }))
        .await
        .assert_redirect();

    let schema = TaxSchema::query().first().await?.expect("schema created");
    app.get(format!("/tax-schemas/{}", schema.id))
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Tax/Form");

    app.post("/pos/checkout")
        .acting_as(&user)
        .json(checkout_body(picked.id, 1))
        .await
        .assert_redirect();
    app.post("/pos/checkout")
        .acting_as(&user)
        .json(checkout_body(other.id, 1))
        .await
        .assert_redirect();

    let sales = Sale::query().order_by(Sale::id.asc()).get().await?;
    assert_eq!(sales.len(), 2);
    assert!(sales[0].tax_total > 0, "picked product should be taxed");
    assert_eq!(sales[1].tax_total, 0, "unpicked product should not be taxed");
    Ok(())
}

#[laravel::test]
async fn successful_actions_flash_a_toast(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _setting = Setting::current().await?;

    let created = app
        .post("/tax-schemas")
        .acting_as(&user)
        .json(json!({
            "name": "Toast VAT",
            "kind": "percent",
            "value": 1300,
            "active": true,
            "scope": "all",
            "filter": {},
            "sort": 1,
        }))
        .await;
    created.assert_redirect();

    app.get("/tax-schemas")
        .acting_as(&user)
        .with_cookies_from(&created)
        .await
        .assert_ok()
        .assert_inertia()
        .flash("toast", json!({ "type": "success", "message": "Tax schema created" }));
    Ok(())
}

#[laravel::test]
async fn sales_index_filters_paginates_and_summarizes(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _setting = Setting::current().await?;
    let product = catalog().await?;

    for _ in 0..2 {
        app.post("/pos/checkout")
            .acting_as(&user)
            .json(checkout_body(product.id, 1))
            .await
            .assert_redirect();
    }
    let first = Sale::query().order_by(Sale::id.asc()).first().await?.expect("sale");
    app.post(format!("/sales/{}/refund", first.id))
        .acting_as(&user)
        .await
        .assert_redirect();

    app.get("/sales")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Sales/Index")
        .equals("sales.total", 2)
        .equals("stats.count", 1)
        .equals("stats.revenue", 1130)
        .equals("statusCounts.refunded", 1);

    app.get("/sales?status=refunded")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("sales.total", 1)
        .equals("stats.count", 0);

    app.get(format!("/sales?search={}", first.invoice_number))
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("sales.total", 1);
    Ok(())
}

#[laravel::test]
async fn pos_search_is_fuzzy(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _setting = Setting::current().await?;
    catalog().await?;
    low_stock_product().await?;

    app.get("/pos?search=widgt")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("Pos/Index")
        .equals("items.total", 1)
        .equals("items.data.0.product.name", "Widget");

    app.get("/pos?search=lamp%20desk")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("items.total", 1)
        .equals("items.data.0.product.name", "Desk Lamp");

    app.get("/pos?search=xyzqq")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("items.total", 0);
    Ok(())
}

#[laravel::test]
async fn pos_grid_paginates(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _setting = Setting::current().await?;
    for i in 1..=26 {
        create!(Product {
            name: format!("P{i:02}"),
            description: None::<String>,
            category_id: None::<u64>,
            image_path: None::<String>,
            cost_paisa: 100,
            selling_paisa: 200,
            stock: 5,
            low_stock_at: 1,
            archived_at: None,
        })
        .await?;
    }

    app.get("/pos")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("items.total", 26)
        .equals("items.last_page", 2)
        .equals("items.current_page", 1)
        .equals("items.data.0.product.name", "P01");

    app.get("/pos?page=2")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .equals("items.current_page", 2)
        .equals("items.data.0.product.name", "P25");
    Ok(())
}

#[laravel::test]
async fn finance_page_renders(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _setting = Setting::current().await?;
    app.get("/finance")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("Finance/Index");
    Ok(())
}

#[laravel::test]
async fn settings_update_saves_with_blank_optional_fields(app: Application) -> laravel::Result<()> {
    let user = User::factory().create().await?;
    let _setting = Setting::current().await?;

    app.post("/settings")
        .acting_as(&user)
        .json(json!({
            "store_name": "Himalaya General Store",
            "address": "",
            "phone": "+977-1-4700000",
            "pan_vat": "612034875",
            "invoice_prefix": "INVX",
            "receipt_size": 80,
            "show_tax_breakdown": true,
            "flat_tax_discountable": false,
            "kiosk_pin": "",
            "kiosk_timeout_minutes": 5,
            "low_stock_default": 5,
            "date_format": "ad",
        }))
        .await
        .assert_redirect();

    let after = Setting::current().await?;
    assert_eq!(after.invoice_prefix, "INVX");
    assert_eq!(after.address, "");
    Ok(())
}
