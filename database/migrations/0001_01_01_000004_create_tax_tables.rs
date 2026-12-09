use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("tax_schemas", |table| {
            table.id();
            table.string("name");
            table.string("kind").default("percent");
            table.big_integer("value").default(0);
            table.boolean("active").default(true);
            table.string("scope").default("filter");
            table.jsonb("filter").default("{}");
            table.integer("sort").default(0);
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("tax_schema_products", |table| {
            table.foreign_id("schema_id").references("tax_schemas").cascade_on_delete();
            table.foreign_id("product_id").constrained().cascade_on_delete();
            table.string("mode").default("include");
            table.primary(["schema_id", "product_id"]);
        })
        .await?;

    tx.schema()
        .create("invoice_sequence", |table| {
            table.integer("fiscal_year").primary();
            table.big_integer("next_number").default(1);
        })
        .await?;

    Ok(())
}
