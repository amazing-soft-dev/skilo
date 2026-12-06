#!/usr/bin/env node
// Finds the project's stacks, test runners, likely test commands and the platform reference to read.
// Usage: node detect-test-stack.mjs [project-dir] [--json]
// Read-only. Scans up to 4 levels deep and skips dependency and build folders.
// Exit codes: 0 = scan finished (even if nothing was found), 2 = usage error.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log('Usage: node detect-test-stack.mjs [project-dir] [--json]');
  process.exit(0);
}
const asJson = args.includes('--json');
const root = resolve(args.find((a) => !a.startsWith('--')) || '.');
if (!existsSync(root) || !statSync(root).isDirectory()) {
  console.error(`Not a directory: ${root}`);
  process.exit(2);
}

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'out', 'target', '.gradle', 'Pods', 'DerivedData',
  '.venv', 'venv', '__pycache__', '.dart_tool', 'vendor', 'Library', 'Temp', 'obj', 'bin', '.next', '.nuxt', 'coverage']);
const MAX_DEPTH = 4;

const files = [];
(function walk(dir, depth) {
  let entries;
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name) && depth < MAX_DEPTH) walk(p, depth + 1);
      if (/\.(xcodeproj|xcworkspace)$/.test(e.name)) files.push(p);
    } else files.push(p);
  }
})(root, 0);

const read = (p) => { try { return readFileSync(p, 'utf8'); } catch { return ''; } };
const rel = (p) => relative(root, p).replace(/\\/g, '/') || '.';
const base = (p) => p.split(/[\\/]/).pop();
const has = (dir, name) => existsSync(join(dir, name));
const stacks = [];
const add = (dir, stack, runners, commands, reference) =>
  stacks.push({ path: rel(dir), stack, runners: [...new Set(runners)], commands, reference: `platforms/${reference}` });

for (const f of files) {
  const name = base(f);
  const dir = dirname(f);

  if (name === 'package.json') {
    let pkg = {};
    try { pkg = JSON.parse(read(f)); } catch { continue; }
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    const d = (n) => Object.keys(deps).some((k) => k === n || k.startsWith(`${n}/`));
    const runners = ['vitest', 'jest', 'mocha', 'ava', 'cypress', 'detox', 'webdriverio'].filter(d);
    if (d('@playwright/test') || d('playwright')) runners.push('playwright');
    if (d('@testing-library')) runners.push('testing-library');
    const pm = has(dir, 'pnpm-lock.yaml') ? 'pnpm' : has(dir, 'yarn.lock') ? 'yarn' : has(dir, 'bun.lockb') || has(dir, 'bun.lock') ? 'bun' : 'npm';
    const commands = pkg.scripts?.test ? [`${pm} test`] : runners.includes('vitest') ? [`${pm} exec vitest run`] : runners.includes('jest') ? [`${pm} exec jest`] : [`node --test`];
    if (runners.includes('playwright')) commands.push(`${pm} exec playwright test`);
    let ref = 'cli-library.md';
    if (d('react-native') || d('expo')) ref = 'react-native.md';
    else if (d('electron')) ref = 'desktop.md';
    else if (['react', 'vue', 'svelte', '@angular/core', 'next', 'nuxt', 'astro', 'vite', 'solid-js', 'lit'].some(d) || runners.includes('playwright') || runners.includes('cypress')) ref = 'web.md';
    else if (['express', 'fastify', '@nestjs/core', 'koa', 'hono', '@hapi/hapi'].some(d)) ref = 'backend.md';
    add(dir, 'node', runners, commands, ref);
  } else if (name === 'pyproject.toml' || name === 'setup.py' || /^requirements.*\.txt$/.test(name)) {
    if (stacks.some((s) => s.stack === 'python' && s.path === rel(dir))) continue;
    const text = ['pyproject.toml', 'setup.py', 'setup.cfg', 'requirements.txt', 'requirements-dev.txt'].map((n) => read(join(dir, n))).join('\n');
    const runners = /pytest/.test(text) || has(dir, 'pytest.ini') || has(dir, 'conftest.py') ? ['pytest'] : ['unittest'];
    if (/hypothesis/.test(text)) runners.push('hypothesis');
    const cmd = runners[0] === 'pytest' ? 'pytest' : 'python -m unittest';
    const commands = [has(dir, 'uv.lock') ? `uv run ${cmd}` : has(dir, 'poetry.lock') ? `poetry run ${cmd}` : cmd];
    const ref = /\b(fastapi|django|flask|starlette|aiohttp)\b/i.test(text) ? 'backend.md'
      : /\b(pandas|numpy|torch|tensorflow|scikit-learn|sklearn|polars|pyspark|jupyter)\b/i.test(text) ? 'data-ml.md' : 'cli-library.md';
    add(dir, 'python', runners, commands, ref);
  } else if (name === 'go.mod') {
    add(dir, 'go', ['go test'], ['go test ./...', 'go test -race ./...'], 'backend.md');
  } else if (name === 'Cargo.toml') {
    if (stacks.some((s) => s.stack === 'rust' && rel(dir).startsWith(s.path === '.' ? '' : s.path))) continue;
    add(dir, 'rust', ['cargo test'], ['cargo test'], 'cli-library.md');
  } else if (/^build\.gradle(\.kts)?$/.test(name)) {
    let groupDir = dir;
    for (let up = dir; up.startsWith(root); up = dirname(up)) {
      if (has(up, 'settings.gradle') || has(up, 'settings.gradle.kts')) { groupDir = up; break; }
      if (up === dirname(up)) break;
    }
    const isAndroid = /com\.android\.(application|library)|id\s*\(?\s*["']com\.android/.test(read(f));
    const existing = stacks.find((s) => s.path === rel(groupDir) && (s.stack === 'android' || s.stack === 'jvm'));
    const gw = has(groupDir, 'gradlew') || has(groupDir, 'gradlew.bat') ? './gradlew' : 'gradle';
    if (existing && isAndroid && existing.stack === 'jvm') stacks.splice(stacks.indexOf(existing), 1);
    else if (existing) continue;
    if (isAndroid) add(groupDir, 'android', ['junit', 'robolectric?', 'espresso/compose-test'], [`${gw} testDebugUnitTest`, `${gw} connectedDebugAndroidTest`], 'android.md');
    else add(groupDir, 'jvm', ['junit'], [`${gw} test`], 'backend.md');
  } else if (name === 'pom.xml') {
    add(dir, 'jvm', ['junit'], ['mvn test', 'mvn verify'], 'backend.md');
  } else if (/\.(csproj|fsproj)$/.test(name)) {
    const text = read(f);
    const runners = ['xunit', 'nunit', 'mstest'].filter((r) => text.toLowerCase().includes(r));
    const desktop = /UseWPF|UseWindowsForms|UseWinUI|UseMaui|Avalonia/i.test(text);
    if (stacks.some((s) => s.stack === 'dotnet' && !desktop)) continue;
    add(dir, 'dotnet', runners.length ? runners : ['dotnet test'], ['dotnet test'], desktop ? 'desktop.md' : 'backend.md');
  } else if (name === 'Package.swift') {
    add(dir, 'swift', ['swift-testing', 'xctest'], ['swift test'], 'apple.md');
  } else if (/\.(xcodeproj|xcworkspace)$/.test(name)) {
    if (stacks.some((s) => s.stack === 'xcode')) continue;
    add(dir, 'xcode', ['swift-testing', 'xctest', 'xcuitest'], ['xcodebuild test -scheme <Scheme> -destination "platform=iOS Simulator,name=<Device>"'], 'apple.md');
  } else if (name === 'pubspec.yaml') {
    const flutter = /sdk:\s*flutter/.test(read(f));
    add(dir, flutter ? 'flutter' : 'dart', flutter ? ['flutter_test', 'integration_test'] : ['package:test'], flutter ? ['flutter test', 'flutter test integration_test'] : ['dart test'], flutter ? 'flutter.md' : 'cli-library.md');
  } else if (name === 'platformio.ini') {
    add(dir, 'embedded', ['unity (platformio)'], ['pio test -e native', 'pio test -e <board-env>'], 'embedded.md');
  } else if (name === 'CMakeLists.txt') {
    if (stacks.some((s) => (s.stack === 'cmake' || s.stack === 'embedded') && rel(dir).startsWith(s.path === '.' ? '' : s.path))) continue;
    const text = read(f);
    const runners = [['GTest', 'googletest'], ['Catch2', 'catch2'], ['CppUTest', 'cpputest'], ['unity', 'unity'], ['Qt.*Test', 'qtest']]
      .filter(([re]) => new RegExp(re, 'i').test(text)).map(([, n]) => n);
    const embedded = /arm-none-eabi|zephyr|freertos|stm32|esp-idf|cpputest|\bunity\b/i.test(text);
    const qt = /Qt[56]?::|find_package\s*\(\s*Qt/i.test(text);
    add(dir, embedded ? 'embedded' : 'cmake', runners, ['cmake -B build && cmake --build build && ctest --test-dir build --output-on-failure'], embedded ? 'embedded.md' : qt ? 'desktop.md' : 'cli-library.md');
  } else if (name === 'ProjectVersion.txt' && base(dir) === 'ProjectSettings') {
    add(dirname(dir), 'unity', ['unity-test-framework'], ['Unity -batchmode -runTests -testPlatform EditMode -projectPath .', 'Unity -batchmode -runTests -testPlatform PlayMode -projectPath .'], 'games.md');
  } else if (/\.uproject$/.test(name)) {
    add(dir, 'unreal', ['automation-spec'], ['UnrealEditor-Cmd <Project>.uproject -ExecCmds="Automation RunTests <Filter>;Quit" -unattended -nullrhi'], 'games.md');
  } else if (name === 'project.godot') {
    add(dir, 'godot', ['gut/gdunit4'], ['godot --headless -s addons/gut/gut_cmdln.gd'], 'games.md');
  } else if (name === 'Gemfile') {
    add(dir, 'ruby', /rspec/.test(read(f)) ? ['rspec'] : ['minitest'], [/rspec/.test(read(f)) ? 'bundle exec rspec' : 'bin/rails test'], 'backend.md');
  } else if (name === 'composer.json') {
    add(dir, 'php', ['phpunit'], ['vendor/bin/phpunit'], 'backend.md');
  } else if (name === 'mix.exs') {
    add(dir, 'elixir', ['exunit'], ['mix test'], 'backend.md');
  }
}

stacks.sort((a, b) => a.path.split('/').length - b.path.split('/').length || a.path.localeCompare(b.path));

if (asJson) {
  console.log(JSON.stringify({ root: root.replace(/\\/g, '/'), stacks }, null, 2));
} else if (!stacks.length) {
  console.log('No test stack found. Ask the user which language, framework and test runner the project uses, or read the build files by hand.');
} else {
  console.log(`Found ${stacks.length} test stack(s) under ${root}:`);
  for (const s of stacks) {
    console.log(`- ${s.stack} at ${s.path}\n    runners: ${s.runners.join(', ') || 'unknown'}\n    try:     ${s.commands.join('  |  ')}\n    read:    ${s.reference}`);
  }
  console.log('Commands are guesses from build files. Prefer the commands in README, CLAUDE.md, AGENTS.md, Makefile or CI config.');
}
