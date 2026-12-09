use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("sales", |table| {
            table.id();
            table.string("invoice_number").unique();
            table.integer("fiscal_year");
            table.timestamp("sold_at");
            table.string("customer_name").nullable();
            table.big_integer("gross_total").default(0);
            table.big_integer("discount_total").default(0);
            table.big_integer("tax_total").default(0);
            table.big_integer("net_total").default(0);
            table.big_integer("cost_total").default(0);
            table.big_integer("profit_total").default(0);
            table.string("status").default("completed");
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("sale_items", |table| {
            table.id();
            table.foreign_id("sale_id").constrained().cascade_on_delete();
            table.foreign_id("product_id").constrained();
            table.string("name_snapshot");
            table.big_integer("unit_price_paisa");
            table.big_integer("unit_cost_paisa");
            table.integer("qty");
            table.big_integer("gross_paisa").default(0);
            table.big_integer("discount_paisa").default(0);
            table.big_integer("tax_paisa").default(0);
            table.big_integer("net_paisa").default(0);
            table.jsonb("tax_breakdown").default("[]");
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("stock_movements", |table| {
            table.id();
            table.foreign_id("product_id").constrained().cascade_on_delete();
            table.integer("delta");
            table.string("reason");
            table.text("note");
            table.foreign_id("sale_id").nullable().constrained().null_on_delete();
            table.integer("balance_after").default(0);
            table.timestamps();
        })
        .await?;

    Ok(())
}
