pub fn success(message: &str) -> laravel::Result<()> {
    laravel::inertia::flash("toast", serde_json::json!({ "type": "success", "message": message }))
}

pub fn error(message: &str) -> laravel::Result<()> {
    laravel::inertia::flash("toast", serde_json::json!({ "type": "error", "message": message }))
}

#[allow(dead_code)]
pub fn info(message: &str) -> laravel::Result<()> {
    laravel::inertia::flash("toast", serde_json::json!({ "type": "info", "message": message }))
}
