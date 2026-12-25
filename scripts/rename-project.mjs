// 프로젝트 이름·식별자를 한 번에 교체한다. 다시 실행해도 된다.
// 사용법: pnpm rename-project <name> <identifier> [창 제목]
import { readFileSync, writeFileSync } from "node:fs";

const [name, identifier, title = name] = process.argv.slice(2);

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (!name || !identifier) {
  fail(
    '사용법: pnpm rename-project <name> <identifier> [창 제목]\n예: pnpm rename-project my-notes com.mycompany.mynotes "My Notes"',
  );
}
if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) {
  fail(`name 은 영문 소문자로 시작하는 kebab-case 여야 한다: ${name}`);
}
if (!/^[A-Za-z][A-Za-z0-9-]*(\.[A-Za-z][A-Za-z0-9-]*)+$/.test(identifier)) {
  fail(`identifier 는 역-도메인 형식이어야 한다 (예: com.mycompany.mynotes): ${identifier}`);
}
if (identifier.endsWith(".app")) {
  fail("identifier 는 .app 으로 끝날 수 없다 (macOS 번들 확장자와 충돌).");
}

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const current = JSON.parse(read("package.json")).name;
const html = title.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

// [파일, [찾을 패턴(값 앞, 값, 값 뒤), 새 값]...]
const edits = [
  ["package.json", [/^( {2}"name": ")(.*)(",)$/m, name]],
  [
    "src-tauri/Cargo.toml",
    [/^(\[package\]\nname = ")(.*)(")$/m, name],
    [/^(\[\[bin\]\]\nname = ")(.*)(")$/m, name],
  ],
  [
    "src-tauri/Cargo.lock",
    [
      new RegExp(
        `^(\\[\\[package\\]\\]\\nname = ")(${current})("\\nversion = .*\\ndependencies)`,
        "m",
      ),
      name,
    ],
  ],
  [
    "src-tauri/tauri.conf.json",
    [/^( {2}"productName": ")(.*)(",)$/m, name],
    [/^( {2}"identifier": ")(.*)(",)$/m, identifier],
    [/^( {8}"title": )(".*")(,)$/m, JSON.stringify(title)],
  ],
  ["src-tauri/tauri.e2e.conf.json", [/^( {2}"identifier": ")(.*)(",?)$/m, `${identifier}.e2e`]],
  ["index.html", [/(<title>)(.*)(<\/title>)/, html]],
];

// 전부 찾은 뒤에만 쓴다 — 일부만 바뀐 상태를 남기지 않는다.
const results = edits.map(([path, ...rules]) => {
  let text = read(path);
  for (const [pattern, value] of rules) {
    if (!pattern.test(text)) fail(`${path} 에서 교체할 위치를 찾지 못했다: ${pattern}`);
    text = text.replace(pattern, (_, before, _old, after) => before + value + after);
  }
  return [path, text];
});

for (const [path, text] of results) {
  writeFileSync(new URL(`../${path}`, import.meta.url), text);
  console.log(`updated ${path}`);
}
