# E2E — 실제 앱 확인 (내장 WebDriver)

개발 버전 앱(`tauri dev`, HMR)을 띄운 채 W3C WebDriver HTTP API 로 화면을 조작·확인한다. AI 에이전트가 변경을 실제 앱에서 확인하는 표준 경로이며(`AGENTS.md` 4단계 검토), 사람이 스크립트로 재현 절차를 돌릴 때도 같은 통로를 쓴다.

앱 안에 WebDriver 서버(`tauri-plugin-wdio-webdriver`)를 넣는 방식이라 웹뷰 엔진과 무관하다(Windows WebView2 · macOS WKWebView · Linux WebKitGTK). CDP(`--remote-debugging-port`)처럼 엔진별 디버그 포트에 기대지 않으며, 에디터 디버거 attach 설정도 두지 않는다.

> 단위·컴포넌트 테스트(`pnpm test`, `cargo test`)를 대체하지 않는다. 회귀는 테스트로 지키고, 이 경로는 "실제 앱에서 그렇게 보이고 동작하는가" 를 확인한다 ([`coding-rules.md`](coding-rules.md) §14).

---

## 1. 실행

```bash
pnpm dev:e2e    # = tauri dev --features e2e --config src-tauri/tauri.e2e.conf.json
```

- 동작은 `pnpm tauri dev` 와 같다(Vite dev 서버 + HMR, `import.meta.env.DEV`). 차이는 WebDriver 서버가 열리는 것과 데이터 폴더가 분리되는 것뿐이다.
- 준비 확인: `http://127.0.0.1:4445/status` 가 `"ready": true` 를 반환하면 서버가 떴다. 화면 렌더와 첫 IPC 응답은 그보다 늦을 수 있으므로 **조작 전 대상 요소가 나타날 때까지 기다린다**.
- 포트 변경: `TAURI_WEBDRIVER_PORT=<포트> pnpm dev:e2e` (미지정 시 `4445`). 숫자 포트가 아닌 값이면 경고 없이 `4445` 로 열리므로, 포트를 나눌 때는 `/status` 로 실제 포트를 확인한다.
- 종료: 창을 정상 종료한다(Windows `taskkill /PID <pid>` — `/F` 없이 / macOS·Linux 창 닫기). 확인이 끝나면 바로 종료한다(§4).
- 평소 `pnpm tauri dev` 에는 플러그인이 컴파일되지 않으므로 서버가 없다.

---

## 2. 구성

네 요소가 한 묶음이다. 하나라도 빠지면 운영 빌드 유입 차단 또는 데이터 분리가 깨진다.

| 요소                            | 내용                                                                                                   |
| :------------------------------ | :----------------------------------------------------------------------------------------------------- |
| `src-tauri/Cargo.toml`          | `tauri-plugin-wdio-webdriver` 를 **optional** 의존성으로 두고 `[features] e2e = ["dep:..."]` 로만 켠다 |
| `src-tauri/src/lib.rs`          | 파일 상단 `compile_error!` 게이트 + Builder 에 `#[cfg(feature = "e2e")]` 일 때만 plugin 등록           |
| `src-tauri/tauri.e2e.conf.json` | `identifier` 만 `<본 identifier>.e2e` 로 덮는 `--config` overlay                                       |
| `package.json` `dev:e2e`        | `tauri dev --features e2e --config src-tauri/tauri.e2e.conf.json`                                      |

**왜 이렇게 하는가**

- **optional 의존성 + feature**: feature 를 켜지 않은 빌드에는 crate 자체가 컴파일되지 않는다. Tauri·플러그인 문서의 `[target.'cfg(debug_assertions)'.dependencies]` 예시는 쓰지 않는다 — Cargo 는 target 테이블의 `debug_assertions` 를 의존성 선택에 쓰지 않아 release 그래프에도 남고, 모든 debug 실행에서 서버가 열린다.
- **`compile_error!` 게이트**: `#[cfg(all(feature = "e2e", not(all(dev, debug_assertions))))]`. `dev` 는 tauri-build 가 정의하는 cfg alias 로, `tauri build` 경로(`custom-protocol` 활성)에서는 `--debug` 여도 꺼진다. 그래서 release 프로필과 `tauri build --debug`(설치본 생성 경로)가 모두 실패하고, `tauri dev` 와 `cargo clippy`/`cargo test`(debug)만 허용된다. `debug_assertions` 만으로는 `tauri build --debug --features e2e` 설치본을 막지 못한다.
- **`init_with_port`**: 플러그인 2.x 의 `init()` 은 `TAURI_WEBDRIVER_PORT` 가 없으면 서버를 열지 않는다(`@wdio/tauri-service` 가 테스트 실행 시 지정하는 방식). `dev:e2e` 한 줄로 열리게 `lib.rs` 가 env 값 또는 기본 `4445` 로 `init_with_port` 를 호출한다. 이미 feature 게이트 안이라 추가 개방 경로는 생기지 않는다.
- **identifier overlay**: 설정·세션·DB·WebView 데이터(`%APPDATA%`·`%LOCALAPPDATA%`, macOS `~/Library/Application Support`, Linux `~/.local/share` 등 아래 `<identifier>.e2e`)가 개발 앱과 섞이지 않는다. 처음 실행은 빈 상태다. `tauri.conf.json`·`capabilities/`·CSP 는 바꾸지 않는다.

---

## 3. 조작 (W3C WebDriver HTTP)

| 목적             | 요청                                                                                                             |
| :--------------- | :--------------------------------------------------------------------------------------------------------------- |
| 세션 시작 / 종료 | `POST /session` (`{"capabilities":{"alwaysMatch":{}}}`) / `DELETE /session/{id}`                                 |
| 요소 찾기        | `POST /session/{id}/element` (`using`: `css selector` · `xpath`) → 응답 키 `element-6066-11e4-a52e-4f735466cecf` |
| 클릭 / 입력      | `POST .../element/{el}/click` / `POST .../element/{el}/value` (`{"text":"..."}`)                                 |
| 상태 확인        | `POST /session/{id}/execute/sync` (`{"script":"return ...","args":[]}`)                                          |
| 화면 캡처        | `GET /session/{id}/screenshot` (base64 PNG)                                                                      |

- 클라이언트는 Node 내장 `fetch` 로 충분하다(추가 패키지 불필요). 스크립트는 저장소 밖(임시 폴더)에 두고 실행한다.
- 셀렉터는 `data-testid` 를 쓴다([`coding-rules.md`](coding-rules.md) §12 data-testid). 화면 문구·Tailwind 클래스에 기대지 않는다.
- 조작은 W3C 요소 API 로 하고, `execute` 는 상태 확인·데이터 준비에만 쓴다. 키·포인터 입력은 JS 합성 이벤트(`isTrusted=false`)다.
- 페이지 새로고침(HMR 전체 리로드 포함) 후에도 세션이 유지된다. Rust 변경으로 앱이 재시작되면 세션을 새로 만든다.
- 페이지 CSP 와 무관하게 동작한다(WebView2 `ExecuteScript` 등 엔진 API 사용).

최소 예시 — 뼈대의 `PingPanel` 확인:

```js
const B = "http://127.0.0.1:4445";
const EL = "element-6066-11e4-a52e-4f735466cecf";
const call = async (method, path, body) =>
  (
    await fetch(B + path, {
      method,
      headers: { "content-type": "application/json" },
      body: body && JSON.stringify(body),
    })
  ).json();

const { sessionId: sid } = (await call("POST", "/session", { capabilities: { alwaysMatch: {} } }))
  .value;
const find = async (sel) =>
  (await call("POST", `/session/${sid}/element`, { using: "css selector", value: sel })).value[EL];

await call(
  "POST",
  `/session/${sid}/element/${await find('[data-testid="ping-note-input"]')}/value`,
  {
    text: "hello",
  },
);
await call(
  "POST",
  `/session/${sid}/element/${await find('[data-testid="ping-button"]')}/click`,
  {},
);
// 결과는 비동기로 렌더된다 — 필요하면 짧게 재시도한다
const { value } = await call("POST", `/session/${sid}/execute/sync`, {
  script: "return document.querySelector('[data-testid=\"ping-result\"]')?.innerText ?? null",
  args: [],
});
console.log(value); // "message: pong\n\nechoedNote: hello"
await call("DELETE", `/session/${sid}`);
```

---

## 4. 보안 규칙

WebDriver 서버는 `127.0.0.1` 에만 열리지만 **인증이 없고**, 웹뷰 스크립트 실행으로 앱의 모든 IPC command 를 호출할 수 있다. 서버가 열린 바이너리는 같은 PC 의 임의 프로세스에 IPC 전체를 여는 것과 같다. 플러그인 2.x 는 `Origin` 헤더가 있는 요청(브라우저 페이지)과 loopback 이 아닌 `Host`(DNS rebinding)를 `403` 으로 거부하지만, 로컬 프로세스의 직접 요청은 막지 않는다.

**운영 빌드 유입 차단**

1. optional 의존성 — feature 없이 crate 미컴파일 (§2).
2. `compile_error!` — release 프로필과 `tauri build --debug` 모두 실패 (§2).
3. 배포 전 확인 — 아래 두 가지를 배포 절차에 넣는다.
   - `cargo tree --manifest-path src-tauri/Cargo.toml -e normal -i tauri-plugin-wdio-webdriver` 가 `did not match any packages` 로 실패해야 정상(기본 그래프에 없음).
   - release 앱 실행 상태에서 포트가 닫혀 있어야 정상 — Windows `Test-NetConnection 127.0.0.1 -Port 4445` (`TcpTestSucceeded : False`) / macOS·Linux `nc -z 127.0.0.1 4445` (실패).

**실행 중**

- `dev:e2e` 에서만 열린다. 실 계정·실 데이터·실 장치를 연결하지 않고 테스트용 계정·mock 데이터만 쓴다. 확인이 끝나면 바로 종료한다.
- `withGlobalTauri`, IPC mock 플러그인(`tauri-plugin-wdio`), capability 추가는 쓰지 않는다. 필요해지면 보안 영향을 검토한 뒤 도입한다(§6.3).

---

## 5. CI 를 구성할 때

신규 프로젝트는 CI 없이 시작한다(`README.md` "사용 방법"). CI 를 새로 구성하면 §4 차단 3번을 자동화하는 step 을 rust job 에 넣는다 — 스타터 유지보수 CI(`.github/workflows/ci.yml`)와 같은 형태다.

```yaml
- name: Check e2e plugin excluded from default build
  shell: bash
  run: |
    # 패키지가 없을 때만 "did not match any packages" 로 실패한다 — 다른 오류는 통과로 보지 않는다
    if out="$(cargo tree -e normal -i tauri-plugin-wdio-webdriver 2>&1)"; then
      echo "::error::tauri-plugin-wdio-webdriver is in the default dependency graph"
      echo "$out"
      exit 1
    fi
    if ! grep -q "did not match any packages" <<< "$out"; then
      echo "::error::cargo tree failed unexpectedly"
      echo "$out"
      exit 1
    fi
# 플러그인 갱신 시 컴파일 회귀 확인 (debug 프로필이라 compile_error! 에 걸리지 않는다)
- run: cargo clippy --all-targets --features e2e -- -D warnings
```

- CI 에서 앱을 띄워 E2E 를 돌리는 것은 이 가이드 범위 밖이다(§6.3).
- Dependabot PR 에 이 플러그인 갱신이 들어 있으면 병합 전에 §7 확인을 거친다. 다른 의존성과 묶여 와도 같다.

---

## 6. 신규 프로젝트 적용

### 6.1 시작 시 필수

- `tauri.e2e.conf.json` 의 `identifier` 를 본 identifier + `.e2e` 로 바꾼다. `pnpm rename-project` 가 함께 처리한다(`README.md` "사용 방법" 3단계). 본 identifier 와 다르면 데이터 분리가 의도대로 되지 않는다.

### 6.2 프로젝트 성격에 맞게 정할 것

| 항목               | 결정 내용                                                                                                                                          |
| :----------------- | :------------------------------------------------------------------------------------------------------------------------------------------------- |
| 테스트 데이터·계정 | `.e2e` 데이터 폴더는 빈 상태로 시작한다. 로그인·초기 설정이 필요한 앱은 debug 전용 테스트 계정, mock 서버·장치, 시드 절차 중 무엇을 쓸지 정해 둔다 |
| 외부 연동          | HTTP 서버·하드웨어 등 외부 연동이 있으면 e2e 실행 시 mock·스테이징만 쓰도록 한다(실 연동 금지, §4)                                                 |
| 포트               | 같은 PC 에서 여러 Tauri 프로젝트를 `dev:e2e` 로 띄우면 `4445` 가 겹친다. `TAURI_WEBDRIVER_PORT` 로 나누고, Vite `1420` 도 겹치면 함께 조정한다     |
| 플랫폼             | 대상 OS 에서 §1 실행·§3 예시가 동작하는지 1회 확인한다(§8)                                                                                         |
| 조작 절차 기록     | 반복 확인하는 화면 흐름(로그인 → 메뉴 진입 등)은 셀렉터와 함께 프로젝트 문서에 적어 둔다                                                           |

### 6.3 확장 경로 (필요할 때)

- **회귀 spec 묶음 무인 실행** — `@wdio/tauri-service` 로 미리 작성한 시나리오를 실행. 같은 `e2e` feature 게이트 위에 얹는다(서비스가 `TAURI_WEBDRIVER_PORT` 를 지정해 앱을 띄운다).
- **CI 에서 E2E 실행** — 위 spec 묶음을 CI 러너에서 돌린다. 데스크톱 세션·디스플레이가 필요하다.
- **IPC mock (`tauri-plugin-wdio`)** — Rust command 응답을 테스트에서 바꾼다. `withGlobalTauri`·capability·번들 변경이 필요하므로 보안 검토 후 도입한다.

### 6.4 쓰지 않을 때 (제거)

아래를 함께 지운다. 하나만 지우면 빌드가 깨지거나 게이트가 남는다.

- `src-tauri/Cargo.toml` 의 플러그인 의존성과 `e2e` feature
- `src-tauri/src/lib.rs` 의 `compile_error!` 게이트와 `#[cfg(feature = "e2e")]` plugin 등록
- `src-tauri/tauri.e2e.conf.json`, `package.json` 의 `dev:e2e`
- 이 문서와 `AGENTS.md`·`README.md`·`coding-rules.md` 의 링크

---

## 7. 플러그인 버전

- 현재 `=2.0.0-next.2`(프리릴리스)로 **정확 고정**한다. 안정판 1.x(1.5.1)는 Linux 의존성이 gtk 0.18 / webkit2gtk 2.0 라인이라 tauri 2.13(gtk 0.19 / webkit2gtk 3.1)과 한 그래프에 공존할 수 없다(`links` 충돌 → lock 이 tauri 를 2.11 로 내린다).
- 안정판 `2.0.0` 이 나오면 `~2.0` 으로 교체한다.
- 버전을 바꿀 때 확인:
  1. `Cargo.lock` diff 에서 기존 패키지 버전이 바뀌지 않았는지(특히 tauri·gtk 계열). 새 의존성만 추가하려면 `cargo update --manifest-path src-tauri/Cargo.toml --workspace` 를 쓴다.
  2. `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets --features e2e -- -D warnings` 통과.
  3. `cargo check --manifest-path src-tauri/Cargo.toml --release --features e2e` 가 `compile_error!` 로 실패.
  4. `pnpm dev:e2e` 로 §3 예시 동작, `Origin` 헤더 요청이 `403`.
  5. `init`/`init_with_port`·`PORT_ENV_VAR` 시그니처 변경 여부(릴리스 노트).

---

## 8. 문제 해결

**`/status` 응답이 없음**

1. `pnpm dev:e2e` 로 실행했는지 확인한다(`pnpm tauri dev` 에는 서버가 없다).
2. 포트 점유 확인 — Windows `netstat -ano | findstr :4445` / macOS·Linux `lsof -i :4445`. 다른 프로젝트의 `dev:e2e` 가 떠 있으면 `TAURI_WEBDRIVER_PORT` 로 포트를 바꾼다.

**`Error: Port 1420 is already in use`**

- 다른 Tauri 프로젝트의 Vite 가 떠 있다. 그 프로젝트를 종료하거나, 일회성으로 `--config` 를 하나 더 주어 바꾼다 — 예: `pnpm tauri dev --features e2e --config src-tauri/tauri.e2e.conf.json --config '{"build":{"devUrl":"http://localhost:1430","beforeDevCommand":"pnpm dev --port 1430"}}'`.

**요소를 찾지 못하거나 결과가 비어 있음**

- `/status` ready 직후에는 화면 렌더·첫 IPC 응답이 끝나지 않았을 수 있다. 대상 `data-testid` 가 나타날 때까지 짧게 재시도한 뒤 조작한다.

**미확인**

- 동작 확인은 Windows(WebView2, `next.1`)와 macOS(WKWebView, `next.2`)에서 했다. Linux 는 플러그인이 지원을 선언하지만 실기 확인 전이다 — 처음 쓰는 프로젝트가 §7 확인 4번으로 검증한다.
