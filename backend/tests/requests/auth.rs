use backend::{app::App, models::users};
use insta::{assert_debug_snapshot, with_settings};
use loco_rs::testing::prelude::*;
use rstest::rstest;
use sea_orm::EntityTrait;
use serial_test::serial;

use super::prepare_data;

// TODO: see how to dedup / extract this to app-local test utils
// not to framework, because that would require a runtime dep on insta
macro_rules! configure_insta {
    ($($expr:expr),*) => {
        let mut settings = insta::Settings::clone_current();
        settings.set_prepend_module_to_snapshot(false);
        settings.set_snapshot_suffix("auth_request");
        let _guard = settings.bind_to_scope();
    };
}

#[tokio::test]
#[serial]
async fn can_register() {
    configure_insta!();

    request::<App, _, _>(|request, ctx| async move {
        let email = "test@loco.com";
        let payload = serde_json::json!({
            "name": "loco",
            "email": email,
            "password": "12341234"
        });

        let response = request.post("/api/auth/register").json(&payload).await;
        assert_eq!(
            response.status_code(),
            200,
            "Register request should succeed"
        );
        let saved_user = users::Model::find_by_email(&ctx.db, email).await;

        with_settings!({
            filters => cleanup_user_model()
        }, {
            assert_debug_snapshot!(saved_user);
        });

        let deliveries = ctx.mailer.unwrap().deliveries();
        assert_eq!(deliveries.count, 0, "Register should not send email");
    })
    .await;
}

#[tokio::test]
#[serial]
async fn register_is_closed_once_a_user_exists() {
    request::<App, _, _>(|request, ctx| async move {
        prepare_data::init_user_login(&request, &ctx).await;

        let response = request
            .post("/api/auth/register")
            .json(&serde_json::json!({
                "name": "intruder",
                "email": "intruder@loco.com",
                "password": "12341234"
            }))
            .await;

        assert_eq!(response.status_code(), 401, "Second register should be rejected");
        assert!(users::Model::find_by_email(&ctx.db, "intruder@loco.com")
            .await
            .is_err());
    })
    .await;
}

#[tokio::test]
#[serial]
async fn writes_require_auth() {
    request::<App, _, _>(|request, _ctx| async move {
        let body = serde_json::json!({});
        for base in [
            "/api/projects",
            "/api/about-texts",
            "/api/skills",
            "/api/timeline",
            "/api/resources",
            "/api/testimonials",
        ] {
            let item = format!("{base}/1");
            assert_eq!(request.post(base).json(&body).await.status_code(), 401, "POST {base}");
            assert_eq!(request.patch(&item).json(&body).await.status_code(), 401, "PATCH {item}");
            assert_eq!(request.delete(&item).await.status_code(), 401, "DELETE {item}");
        }
        let upload = request.post("/api/upload?category=skills").await;
        assert_eq!(upload.status_code(), 401, "POST /api/upload");
    })
    .await;
}

#[tokio::test]
#[serial]
async fn token_of_deleted_user_is_rejected() {
    request::<App, _, _>(|request, ctx| async move {
        let token = prepare_data::init_user_login(&request, &ctx).await;
        let (auth_key, auth_value) = prepare_data::auth_header(&token);
        let body = serde_json::json!({"title": "x"});
        let before = request.post("/api/projects").add_header(auth_key.clone(), auth_value.clone()).json(&body).await;
        assert_eq!(before.status_code(), 200, "token works while the user exists");

        users::Entity::delete_many().exec(&ctx.db).await.unwrap();

        let after = request.post("/api/projects").add_header(auth_key, auth_value).json(&body).await;
        assert_eq!(after.status_code(), 401, "token of a deleted user must be rejected");
    })
    .await;
}

#[rstest]
#[case("login_with_valid_password", "12341234")]
#[case("login_with_invalid_password", "invalid-password")]
#[tokio::test]
#[serial]
async fn can_login(#[case] test_name: &str, #[case] password: &str) {
    configure_insta!();

    request::<App, _, _>(|request, _ctx| async move {
        let email = "test@loco.com";
        let register_payload = serde_json::json!({
            "name": "loco",
            "email": email,
            "password": "12341234"
        });

        //Creating a new user
        let register_response = request
            .post("/api/auth/register")
            .json(&register_payload)
            .await;

        assert_eq!(
            register_response.status_code(),
            200,
            "Register request should succeed"
        );

        let response = request
            .post("/api/auth/login")
            .json(&serde_json::json!({
                "email": email,
                "password": password
            }))
            .await;

        with_settings!({
            filters => cleanup_user_model()
        }, {
            assert_debug_snapshot!(test_name, (response.status_code(), response.text()));
        });
    })
    .await;
}

#[tokio::test]
#[serial]
async fn login_with_un_existing_email() {
    configure_insta!();

    request::<App, _, _>(|request, _ctx| async move {

        let login_response = request
            .post("/api/auth/login")
            .json(&serde_json::json!({
                "email": "un_existing@loco.rs",
                "password":  "1234"
            }))
            .await;

        assert_eq!(login_response.status_code(), 401, "Login request should return 401");
        login_response.assert_json(&serde_json::json!({"error": "unauthorized", "description": "You do not have permission to access this resource"}));
    })
    .await;
}

#[tokio::test]
#[serial]
async fn can_get_current_user() {
    configure_insta!();

    request::<App, _, _>(|request, ctx| async move {
        let token = prepare_data::init_user_login(&request, &ctx).await;

        let (auth_key, auth_value) = prepare_data::auth_header(&token);
        let response = request
            .get("/api/auth/current")
            .add_header(auth_key, auth_value)
            .await;

        assert_eq!(
            response.status_code(),
            200,
            "Current request should succeed"
        );

        with_settings!({
            filters => cleanup_user_model()
        }, {
            assert_debug_snapshot!((response.status_code(), response.text()));
        });
    })
    .await;
}
