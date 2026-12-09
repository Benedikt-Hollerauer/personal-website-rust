use async_trait::async_trait;
use loco_rs::{
    app::{AppContext, Hooks},
    bgworker::Queue,
    boot::{create_app, BootResult, StartMode},
    config::Config,
    controller::AppRoutes,
    db::truncate_table,
    environment::Environment,
    task::Tasks,
    Error, Result,
};
use migration::Migrator;
use std::path::Path;

use crate::{
    controllers,
    models::_entities::{about_texts, projects, resources, skills, testimonials, timelines, users},
};

pub struct App;
#[async_trait]
impl Hooks for App {
    fn app_name() -> &'static str {
        env!("CARGO_CRATE_NAME")
    }

    fn app_version() -> String {
        format!(
            "{} ({})",
            env!("CARGO_PKG_VERSION"),
            option_env!("BUILD_SHA")
                .or(option_env!("GITHUB_SHA"))
                .unwrap_or("dev")
        )
    }

    async fn boot(
        mode: StartMode,
        environment: &Environment,
        config: Config,
    ) -> Result<BootResult> {
        create_app::<Self, Migrator>(mode, environment, config).await
    }

    // Whoever knows the JWT secret can mint admin tokens, so refuse a weak or placeholder one.
    async fn after_context(ctx: AppContext) -> Result<AppContext> {
        if ctx.environment == Environment::Production {
            let secret = &ctx.config.get_jwt_config()?.secret;
            if secret.chars().count() < 32 || secret.starts_with("change_me") {
                return Err(Error::string(
                    "JWT_SECRET must be a random value of at least 32 characters, not the \
                     .env.example placeholder (e.g. `openssl rand -hex 32`)",
                ));
            }
        }
        Ok(ctx)
    }

    fn routes(_ctx: &AppContext) -> AppRoutes {
        AppRoutes::with_default_routes() // controller routes below
            .add_route(controllers::contact::routes())
            .add_route(controllers::about_texts::routes())
            .add_route(controllers::auth::routes())
            .add_route(controllers::projects::routes())
            .add_route(controllers::resources::routes())
            .add_route(controllers::skills::routes())
            .add_route(controllers::testimonials::routes())
            .add_route(controllers::timeline::routes())
            .add_route(controllers::files::routes())
    }
    async fn connect_workers(_ctx: &AppContext, _queue: &Queue) -> Result<()> {
        Ok(())
    }

    #[allow(unused_variables)]
    fn register_tasks(tasks: &mut Tasks) {
        // tasks-inject (do not remove)
    }
    async fn truncate(ctx: &AppContext) -> Result<()> {
        truncate_table(&ctx.db, about_texts::Entity).await?;
        truncate_table(&ctx.db, projects::Entity).await?;
        truncate_table(&ctx.db, resources::Entity).await?;
        truncate_table(&ctx.db, skills::Entity).await?;
        truncate_table(&ctx.db, testimonials::Entity).await?;
        truncate_table(&ctx.db, timelines::Entity).await?;
        truncate_table(&ctx.db, users::Entity).await?;
        Ok(())
    }
    async fn seed(_ctx: &AppContext, _base: &Path) -> Result<()> {
        Ok(())
    }
}