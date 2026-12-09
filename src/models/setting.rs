use laravel::model::{create, model};
use laravel::time::Timestamp;

#[model]
pub struct Setting {
    pub id: u64,
    #[default]
    pub store_name: String,
    #[default]
    pub address: String,
    #[default]
    pub phone: String,
    #[default]
    pub pan_vat: String,
    #[default]
    pub invoice_prefix: String,
    #[default]
    pub receipt_size: i64,
    #[default]
    pub show_tax_breakdown: bool,
    #[default]
    pub flat_tax_discountable: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub kiosk_pin_hash: Option<String>,
    #[default]
    pub kiosk_timeout_minutes: i64,
    #[default]
    pub low_stock_default: i64,
    #[default]
    pub date_format: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

impl Setting {
    pub async fn current() -> laravel::Result<Setting> {
        match Setting::query().first().await? {
            Some(s) => Ok(s),
            None => {
                let created = create!(Setting {
                    store_name: "My Store",
                    address: "",
                    phone: "",
                    pan_vat: "",
                    invoice_prefix: "INV",
                    receipt_size: 80,
                    show_tax_breakdown: true,
                    flat_tax_discountable: false,
                    kiosk_pin_hash: None::<String>,
                    kiosk_timeout_minutes: 5,
                    low_stock_default: 5,
                    date_format: "ad",
                    ..
                })
                .await?;
                Ok(created)
            }
        }
    }
}
