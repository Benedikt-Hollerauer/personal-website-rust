#![allow(clippy::missing_errors_doc)]
#![allow(clippy::unnecessary_struct_initialization)]
#![allow(clippy::unused_async)]
use loco_rs::prelude::*;
use crate::controllers::files::upload_path;
use crate::models::_entities::resources::{Entity as Resources, ActiveModel};
use crate::models::users;
use sea_orm::{ActiveModelTrait, Set, ColumnTrait, QueryOrder};
use serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize, Serialize)]
pub struct CreateResourceParams {
    pub title: String,
    pub description: String,
    pub resource_url: String,
    pub active: Option<bool>,
    pub order: Option<i32>,
    pub original_filename: Option<String>,
}

#[derive(Debug, Deserialize, Serialize)]
pub struct UpdateResourceParams {
    pub title: Option<String>,
    pub description: Option<String>,
    pub resource_url: Option<String>,
    pub active: Option<bool>,
    pub order: Option<i32>,
    pub original_filename: Option<String>,
}

#[debug_handler]
pub async fn list(State(ctx): State<AppContext>) -> Result<Response> {
    let items = Resources::find()
        .order_by_asc(crate::models::_entities::resources::Column::Order)
        .all(&ctx.db)
        .await?;
    format::json(items)
}

#[debug_handler]
pub async fn get_active(State(ctx): State<AppContext>) -> Result<Response> {
    let items = Resources::find()
        .filter(crate::models::_entities::resources::Column::Active.eq(true))
        .order_by_asc(crate::models::_entities::resources::Column::Order)
        .all(&ctx.db)
        .await?;
    format::json(items)
}

#[debug_handler]
pub async fn create(
    _auth: auth::JWTWithUser<users::Model>,
    State(ctx): State<AppContext>,
    Json(params): Json<CreateResourceParams>,
) -> Result<Response> {
    let new_item = ActiveModel {
        title: Set(params.title),
        description: Set(params.description),
        resource_url: Set(params.resource_url),
        active: Set(params.active.unwrap_or(true)),
        order: Set(params.order.unwrap_or(0)),
        original_filename: Set(params.original_filename),
        ..Default::default()
    };

    let item = new_item.insert(&ctx.db).await?;
    format::json(item)
}

#[debug_handler]
pub async fn get_item(
    State(ctx): State<AppContext>,
    Path(id): Path<i32>,
) -> Result<Response> {
    let item = Resources::find_by_id(id)
        .one(&ctx.db)
        .await?
        .ok_or_else(|| Error::NotFound)?;
    format::json(item)
}

#[debug_handler]
pub async fn update_item(
    _auth: auth::JWTWithUser<users::Model>,
    State(ctx): State<AppContext>,
    Path(id): Path<i32>,
    Json(params): Json<UpdateResourceParams>,
) -> Result<Response> {
    let item = Resources::find_by_id(id)
        .one(&ctx.db)
        .await?
        .ok_or_else(|| Error::NotFound)?;

    let mut active_model = item.into_active_model();
    
    if let Some(title) = params.title {
        active_model.title = Set(title);
    }
    if let Some(description) = params.description {
        active_model.description = Set(description);
    }
    if let Some(resource_url) = params.resource_url {
        active_model.resource_url = Set(resource_url);
    }
    if let Some(active) = params.active {
        active_model.active = Set(active);
    }
    if let Some(order) = params.order {
        active_model.order = Set(order);
    }
    if let Some(original_filename) = params.original_filename {
        active_model.original_filename = Set(Some(original_filename));
    }

    let updated_item = active_model.update(&ctx.db).await?;
    format::json(updated_item)
}

#[debug_handler]
pub async fn delete_item(
    _auth: auth::JWTWithUser<users::Model>,
    State(ctx): State<AppContext>,
    Path(id): Path<i32>,
) -> Result<Response> {
    let item = Resources::find_by_id(id)
        .one(&ctx.db)
        .await?
        .ok_or_else(|| Error::NotFound)?;

    if let Some(fs_path) = item
        .resource_url
        .strip_prefix("/api/files/")
        .and_then(|s| s.split_once('/'))
        .and_then(|(c, n)| upload_path(c, n))
    {
        let _ = tokio::fs::remove_file(fs_path).await;
    }

    item.into_active_model().delete(&ctx.db).await?;
    format::json(serde_json::json!({"success": true}))
}

pub fn routes() -> Routes {
    Routes::new()
        .add("/api/resources-public", get(get_active))
        .add("/api/resources", get(list))
        .add("/api/resources", post(create))
        .add("/api/resources/{id}", get(get_item))
        .add("/api/resources/{id}", patch(update_item))
        .add("/api/resources/{id}", delete(delete_item))
}
