use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct StockMovement {
    pub id: u64,
    pub product_id: u64,
    pub delta: i64,
    pub reason: String,
    pub note: String,
    pub sale_id: Option<u64>,
    #[default]
    pub balance_after: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
