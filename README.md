# TAURI_STARTER_PACK

Tauri v2 + React + TypeScript + Tailwind v4 기반 데스크톱·모바일 앱 스타터.
"기능 없는 뼈대" 까지 미리 구현되어 있으며, 아키텍처·코드 규칙 문서를 따라 도메인 기능을 추가해 나가는 것을 전제로 한다.

---

## 사용 방법 (이 스타터로 새 프로젝트 시작하기)

1. 이 디렉토리를 새 프로젝트 위치로 복사한다.
2. 기존 `.git/` 을 제거하고 `git init` 으로 새 저장소를 초기화한다.
   - `.github/`(CI 워크플로·Dependabot 설정·공식 템플릿 비교 절차)도 함께 제거한다. 스타터 팩 저장소 유지보수 전용이며, 신규 프로젝트는 CI·Dependabot 이 없는 상태로 시작한다. 필요해지면 프로젝트에 맞게 새로 구성한다.
3. 프로젝트 이름·식별자를 교체한다 (예제값 `tauri-starter-pack` / `com.example.tauristarterpack` 를 그대로 배포하지 않는다):

   ```sh
   pnpm rename-project my-notes com.mycompany.mynotes "My Notes"   # 이름, 식별자, 창 제목(생략 시 이름)
   ```

   - 바뀌는 곳: `package.json`, `src-tauri/Cargo.toml`(`[package]`·`[[bin]]`)·`Cargo.lock`, `src-tauri/tauri.conf.json`(`productName`·`identifier`·창 제목), `src-tauri/tauri.e2e.conf.json`(식별자 + `.e2e`), `index.html`.
   - 식별자는 앱 데이터 폴더 이름이 되므로 출시 후에는 바꾸지 않는다.
   - `[lib].name = "app_lib"` 는 `main.rs` 가 참조하므로 바꾸지 않는다. 샘플 화면(`App.tsx`)의 제목은 화면을 구현할 때 교체한다.

4. 만들려는 내용을 `docs/work/init.md` 에 자유롭게 작성한다 (양식과 예시: `docs/work/example/ex_init.md`).
5. 구현이 참고할 자료(이미지·API 명세·기존 코드 일부 등)가 있으면 `docs/work/reference/` 하위에 둔다. git 에 커밋되므로 비밀 정보·고객 자료는 넣지 않는다.
6. AI 에이전트에게 "구현 시작" 을 지시하면 `AGENTS.md` 의 구동 순서에 따라 설계서 작성 → 승인 → 구현 → 검증이 진행된다. 다음 작업은 비워진 `init.md` 에 새로 작성한다.

> **참고** — 이 스타터의 규칙(`docs/`·`AGENTS.md`)은 **초기 구현에 맞춰** 설정되어 있다. 유지보수 단계로 넘어가면 프로젝트 상황에 맞게 규칙을 검토·수정해 사용한다.

---

## 문서 구조

| 경로                                     | 내용                                                                            |
| :--------------------------------------- | :------------------------------------------------------------------------------ |
| `docs/architecture.md`                   | 폴더 구조·도메인 슬라이스·공용 contract                                         |
| `docs/tauri-guide.md`                    | IPC wrapper·command 설계·Ok-Only·capability·logging                             |
| `docs/tauri-commands.md`                 | command 계약 공통 규칙 + 샘플                                                   |
| `docs/coding-rules.md`                   | 코드 작성 규칙                                                                  |
| `docs/e2e.md`                            | 실제 앱 확인 (내장 WebDriver, `pnpm dev:e2e`)                                   |
| `docs/optional/server-state.md`          | (도입 시) TanStack Query / Zustand / Zod                                        |
| `docs/optional/backend-http.md`          | (도입 시) reqwest HttpClient                                                    |
| `docs/optional/auth.md`                  | (도입 시) 인증·secure store                                                     |
| `docs/optional/sqlite.md`                | (도입 시) SQLite 로컬 DB                                                        |
| `docs/optional/events-channels.md`       | (도입 시) emit/listen, Channel<T>                                               |
| `docs/optional/command-examples.md`      | (도입 시) 도메인 command 예시 모음                                              |
| `docs/optional/updater.md`               | (도입 시) 자동 업데이트 (데스크톱)                                              |
| `docs/optional/dialog-fs.md`             | (도입 시) 파일 다이얼로그·파일 접근                                             |
| `docs/optional/notification-deeplink.md` | (도입 시) 알림·딥링크                                                           |
| `docs/optional/desktop-ux.md`            | (도입 시) 트레이·창 상태·단일 인스턴스·opener                                   |
| `docs/optional/react-compiler.md`        | (기본 활성) React Compiler 동작·예외·비활성                                     |
| `docs/optional/routing.md`               | (도입 시) 화면 라우팅·pages layer                                               |
| `docs/optional/mobile.md`                | (도입 시) 모바일(iOS/Android) 빌드                                              |
| `docs/work/`                             | 작업 문서 — 요구사항(`init.md`)·설계서·양식(`example/`)·참고 자료(`reference/`) |
| `AGENTS.md`                              | AI 에이전트 작업 규칙 SSOT (작업 구분, 구동 순서, 참조 문서, 검증 명령)         |
| `.claude/CLAUDE.md`                      | Claude Code 진입점 (`@../AGENTS.md` import + Claude 전용 사항)                  |

---

## 구동 준비

### 0. 공통

- **Node.js 24 LTS (24.22.1 이상)**: <https://nodejs.org/>
- **pnpm 10**: `corepack enable` 권장 (`package.json` 의 `packageManager` 버전을 자동 사용) 또는 <https://pnpm.io/installation>
  - pnpm 10 은 의존성 build script 를 기본 차단한다. 실행이 필요한 의존성은 `package.json` 의 `pnpm.onlyBuiltDependencies` 에 추가한다 (`unrs-resolver` 는 prebuilt 바이너리로 충분해 `ignoredBuiltDependencies` 에 등록).
- **Rust (rustup)**: <https://www.rust-lang.org/tools/install>
- 의존성 설치: `pnpm install`

### 1. Windows (데스크톱)

- **Visual Studio Build Tools** — "Desktop development with C++" 워크로드 필요
  - 다운로드: <https://visualstudio.microsoft.com/visual-cpp-build-tools/>
- **WebView2** — Windows 10/11 에 기본 설치되어 있음. 누락 시 Tauri CLI 가 안내.

### 2. macOS (데스크톱)

- **Xcode Command Line Tools**: `xcode-select --install`

### 3. Linux (데스크톱)

- WebKitGTK 등 시스템 의존성 설치 필요 — 배포판별 명령은 [Tauri v2 prerequisites](https://v2.tauri.app/start/prerequisites/) 참조.
- 스타터 팩 CI 는 Windows·macOS 만 검증한다. Linux 를 지원하려면 프로젝트에서 직접 확인한다.

### 4. Android

- **Android Studio** 설치 + 다음 SDK Manager 항목:
  - Android SDK (API 33 이상 권장)
  - Android SDK Platform-Tools
  - Android NDK (LTS)
- **JDK 17** (또는 Android Studio 번들 JDK)
- 환경 변수 설정:
  - `ANDROID_HOME` → SDK 경로
  - `NDK_HOME` → NDK 경로 (`$ANDROID_HOME/ndk/<버전>`)
  - `JAVA_HOME` → JDK 경로
- Rust Android target 추가:
  ```sh
  rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
  ```
- 최초 1회 프로젝트 초기화:
  ```sh
  pnpm tauri android init
  ```

### 5. iOS

- **Xcode** (App Store) + **Command Line Tools**
- **CocoaPods**: `brew install cocoapods` 또는 `sudo gem install cocoapods`
- (실기기 배포 시) **Apple Developer Program** 계정
- Rust iOS target 추가:
  ```sh
  rustup target add aarch64-apple-ios x86_64-apple-ios aarch64-apple-ios-sim
  ```
- 최초 1회 프로젝트 초기화:
  ```sh
  pnpm tauri ios init
  ```

상세는 [Tauri v2 모바일 prerequisites](https://v2.tauri.app/start/prerequisites/) 참조.

---

## 에디터 (VS Code 권장)

`.vscode/` 에 프로젝트 공용 설정이 포함되어 있다.

- **추천 확장** (`.vscode/extensions.json`) — VS Code 로 프로젝트를 열면 우측 하단에 설치 알림이 뜬다 (강제 아님).

  | 확장                        | 용도                             |
  | :-------------------------- | :------------------------------- |
  | `tauri-apps.tauri-vscode`   | Tauri 설정·command 지원          |
  | `rust-lang.rust-analyzer`   | Rust 코드 인텔리센스             |
  | `bradlc.vscode-tailwindcss` | Tailwind v4 클래스·`@theme` 인식 |
  | `dbaeumer.vscode-eslint`    | ESLint(flat config) 연동         |
  | `esbenp.prettier-vscode`    | Prettier 포맷                    |

- **워크스페이스 설정** (`.vscode/settings.json`) — Tailwind v4 의 `@theme` 등 unknown at-rule 경고를 끈다. 프로젝트 정합성 키만 담고 있어 개인(User) 설정은 건드리지 않는다.

- 디버거 attach 설정(`launch.json`)은 두지 않는다. 실제 앱 확인은 `pnpm dev:e2e` + WebDriver 로 한다 (`docs/e2e.md`).

> 다른 에디터를 쓴다면: ESLint·Prettier·Tailwind LSP·rust-analyzer 연동 플러그인을 각자 설치하고, CSS 검사기에서 unknown at-rule 경고를 끄면 동일하게 동작한다.

---

## 프로젝트 실행 (개발 모드)

### 0. 공통

- 의존성 설치 (최초 1회): `pnpm install`

### 1. Windows / macOS / Linux (데스크톱)

```sh
pnpm tauri dev
```

### 2. Android

```sh
pnpm tauri android dev
```

- 실기기 또는 에뮬레이터가 연결되어 있어야 한다 (`adb devices` 로 확인).

### 3. iOS

```sh
pnpm tauri ios dev
```

- 시뮬레이터에서 실행하려면 Xcode 의 Simulator 가 미리 부팅되어 있어야 한다.

---

## 실행 파일 빌드 (릴리스)

### 1. Windows / macOS / Linux (데스크톱)

```sh
pnpm tauri build
```

- 결과물: `src-tauri/target/release/bundle/` 하위.

### 2. Android

```sh
pnpm tauri android build
```

- 결과물: `src-tauri/gen/android/app/build/outputs/` 하위 `.apk` / `.aab`.

### 3. iOS

```sh
pnpm tauri ios build
```

- 결과물: `src-tauri/gen/apple/` 하위. 배포는 Xcode Organizer 를 통해 진행.

---

## 검증 명령

검증 명령은 [`AGENTS.md`](./AGENTS.md#검증-명령) 의 §검증 명령 을 따른다.
