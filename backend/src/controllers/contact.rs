#![allow(clippy::missing_errors_doc)]
#![allow(clippy::unnecessary_struct_initialization)]
#![allow(clippy::unused_async)]
use loco_rs::prelude::*;
use serde::Deserialize;
use crate::mailers::contact::Contact;

const RECAPTCHA_ACTION: &str = "contact_form_submit";
const DEFAULT_RECAPTCHA_MIN_SCORE: f64 = 0.5;

#[derive(Deserialize)]
pub struct ContactParams {
    pub name: String,
    pub email: String,
    pub message: String,
    #[serde(rename = "captchaToken")]
    pub captcha_token: String,
}

#[derive(Debug, Deserialize)]
struct RecaptchaVerifyResponse {
    success: bool,
    #[serde(default)]
    score: Option<f64>,
    #[serde(default)]
    action: Option<String>,
    #[serde(default)]
    #[serde(rename = "error-codes")]
    error_codes: Option<Vec<String>>,
}

fn recaptcha_secret_key() -> Option<String> {
    std::env::var("RECAPTCHA_SECRET_KEY")
        .ok()
        .filter(|value| !value.trim().is_empty())
}

fn recaptcha_min_score() -> f64 {
    std::env::var("RECAPTCHA_MIN_SCORE")
        .ok()
        .and_then(|value| value.parse::<f64>().ok())
        .unwrap_or(DEFAULT_RECAPTCHA_MIN_SCORE)
}

async fn verify_recaptcha(secret: &str, token: &str) -> Result<RecaptchaVerifyResponse> {
    let client = reqwest::Client::new();

    let sent = client
        .post("https://www.google.com/recaptcha/api/siteverify")
        .form(&[("secret", secret), ("response", token)])
        .send()
        .await
        .map_err(Error::wrap)?;

    let ok = sent.error_for_status().map_err(Error::wrap)?;

    let parsed = ok
        .json::<RecaptchaVerifyResponse>()
        .await
        .map_err(Error::wrap)?;

    Ok(parsed)
}

#[debug_handler]
pub async fn send(State(ctx): State<AppContext>, Json(params): Json<ContactParams>) -> Result<Response> {
    if params.captcha_token.trim().is_empty() {
        return bad_request("missing captcha token");
    }

    let Some(secret) = recaptcha_secret_key() else {
        return bad_request("missing RECAPTCHA_SECRET_KEY");
    };

    let verify = verify_recaptcha(&secret, &params.captcha_token).await?;
    if !verify.success {
        tracing::warn!(?verify.error_codes, "recaptcha verification failed");
        return bad_request("captcha verification failed");
    }

    let min_score = recaptcha_min_score();
    let score = verify.score.unwrap_or_default();
    if score < min_score {
        tracing::warn!(score, min_score, "recaptcha score below threshold");
        return bad_request("captcha verification failed");
    }

    if verify.action.as_deref() != Some(RECAPTCHA_ACTION) {
        tracing::warn!(action = ?verify.action, "recaptcha action mismatch");
        return bad_request("captcha verification failed");
    }

    tracing::info!(score, action = ?verify.action, min_score, "recaptcha verification passed");

    Contact::send_contact(&ctx, &params.name, &params.email, &params.message).await?;

    if let Err(err) = Contact::send_autoreply(&ctx, &params.email).await {
        tracing::warn!(?err, "autoreply failed — contact notification was sent");
    }

    format::json(())
}

pub fn routes() -> Routes {
    Routes::new()
        .prefix("api/contact/")
        .add("/", post(send))
}
