use backend::app::App;
use loco_rs::testing::prelude::*;
use serial_test::serial;

use super::prepare_data;

// 3 MB is above Loco's global 2 MB body limit, so this only passes through the route's own limit.
#[tokio::test]
#[serial]
async fn upload_larger_than_global_limit_round_trips() {
    request::<App, _, _>(|request, ctx| async move {
        let token = prepare_data::init_user_login(&request, &ctx).await;
        let (auth_key, auth_value) = prepare_data::auth_header(&token);
        let data = vec![b'x'; 3 * 1024 * 1024];
        let boundary = "test-boundary";
        let mut body = format!(
            "--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"big.pdf\"\r\nContent-Type: application/pdf\r\n\r\n"
        )
        .into_bytes();
        body.extend(&data);
        body.extend(format!("\r\n--{boundary}--\r\n").as_bytes());

        let res = request
            .post("/api/upload?category=resources")
            .add_header(auth_key, auth_value)
            .content_type(&format!("multipart/form-data; boundary={boundary}"))
            .bytes(body.into())
            .await;
        assert_eq!(res.status_code(), 200, "{}", res.text());
        let json: serde_json::Value = serde_json::from_str(&res.text()).unwrap();
        let url = json["url"].as_str().expect("missing url").to_string();

        let served = request.get(&url).await;
        let path = format!("uploads/{}", url.strip_prefix("/api/files/").unwrap());
        tokio::fs::remove_file(&path).await.unwrap();
        assert_eq!(served.status_code(), 200);
        assert_eq!(served.as_bytes().len(), data.len());
    })
    .await;
}
