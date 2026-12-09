use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct Sale {
    pub id: u64,
    pub invoice_number: String,
    pub fiscal_year: i64,
    pub sold_at: Timestamp,
    pub customer_name: Option<String>,
    #[default]
    pub gross_total: i64,
    #[default]
    pub discount_total: i64,
    #[default]
    pub tax_total: i64,
    #[default]
    pub net_total: i64,
    #[default]
    pub cost_total: i64,
    #[default]
    pub profit_total: i64,
    #[default]
    pub status: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
