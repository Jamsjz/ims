use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("settings", |table| {
            table.id();
            table.string("store_name").default("My Store");
            table.string("address").default("");
            table.string("phone").default("");
            table.string("pan_vat").default("");
            table.string("invoice_prefix").default("INV");
            table.integer("receipt_size").default(80);
            table.boolean("show_tax_breakdown").default(true);
            table.boolean("flat_tax_discountable").default(false);
            table.string("kiosk_pin_hash").nullable();
            table.integer("kiosk_timeout_minutes").default(5);
            table.integer("low_stock_default").default(5);
            table.string("date_format").default("ad");
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("categories", |table| {
            table.id();
            table.string("name").unique();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("products", |table| {
            table.id();
            table.string("name");
            table.text("description").nullable();
            table.foreign_id("category_id").nullable().constrained().null_on_delete();
            table.string("image_path").nullable();
            table.big_integer("cost_paisa").default(0);
            table.big_integer("selling_paisa").default(0);
            table.integer("stock").default(0);
            table.integer("low_stock_at").default(5);
            table.timestamp("archived_at").nullable();
            table.timestamps();
        })
        .await?;

    Ok(())
}
