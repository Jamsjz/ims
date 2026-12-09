use laravel::auth::Auth;
use laravel::hash::{self, Password};
use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::models::{Setting, User};

#[laravel::auth::page(login)]
pub async fn show_login() -> Page {
    inertia::render("Auth/Login", props! {})
}

#[laravel::input]
#[validate(anyone)]
pub struct LoginInput {
    #[transform(lowercase)]
    #[validate(required, max_length(255))]
    pub username: String,
    #[validate(required)]
    pub password: Password,
}

pub async fn login(auth: Auth<User>, Valid(form): Valid<LoginInput>) -> laravel::Result<Redirect> {
    auth.attempt(&form.username, &form.password).await?;
    crate::support::toast::success("Welcome back")?;
    Ok(Redirect::intended(crate::http::handlers::dashboard::show, ()))
}

pub async fn logout(auth: Auth<User>, inertia: laravel::inertia::Inertia) -> laravel::Result<Redirect> {
    auth.logout().await?;
    inertia.clear_history();
    crate::support::toast::success("Signed out")?;
    Ok(Redirect::to("/login"))
}

pub async fn show_setup() -> laravel::Result<Page> {
    let exists = User::query().exists().await?;
    if exists {
        return Ok(inertia::render("Auth/Login", props! {}));
    }
    Ok(inertia::render("Auth/Setup", props! {}))
}

#[laravel::input]
#[validate(anyone)]
pub struct SetupInput {
    #[validate(required, max_length(255))]
    pub store_name: String,
    #[validate(required, max_length(100))]
    pub username: String,
    #[validate(required, password, confirmed)]
    pub password: Password,
    #[serde(default)]
    pub kiosk_pin: String,
}

pub async fn setup(auth: Auth<User>, Valid(form): Valid<SetupInput>) -> laravel::Result<Redirect> {
    let exists = User::query().exists().await?;
    if exists {
        return Ok(Redirect::to("/login"));
    }
    let user = create!(User {
        username: &form.username,
        password: &form.password,
    })
    .await?;

    let pin_hash = if form.kiosk_pin.trim().is_empty() {
        None
    } else {
        Some(hash::make(form.kiosk_pin.trim()).await?.into_string())
    };
    if !Setting::query().exists().await? {
        create!(Setting {
            store_name: &form.store_name,
            address: "",
            phone: "",
            pan_vat: "",
            invoice_prefix: "INV",
            receipt_size: 80,
            show_tax_breakdown: true,
            flat_tax_discountable: false,
            kiosk_pin_hash: pin_hash,
            kiosk_timeout_minutes: 5,
            low_stock_default: 5,
            date_format: "ad",
            ..
        })
        .await?;
    }
    auth.login(&user).await?;
    crate::support::toast::success("Store set up — welcome!")?;
    Ok(redirect!(crate::http::handlers::dashboard::show))
}

#[laravel::input]
#[validate(authenticated)]
pub struct PinInput {
    #[validate(required, max_length(32))]
    pub pin: String,
}

pub async fn verify_kiosk_pin(Valid(form): Valid<PinInput>) -> laravel::Result<Json<serde_json::Value>> {
    let setting = Setting::current().await?;
    let ok = match &setting.kiosk_pin_hash {
        Some(hash) => hash::check(&form.pin, hash).await,
        None => true,
    };
    Ok(Json(serde_json::json!({ "ok": ok })))
}
