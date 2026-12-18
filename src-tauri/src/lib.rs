// e2e 의 WebDriver 서버는 인증 없이 웹뷰 스크립트를 실행한다 — 배포물에 넣을 수 없다.
// `dev` 는 tauri-build 가 정의하는 cfg 로 `tauri build`(--debug 포함, 번들 생성 경로)에서는 꺼진다.
// release 프로필과 `tauri build --debug` 를 모두 막고 `tauri dev`·cargo 테스트만 허용한다.
#[cfg(all(feature = "e2e", not(all(dev, debug_assertions))))]
compile_error!("`e2e` feature 는 `tauri dev`(debug) 에서만 쓸 수 있다 — release·`tauri build` 금지 (docs/e2e.md §2)");

mod features;
mod shared;

use tauri::{Manager, RunEvent, WindowEvent};

use crate::shared::runtime::lifecycle;
use crate::shared::store::state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // 데스크톱 전용 plugin(window-state 등)은 아래 e2e 와 같은 형태로
    // `#[cfg(desktop)] let builder = builder.plugin(...);` 처럼 분기해 추가한다.
    let builder = tauri::Builder::default();

    // AI 앱 확인용 내장 WebDriver 서버 (`pnpm dev:e2e`, docs/e2e.md)
    #[cfg(feature = "e2e")]
    let builder = builder.plugin(tauri_plugin_wdio_webdriver::init_with_port(
        // plugin 의 init() 은 TAURI_WEBDRIVER_PORT 가 없으면 서버를 열지 않는다 — dev:e2e 는 기본 포트로 연다
        std::env::var(tauri_plugin_wdio_webdriver::PORT_ENV_VAR)
            .ok()
            .and_then(|v| v.parse().ok())
            .unwrap_or(4445),
    ));

    let app = builder
        .plugin(tauri_plugin_log::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            features::app::commands::app_ping,
            // 새 도메인 command 추가 시 여기에 등록
        ])
        .setup(|app| {
            lifecycle::run_boot(app).map_err(|e| format!("[{:?}] {}", e.stage, e.message))?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { .. } = event {
                let app = window.app_handle();
                if let Some(state) = app.try_state::<AppState>() {
                    state.teardown.fire(app);
                }
            }
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(|app_handle, event| {
        if let RunEvent::Exit = event {
            if let Some(state) = app_handle.try_state::<AppState>() {
                state.teardown.fire(app_handle);
            }
        }
    });
}
