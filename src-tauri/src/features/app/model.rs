use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PingRequest {
    pub note: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PingInfo {
    pub message: String,
    pub echoed_note: Option<String>,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ping_info_serializes_with_camel_case_keys() {
        let value = serde_json::to_value(PingInfo {
            message: "pong".to_string(),
            echoed_note: Some("hi".to_string()),
        })
        .unwrap();
        assert_eq!(
            value,
            serde_json::json!({ "message": "pong", "echoedNote": "hi" })
        );
    }
}
