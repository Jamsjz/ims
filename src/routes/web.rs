use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;

use crate::http::handlers::{auth, categories, dashboard, finance, pos, products, sales, settings, tax_schemas};

pub fn routes(route: &mut Router) {
    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", auth::show_login);
        route.post("/login", auth::login);
        route.get("/setup", auth::show_setup);
        route.post("/setup", auth::setup);
    });

    route.middleware(Authenticate).group(|route| {
        route.post("/logout", auth::logout);
        route.post("/kiosk/pin", auth::verify_kiosk_pin);

        route.get("/", dashboard::show);

        route.get("/inventory", products::index);
        route.get("/inventory/new", products::create);
        route.post("/inventory", products::store);
        route.get("/inventory/{id}", products::show);
        route.post("/inventory/{id}/update", products::update);
        route.post("/inventory/{id}/archive", products::destroy);
        route.post("/inventory/{id}/stock", products::adjust_stock);
        route.post("/inventory/{id}/low-stock", products::update_low_stock);

        route.post("/categories", categories::store);
        route.post("/categories/{id}/delete", categories::destroy);

        route.get("/tax-schemas", tax_schemas::index);
        route.get("/tax-schemas/new", tax_schemas::create);
        route.get("/tax-schemas/{id}", tax_schemas::show);
        route.post("/tax-schemas", tax_schemas::store);
        route.post("/tax-schemas/{id}/update", tax_schemas::update);
        route.post("/tax-schemas/{id}/delete", tax_schemas::destroy);

        route.get("/pos", pos::index);
        route.post("/pos/checkout", pos::checkout);

        route.get("/sales", sales::index);
        route.get("/sales/{id}", sales::show);
        route.post("/sales/{id}/refund", sales::refund);

        route.get("/finance", finance::index);
        route.get("/settings", settings::index);
        route.post("/settings", settings::update);
    });

    route.fallback(async || laravel::abort(404));
}
