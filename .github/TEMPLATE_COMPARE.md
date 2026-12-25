# 공식 템플릿 비교

> 스타터 팩 유지보수 전용. 신규 프로젝트에는 포함하지 않는다 (README "사용 방법" 참조).

뼈대를 `create-tauri-app` 으로 다시 만들지 않는 대신, 공식 템플릿의 변화를 비교해 필요한 것만 가져온다.

**시점**: Dependabot PR 에서 `tauri` 의 minor 버전이 오를 때.

## 절차

1. 마지막으로 비교한 버전과 최신 버전으로 각각 생성해 **템플릿에서 바뀐 부분만** 본다. macOS·Linux 셸이나 Git Bash 에서 실행한다.

   ```sh
   cd "$(mktemp -d)"
   for v in 4.7.5 latest; do # 4.7.5 = 아래 기록의 마지막 버전
     pnpm dlx "create-tauri-app@$v" demo-app -m pnpm -t react-ts \
       --identifier com.example.demoapp --tauri-version 2 -y
     mv demo-app "$v"
   done
   git diff --no-index 4.7.5 latest
   ```

2. 변경마다 가져올지 판단한다. 뼈대가 의도적으로 다르게 둔 항목(아래 표의 "유지")은 되돌리지 않는다.
3. 가져온 변경은 `AGENTS.md` §검증 명령으로 확인하고, 아래 기록과 1번의 버전을 갱신한다.

## 기록

| 비교일     | create-tauri-app | 결정                                                                                                                                                                                                     |
| :--------- | :--------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-25 | 4.7.5            | 가져옴: Rust `edition = "2024"`, release `strip = true`. 유지: CSP 활성(템플릿은 `null`), `opener` 미포함. 제외: `panic = "abort"`(패닉 시 앱 전체 종료), 전체 LTO·`codegen-units = 1`(링크 메모리 부담) |
