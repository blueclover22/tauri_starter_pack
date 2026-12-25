@../AGENTS.md

## Claude Code

- 작업 규칙 본문은 위에서 import 한 `AGENTS.md` 가 SSOT 다. 규칙 변경은 `AGENTS.md` 에서 한다.
- `.claude/settings.json` 의 `permissions.allow` 에는 `AGENTS.md` §검증 명령과 개발 실행 명령(`pnpm dev`·`pnpm tauri dev`)이, `permissions.deny` 에는 §비밀 파일의 읽기 차단이 등록되어 있다.
- 설계서 등 작업 문서는 `docs/work/` 에 둔다. `.claude/` 는 Claude Code 의 보호 경로라 쓸 때마다 승인이 필요할 수 있다.
