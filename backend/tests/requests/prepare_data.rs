use axum::http::{HeaderName, HeaderValue};
use backend::{models::users, views::auth::LoginResponse};
use loco_rs::{app::AppContext, TestServer};

const USER_EMAIL: &str = "test@loco.com";
const USER_PASSWORD: &str = "1234";

/// Creates the test user directly in the DB, logs in and returns the JWT.
pub async fn init_user_login(request: &TestServer, ctx: &AppContext) -> String {
    users::Model::create_with_password(
        &ctx.db,
        &users::RegisterParams {
            name: "loco".to_string(),
            email: USER_EMAIL.to_string(),
            password: USER_PASSWORD.to_string(),
        },
    )
    .await
    .unwrap();

    let response = request
        .post("/api/auth/login")
        .json(&serde_json::json!({
            "email": USER_EMAIL,
            "password": USER_PASSWORD
        }))
        .await;

    let login_response: LoginResponse = serde_json::from_str(&response.text()).unwrap();
    login_response.token
}

pub fn auth_header(token: &str) -> (HeaderName, HeaderValue) {
    let auth_header_value = HeaderValue::from_str(&format!("Bearer {}", token)).unwrap();

    (HeaderName::from_static("authorization"), auth_header_value)
}
