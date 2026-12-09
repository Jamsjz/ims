use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct Product {
    pub id: u64,
    pub name: String,
    pub description: Option<String>,
    pub category_id: Option<u64>,
    pub image_path: Option<String>,
    #[default]
    pub cost_paisa: i64,
    #[default]
    pub selling_paisa: i64,
    #[default]
    pub stock: i64,
    #[default]
    pub low_stock_at: i64,
    pub archived_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
