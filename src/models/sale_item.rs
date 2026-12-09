use laravel::model::model;
use laravel::time::Timestamp;
use serde_json::Value;

#[model]
pub struct SaleItem {
    pub id: u64,
    pub sale_id: u64,
    pub product_id: u64,
    pub name_snapshot: String,
    pub unit_price_paisa: i64,
    pub unit_cost_paisa: i64,
    pub qty: i64,
    #[default]
    pub gross_paisa: i64,
    #[default]
    pub discount_paisa: i64,
    #[default]
    pub tax_paisa: i64,
    #[default]
    pub net_paisa: i64,
    #[default]
    pub tax_breakdown: Value,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
