use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppError {
    pub code: String,
    pub message: String,
    pub retryable: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IpcResult<T: Serialize = serde_json::Value> {
    pub success: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub data: Option<T>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<AppError>,
}

impl<T: Serialize> IpcResult<T> {
    pub fn ok(data: T) -> Self {
        Self {
            success: true,
            data: Some(data),
            error: None,
        }
    }

    /// 비즈니스 에러 응답 helper (Ok-Only). 예: features/app 의 app_ping 입력 검증.
    pub fn err(code: &str, message: impl Into<String>, retryable: bool) -> Self {
        Self {
            success: false,
            data: None,
            error: Some(AppError {
                code: code.to_string(),
                message: message.into(),
                retryable,
            }),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn ok_serializes_without_error_key() {
        let value = serde_json::to_value(IpcResult::ok(json!({ "x": 1 }))).unwrap();
        assert_eq!(value, json!({ "success": true, "data": { "x": 1 } }));
    }

    #[test]
    fn err_serializes_without_data_key() {
        let value =
            serde_json::to_value(IpcResult::<serde_json::Value>::err("ERROR_X", "실패", true))
                .unwrap();
        assert_eq!(
            value,
            json!({
                "success": false,
                "error": { "code": "ERROR_X", "message": "실패", "retryable": true }
            })
        );
    }
}
