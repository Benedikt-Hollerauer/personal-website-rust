use axum::extract::{DefaultBodyLimit, Multipart, Path, Query};
use crate::models::users;
use loco_rs::prelude::*;
use mime_guess::MimeGuess;
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use uuid::Uuid;

#[derive(Debug, Deserialize)]
pub struct ServeQuery {
    pub name: Option<String>,
}

const UPLOAD_BASE: &str = "uploads";

/// `uploads/<category>/<name>`, or `None` if either part is not a plain upload name.
pub fn upload_path(category: &str, name: &str) -> Option<PathBuf> {
    let safe_name = !name.is_empty()
        && !name.starts_with('.')
        && name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.'));
    (matches!(category, "skills" | "resources") && safe_name)
        .then(|| PathBuf::from(UPLOAD_BASE).join(category).join(name))
}

// Simple query parameter struct for upload endpoint
#[derive(Debug, Deserialize)]
pub struct UploadQuery {
    pub category: String,
}

// Response when a file is successfully uploaded
#[derive(Debug, Serialize)]
struct UploadResponse {
    url: String,
}

// -----------------------------------------------------------------------------
// POST /api/upload?category=foo
// Accepts a multipart/form-data request containing a field named `file`.
// Writes the file to `uploads/<category>/<random-filename>` and returns a URL
// that can later be used to retrieve it via GET /api/files/<category>/<name>.
// -----------------------------------------------------------------------------
#[debug_handler]
pub async fn upload(
    _auth: auth::JWTWithUser<users::Model>,
    State(_ctx): State<AppContext>,
    Query(query): Query<UploadQuery>,
    mut multipart: Multipart,
) -> Result<Response> {
    let mut saved_url: Option<String> = None;

    while let Some(field) = multipart
        .next_field()
        .await
        .map_err(|e| Error::BadRequest(e.to_string()))?
    {
        // take ownership of the field name so we don't hold a borrow when
        // later calling `bytes()` which requires a mutable borrow.
        if let Some(name) = field.name().map(|s| s.to_string()) {
            if name != "file" {
                continue;
            }
        }
        let file_name = field
            .file_name()
            .map(|s| s.to_string())
            .unwrap_or_else(|| "unnamed".to_string());
        let data = field
            .bytes()
            .await
            .map_err(|e| Error::BadRequest(e.to_string()))?;

        // determine extension from original filename, kept only if alphanumeric
        let ext = std::path::Path::new(&file_name)
            .extension()
            .and_then(|e| e.to_str())
            .filter(|e| e.chars().all(|c| c.is_ascii_alphanumeric()))
            .unwrap_or("");

        let unique = if ext.is_empty() {
            Uuid::new_v4().to_string()
        } else {
            format!("{}.{ext}", Uuid::new_v4())
        };

        let dest_path = upload_path(&query.category, &unique)
            .ok_or_else(|| Error::BadRequest("invalid category".to_string()))?;
        if let Some(dir) = dest_path.parent() {
            tokio::fs::create_dir_all(dir).await?;
        }

        tokio::fs::write(&dest_path, &data).await?;

        saved_url = Some(format!("/api/files/{}/{}", query.category, unique));
        break; // only first file considered
    }

    // if we found a URL, send it; otherwise return an error response
    if let Some(url) = saved_url {
        return format::json(UploadResponse { url });
    }
    Err(Error::BadRequest("no file provided".to_string()))
}

// -----------------------------------------------------------------------------
// GET /api/files/:category/:filename
// Reads a file from disk and returns it with a guessed Content-Type.
// -----------------------------------------------------------------------------
#[debug_handler]
pub async fn serve_file(
    State(_ctx): State<AppContext>,
    Path((category, filename)): Path<(String, String)>,
    Query(query): Query<ServeQuery>,
) -> Result<Response> {
    let path = upload_path(&category, &filename).ok_or(Error::NotFound)?;

    if !path.exists() {
        return Err(Error::NotFound);
    }

    let body = tokio::fs::read(&path).await?;
    let mime = MimeGuess::from_path(&filename).first_or_octet_stream();

    // Use the ?name= query param as the download filename if provided and safe,
    // otherwise fall back to the on-disk filename (which is a UUID).
    let download_name = query
        .name
        .filter(|n| !n.is_empty() && !n.contains(['/', '\\', '\0']))
        .unwrap_or_else(|| filename.clone())
        .replace('"', "");

    let disposition = format!("attachment; filename=\"{}\"", download_name);
    let disposition_header = disposition
        .parse()
        .unwrap_or_else(|_| "attachment".parse().unwrap());

    let mut resp = Response::new(body.into());
    resp.headers_mut()
        .insert(axum::http::header::CONTENT_TYPE, mime.as_ref().parse().unwrap());
    resp.headers_mut()
        .insert(axum::http::header::CONTENT_DISPOSITION, disposition_header);
    Ok(resp)
}

pub fn routes() -> Routes {
    Routes::new()
        .add(
            "/api/upload",
            // matches nginx client_max_body_size 50m; other routes keep Loco's 2 MB default
            post(upload).layer(DefaultBodyLimit::max(50 * 1024 * 1024)),
        )
        .add(
            "/api/files/{category}/{filename}",
            get(serve_file),
        )
}

#[cfg(test)]
mod tests {
    use super::upload_path;
    use std::path::PathBuf;

    #[test]
    fn upload_path_only_accepts_plain_names() {
        assert_eq!(
            upload_path("skills", "a1-b_c.png"),
            Some(PathBuf::from("uploads").join("skills").join("a1-b_c.png"))
        );
        assert!(upload_path("resources", "0b1c-uuid.pdf").is_some());
        for (category, name) in [
            ("skills", ".."),
            ("skills", ".env"),
            ("skills", "a/b"),
            ("skills", "a\\b"),
            ("skills", ""),
            ("skills", "../x"),
            ("skills", "/etc/passwd"),
            ("resources", "a b.pdf"),
            ("other", "a.png"),
            ("..", "a.png"),
            ("", "a.png"),
        ] {
            assert_eq!(upload_path(category, name), None, "{category:?}/{name:?}");
        }
    }
}
