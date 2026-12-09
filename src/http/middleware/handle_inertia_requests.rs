use laravel::inertia::{self, Props, props};
use laravel::prelude::*;

use crate::models::{Setting, User};

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let user: Option<User> = request.user().await?;
        let setting = Setting::current().await.ok();
        let low_stock_count: i64 = match &setting {
            Some(s) => crate::models::Product::query()
                .filter(
                    crate::models::Product::archived_at.is_null()
                        & crate::models::Product::stock.le(s.low_stock_default),
                )
                .count()
                .await
                .unwrap_or(0) as i64,
            None => 0,
        };
        Ok(props! {
            name => laravel::config().app.name.clone(),
            status => request.session().ok().and_then(|session| session.get::<String>("status")),
            authUser => user.map(|u| serde_json::json!({ "id": u.id, "username": u.username })),
            lowStockCount => low_stock_count,
            setting => setting.map(|s| serde_json::json!({
                "store_name": s.store_name,
                "address": s.address,
                "phone": s.phone,
                "pan_vat": s.pan_vat,
                "invoice_prefix": s.invoice_prefix,
                "receipt_size": s.receipt_size,
                "show_tax_breakdown": s.show_tax_breakdown,
                "flat_tax_discountable": s.flat_tax_discountable,
                "has_kiosk_pin": s.kiosk_pin_hash.is_some(),
                "kiosk_timeout_minutes": s.kiosk_timeout_minutes,
                "low_stock_default": s.low_stock_default,
                "date_format": s.date_format,
            })),
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}
