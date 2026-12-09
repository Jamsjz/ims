use laravel::model::model;
use laravel::time::Timestamp;
use serde_json::Value;

#[model(table = "tax_schemas")]
pub struct TaxSchema {
    pub id: u64,
    pub name: String,
    #[default]
    pub kind: String,
    #[default]
    pub value: i64,
    #[default]
    pub active: bool,
    #[default]
    pub scope: String,
    #[default]
    pub filter: Value,
    #[default]
    pub sort: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
