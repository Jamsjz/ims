use laravel::hash;
use laravel::inertia::{self, Page, props};
use laravel::model::update;
use laravel::prelude::*;

use crate::models::Setting;

pub async fn index() -> laravel::Result<Page> {
    let setting = Setting::current().await?;
    Ok(inertia::render("Settings/Index", props! { setting }))
}

#[laravel::input]
#[validate(authenticated)]
pub struct SettingsInput {
    #[validate(required, max_length(255))]
    pub store_name: String,
    #[serde(default)]
    pub address: Option<String>,
    #[serde(default)]
    pub phone: Option<String>,
    #[serde(default)]
    pub pan_vat: Option<String>,
    #[validate(max_length(20))]
    pub invoice_prefix: String,
    #[validate(min_value(40), max_value(210))]
    pub receipt_size: i64,
    pub show_tax_breakdown: bool,
    pub flat_tax_discountable: bool,
    #[serde(default)]
    pub kiosk_pin: Option<String>,
    #[validate(min_value(0), max_value(120))]
    pub kiosk_timeout_minutes: i64,
    #[validate(min_value(0))]
    pub low_stock_default: i64,
    #[validate(one_of("ad", "bs"))]
    pub date_format: String,
}

pub async fn update(Valid(form): Valid<SettingsInput>) -> laravel::Result<Redirect> {
    let mut setting = Setting::current().await?;
    if setting.id == 0 {
        return Ok(Redirect::back());
    }
    let pin = form.kiosk_pin.as_deref().unwrap_or("").trim();
    let pin_hash = if pin.is_empty() {
        setting.kiosk_pin_hash.clone()
    } else {
        Some(hash::make(pin).await?.into_string())
    };
    update!(setting {
        store_name: &form.store_name,
        address: form.address.as_deref().unwrap_or(""),
        phone: form.phone.as_deref().unwrap_or(""),
        pan_vat: form.pan_vat.as_deref().unwrap_or(""),
        invoice_prefix: &form.invoice_prefix,
        receipt_size: form.receipt_size,
        show_tax_breakdown: form.show_tax_breakdown,
        flat_tax_discountable: form.flat_tax_discountable,
        kiosk_pin_hash: &pin_hash,
        kiosk_timeout_minutes: form.kiosk_timeout_minutes,
        low_stock_default: form.low_stock_default,
        date_format: &form.date_format,
    })
    .await?;
    crate::support::toast::success("Settings saved")?;
    Ok(Redirect::back())
}
