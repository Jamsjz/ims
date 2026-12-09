use laravel::inertia::{self, Page, props};
use laravel::model::create;
use laravel::prelude::*;

use crate::models::Category;

pub async fn index() -> laravel::Result<Page> {
    let categories = Category::query().order_by(Category::name.asc()).get().await?;
    Ok(inertia::render("Inventory/Index", props! { categories }))
}

#[laravel::input(fills = Category)]
#[validate(authenticated)]
pub struct CategoryInput {
    #[validate(required, max_length(120), unique(Category::name))]
    pub name: String,
}

pub async fn store(Valid(form): Valid<CategoryInput>) -> laravel::Result<Redirect> {
    create!(Category { name: &form.name }).await?;
    crate::support::toast::success("Category created")?;
    Ok(Redirect::back())
}

pub async fn destroy(Params(id): Params<u64>) -> laravel::Result<Redirect> {
    let cat = Category::find_or_fail(id).await?;
    cat.delete().await?;
    crate::support::toast::success("Category deleted")?;
    Ok(Redirect::back())
}
