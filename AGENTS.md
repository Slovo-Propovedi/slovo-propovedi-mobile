# AGENTS.md

Coding agent instructions for the slovo-propovedi-mobile React Native/Expo project.

## Build, Lint, and Test Commands

```bash
# Development
npm start                    # Start Expo dev server
npm start -- --clear         # Start with cleared cache
npm run web                  # Web dev server (EXPO_NO_METRO_LAZY=1 expo start --web)
npm run web:build            # Export web to dist/
npm run web:preview          # Build + serve dist/ with SPA fallback on :4173

# Linting
npm run lint                 # Run ESLint
npm run lint:fix             # Run ESLint with auto-fix
npm run check:types          # TypeScript type checking (app + service worker)
npm run check:sw             # Type-check public/sw.js only (fast subset of check:types)
npm run check:fsd            # FSD architecture linting (steiger)
npm run check:fsd-watch      # FSD linting in watch mode
npm run check:circular       # Check for circular dependencies (dependency-cruiser)
npm run check:patches        # Verify patch-package patches match installed versions

# Testing
npm run test                 # Jest in watch mode, changed files only (vs main)
npm run testFinal            # Run jest test suite once
npm run testFinal:all        # testFinal + native Kotlin unit tests
npm run test:native          # Native Kotlin unit tests via gradle
npm run testDebug            # Run tests for locally changed files only
npm run updateSnapshots      # Update test snapshots

# Run a single test file
npx jest path/to/file.test.tsx
npx jest src/entities/player/ui/PlayerControls.test.tsx

# Formatting
npm run prettier:write       # Format all files with Prettier

# API Generation
npm run api:generate         # Generate API client from OpenAPI spec (orval)

# Build/Deploy (EAS)
npm run build:android        # Build Android with EAS
npm run build:ios            # Build iOS with EAS
npm run build:all            # Build all platforms
```

**Running tests (agents):** run tests only via `yarn test` (add `--watch=false` for a single terminating run). Never call `yarn jest <paths>` or `yarn testFinal` directly — the dedicated script carries test optimizations, and raw full jest runs overload the machine and can hang it.

**Centralized verification:** full runs are NEVER part of an implementation task and NEVER run in parallel with each other. Agents working on delegated tasks must NOT run project-wide checks on their own (`yarn lint`, `yarn lint:fix`, `yarn check:types`, `yarn check:unused`, full `yarn test`, `yarn testFinal*`, `yarn test:native`, gradle builds). During implementation an agent runs only targeted, file-scoped checks: a single test file (`yarn test --watch=false <single test path>`) or lint limited to the files it edited.

**Exception — the commit contract:** the husky pre-commit run triggered by a plain `git commit` (`lint:staged` + `check:types` + `check:patches`) is part of the commit contract, is mandatory on every commit, and is **not** one of those forbidden ad-hoc runs. Let it run and pass; see "Pre-commit Hooks".

The full verification pass runs ONCE as a SEPARATE dedicated task, AFTER all implementation tasks are finished: the orchestrator delegates it as a single task and routes any failures back to the responsible agent. Full runs are never executed concurrently — two concurrent full runs hang the machine (laptop freeze). This holds in single-agent and multi-agent sessions alike.

**No agent ever builds the app.** Agents (and the orchestrator) NEVER run `yarn build-local-debug:android`, `yarn build-local-release:android`, any gradle build, or any other native build/install command — all device work runs against the dev server STARTED BY THE USER (`yarn run:android` builds and installs the app itself); agents use only adb/logcat/Metro reload against that already-installed app. `npx expo prebuild` stays allowed for agents (it is cheap native-file regeneration, not a build) and follows the Prebuild policy below: run it only when the listed triggers apply, commit the regenerated `android/` in the same PR, and let the USER run the actual gradle build. If a change otherwise requires a fresh build, the agent reports the exact command (e.g. `yarn run:android`) and stops; the USER runs it. Never bypass, never schedule builds.

## Mandatory Workflows: SDD, Plan-Implement, TDD

Every non-trivial task runs through a workflow BEFORE implementation. Workflow skills live in `.opencode/skills/<name>/SKILL.md` with a byte-identical mirror in `.claude/skills/` (keep both copies in sync). Spec-driven commands live in `.opencode/commands/speckit.*.md` (mirrored in `.claude/commands/`).

| Situation                                                                  | Workflow                 | How                                                                                                                                                                                                                                                                                      |
| -------------------------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| New feature, API contract change, cross-cutting change, vague requirements | Spec-Driven Development  | `/speckit.specify` → `/speckit.clarify` → `/speckit.plan` → `/speckit.tasks` → `/speckit.taskstoissues` (mirror tasks to the Forgejo board; needs `FORGEJO_TOKEN`) → `/speckit.implement` (`/speckit.constitution` once per repo; `/speckit.analyze` / `/speckit.checklist` when useful) |
| Clear requirements, multi-step change (no spec needed)                     | Plan → implement         | `plan-implement` skill                                                                                                                                                                                                                                                                   |
| Any bug, red test, unexpected behavior                                     | Debug first              | `systematic-debugging` skill                                                                                                                                                                                                                                                             |
| Any code/behavior change (inside any workflow)                             | Test-Driven Development  | `tdd` skill (verification-first Mode B when no test runner)                                                                                                                                                                                                                              |
| Pure refactor (no behavior change)                                         | TDD, suite stays green   | `tdd` skill — add a characterization test first if coverage is missing                                                                                                                                                                                                                   |
| Docs-only change                                                           | Verification-first       | `tdd` skill Mode B (lint/build/link check as the failing check)                                                                                                                                                                                                                          |
| Generated code (`api:generate`, prebuild, dependency bumps)                | Exempt from the Iron Law | Run the generator, review the diff, run the full verification suite                                                                                                                                                                                                                      |
| Always, on every task                                                      | Minimal diff             | `ponytail` skill                                                                                                                                                                                                                                                                         |
| Before claiming ANY task done                                              | Done-gate                | `verification-before-completion` skill                                                                                                                                                                                                                                                   |

Rules:

1. Load the workflow skill via the `skill` tool BEFORE writing code and announce it ("Using <skill> to <purpose>"). Spec-level features start with the `/speckit.*` commands instead.
2. No production code without a failing check first (`tdd` Iron Law).
3. Specs, plans and task lists are repo artifacts: spec-kit features live under `specs/<NNN-slug>/`; commit them together with the implementation.
4. Opt-out only when the user explicitly says so ("skip workflow", "just do it") — and name the skip in the completion report.
5. Verification commands for this repo: `yarn check:types`, `yarn lint`, `yarn check:unused`, `yarn check:fsd`, `yarn test` (single terminating run: `yarn test --watch=false`; full suite `yarn testFinal` — orchestrator-only, see "Centralized verification"), `bash .opencode/tools/check-skills-sync.sh`.
6. A shortcut with a known limit gets a `shortcut: <what was skipped>, <when to revisit>` comment AND a `docs/debt.md` entry (see Documentation rules above).

The `specify` CLI is NOT required at runtime — it is a scaffolder used only to (re)generate `.specify/` templates and the speckit commands. Contributors need only OpenCode/Claude Code + bash.

**Template maintenance (maintainer-only):** refreshing the spec-kit scaffolding (`.specify/` + `speckit.*` commands) to a new spec-kit release is a periodic task for the designated template maintainer — never a routine contributor or agent task. The canonical copy of the workflow skills, speckit commands and this scaffolding lives in **slovo-propovedi-mobile**: make changes there first, verify with `bash .opencode/tools/check-skills-sync.sh`, then propagate copies to the other repos and re-run the check in each. When editing a workflow skill, edit the mobile copy first and re-propagate.

## Project Architecture

This project follows Feature-Sliced Design (FSD) architecture with Expo Router for navigation.

### FSD Layers (top to bottom)

1. **app** (`app/`) - Expo Router entry points and layouts only
2. **pages** (`src/pages/`) - Screen components with UI
3. **widgets** (`src/widgets/`) - Composed UI blocks (sliders, cards)
4. **features** (`src/features/`) - User interactions and business logic
5. **entities** (`src/entities/`) - Domain models and business entities
6. **shared** (`src/shared/`) - Reusable utilities, UI components, and types

### Expo Router Structure

```
app/
├── _layout.tsx           # Корневой провайдер (reatomContext + ThemeProvider + GestureHandler + ErrorBoundary)
├── _RootLayout.tsx       # Корневой Stack: баннеры (Network/ServerError/Update), hardware-back каскад
├── index.tsx             # Redirect → /listen
├── settings.tsx          # → pages/settings (вне таб-группы)
├── about.tsx             # → pages/about (вне таб-группы)
└── (tabs)/
    ├── _layout.tsx       # 3 таба + маршрут search (без слота) + CustomTabBar + ExpandablePlayer
    ├── listen/           # Стек раздела «Слушать»
    │   ├── _layout.tsx
    │   ├── index.tsx     # → pages/listen (главный экран)
    │   ├── playlist.tsx  # → pages/playlist
    │   └── playlist-list.tsx
    ├── search/           # Отдельный маршрут «Поиск» (открывается пилюлей, не таб-слот)
    │   ├── _layout.tsx   # Stack, headerShown: false
    │   ├── index.tsx     # → pages/search (SearchTabScreen)
    │   ├── playlist.tsx  # → pages/playlist
    │   └── preacher.tsx  # → pages/preacher
    ├── read.tsx          # → pages/read (таб, ЗАБЛОКИРОВАН)
    └── more.tsx          # → pages/more
```

**Important:** Screen logic lives in `src/pages/`, `app/` only re-exports. The `search` route stays registered in the tabs navigator (it owns the nested `/search/playlist`, `/search/preacher` stack), but `CustomTabBar` filters it out of the slot list: the bar always shows three tabs, and the search pill opens `/search`.

### FSD Slice Structure

```
src/entities/player/
├── index.ts              # Public API exports
├── model.ts              # State, atoms, types (optional)
├── lib/                  # Hooks and utilities
│   ├── index.ts
│   ├── usePlayer.ts
│   └── PlayerService/    # Platform-specific implementations
└── ui/                   # Components
    ├── PlayerControls.tsx
    └── PlayerControls.test.tsx
```

## Expo Prebuild (native regeneration)

`android/` (and `ios/` once it is used) is plugin-GENERATED output. NEVER hand-edit native files (`build.gradle`, `AndroidManifest.xml`, `res/`, …) — every change belongs in `app.config.ts` or a config plugin under `plugins/*.ts`. Manual native edits are silently wiped by the next prebuild.

Run `npx expo prebuild --platform android --clean` ONLY when:

- `app.config.ts` or `plugins/*.ts` changed;
- a package with a config plugin or native module was added, removed, or upgraded;
- Expo SDK / React Native was upgraded;
- app icon / adaptive icon / splash / notification icon assets changed.

Do NOT run prebuild for pure JS/TS changes under `src/` or `app/`, docs-only changes, or CI edits.

After prebuild:

1. verify `git status android/` shows only expected churn;
2. run a gradle build (`yarn build-local-debug:android` or `yarn build-local-release:android`);
3. COMMIT the regenerated `android/` in the same PR.

See [`docs/BUILD-LOCAL.md`](docs/BUILD-LOCAL.md) → «Prebuild и config-плагины» for the full policy (what is committed from `android/`, wrapper jar, `NODE_BINARY`).

## Documentation (docs/)

В папке `docs/` лежит подробная документация функционала приложения на русском. Это **первоисточник знаний о проекте** для агентов (opencode, Claude Code, Cursor).

### Структура docs/

| Раздел                 | Назначение                                                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `docs/README.md`       | Карта документации и правила для агентов                                                                                 |
| `docs/architecture.md` | Архитектура «почему» (FSD + Expo Router + Reatom)                                                                        |
| `docs/conventions.md`  | Процессные договорённости (git, AI, ведение docs)                                                                        |
| `docs/decisions.md`    | Принятый стек и отклонённые варианты                                                                                     |
| `docs/debt.md`         | Технический долг                                                                                                         |
| `docs/features/`       | Крупные функциональные модули (player, audio-cache, navigation, state, theme, offline-and-network, updates, book-reader) |
| `docs/screens/`        | Описание экранов (с чек-листом формата в `screens/README.md`)                                                            |
| `docs/contracts/`      | Внешние контракты: REST API, AsyncStorage, локальная БД                                                                  |

### Обязательные правила для агентов

1. **Перед реализацией фичи/фикса** прочитай соответствующие документы в `docs/`:
   - `docs/screens/<экран>.md` — при работе с экраном
   - `docs/features/<модуль>.md` — при работе с модулем (плеер, кэш, навигация и т.д.)
   - `docs/contracts/<протокол>.md` — при работе с API/хранилищем
   - `docs/architecture.md` — при архитектурных решениях
   - `docs/decisions.md` — перед добавлением новой зависимости
   - `docs/features/onboarding.md` — при работе с онбордингом/турами

2. **При изменении кода** обнови затронутые документы `docs/` **в том же PR/коммите**. Если изменил экран — обнови `docs/screens/<экран>.md`; изменил модуль — `docs/features/<модуль>.md`; изменил API-контракт — `docs/contracts/rest-api.md`; изменил ключи AsyncStorage — `docs/contracts/storage.md`.

3. **Каждый «срезанный угол»** (TODO, hack, отложенная задача, workaround) → запись в `docs/debt.md` в том же PR. Формат:

   ```
   - [ ] <что не доделано> — <где (пути файлов)> — <когда вернуться/контекст>
   ```

   `docs/debt.md` — только открытый бэклог: закрытая запись **удаляется** из файла в том же PR (вместо пометки `[x]`), краткое резюме закрытия — в body коммита, знание — в профильных `docs/features|contracts` (правило 2).

   Комментарий `// TODO(name):` в коде допустим **только** с зеркальной записью в `docs/debt.md`.

4. **Новые зависимости** — только через запись в `docs/decisions.md` (секция Approved stack) с объяснением «почему». Не добавляй пакеты «молча».

5. **Если в `docs/` нет нужной информации** — добавь её, исследовав код, чтобы следующий агент не делал это повторно. Это цель документации.

6. **При добавлении новой фичи или изменении поведения** обнови онбординг в том же PR/коммите: добавь сценарий в `src/features/onboarding/lib/scenarioData/` или обнови шаги/цели (`targetId`) существующих сценариев, если затронутые экраны/элементы уже покрыты. Если новая фича заметна пользователю (новый экран, новый блок, новое действие) — у неё должен быть сценарий или шаг онбординга; автопоказ новинок к релизу — сценарий `whatsNew` под контентным гейтом (см. [`docs/features/onboarding.md`](docs/features/onboarding.md)).
   - Тур всегда стартует с карточки-описания (первый шаг — обычная карточка без route/tapTargetId); переходы (возврат на экран с таб-баром, мигание таба) — entry-транзишны после неё и не считаются шагами.
   - Шаги-визуализации (tapActionId, мигание таба) не считаются шагами тура: прикрепляются как переходы (exit — к предыдущей карточке, entry — к следующей), не учитываются в «Шаг N из M»; «Назад» всегда возвращается к карточке.
   - Если тур стартует на экране из его `screens` — подводка (интро-карточка и таб-переходы) пропускается: первый показанный шаг — первая карточка этого экрана, счётчик «Шаг 1 из N»; интро-текст в данных остаётся для стартов с чужих экранов.
   - **«Что нового» обновляется с каждой заметной пользователю фичей; версия приложения в гейте не участвует.** Замени шаги сценария `whatsNew` (`src/features/onboarding/lib/scenarioData/whatsNew.ts`) новинками релиза — старые шаги удаляются, а не копятся. Гейт автопоказа — **контентный отпечаток** шагов: FNV-1a 32-бит от их стабильной JSON-сериализации (`src/features/onboarding/lib/contentFingerprint.ts`), который сравнивается с сохранённым в `tours_seen_version`. Тур показывается, только если отпечаток текущих шагов отличается от сохранённого: релиз, поднявший лишь версию (хотфикс/OTA без видимых новинок), тур не перепоказывает, а изменённый контент показывается один раз всем. Руками ничего поднимать не нужно: отдельной константы версии содержимого нет, и AI-агенты её не трогают. Релиз без заметных пользователю новинок оставляет `steps` пустым — пустой сценарий не автопоказывается («тихий» релиз). Несколько фич одного релиза — одно «Что нового»: просто дополни шаги. Подробнее — [`docs/features/onboarding.md`](docs/features/onboarding.md) → «Контентный гейт «Что нового»».

7. **Версии пакетов в доках.** По возможности не указывать версии пакетов вовсе; где версия необходима — минимальный порог («v12.4+», «SDK 58+»). Era-маркеры («SDK 58», «RN 0.88») — только там, где текст привязан к поведению конкретной эпохи. Исторические версии в past-tense и литеральные имена патчей — исключения. Точная текущая версия пакета в доке — ошибка ревью. Источник истины — `package.json` и `yarn.lock`; подробнее — в [`docs/conventions.md`](docs/conventions.md) → «Ведение документации docs/».

8. **Смена порядка фокуса/Tab-цикла** (любой класс экрана — мобильный/ПК-планшет/TV; запрос «поменять порядок») обязана в том же PR обновить таблицы циклов по классам экрана в `docs/features/tv-navigation.md` и в `docs/screens/<экран>.md`, а walkthrough-тесты, кодирующие порядок, — привести в соответствие: тесты и доки не расходятся.

   **UI-переупорядочивание элементов** (пользователь меняет визуальный порядок кнопок/секций/островков/шапок) требует после реализации перепроверить с пользователем порядок Tab-цикла по классам экрана (мобильный/ПК-планшет/TV); если пользователь сообщает о недостатке порядка — обновить таблицы циклов в доках и код (план цикла/тесты) в том же PR. Логика: порядок фокуса должен повторять визуальный порядок (WCAG 2.4.3), поэтому любой визуальный reorder потенциально ломает цикл.

9. **UI-изменения — чек-лист платформ и ввода.** Для UI-редизайна/новой фичи (не для фиксов) утверждение «задача выполнена» требует проверки по:
   - **платформам:** телефон / веб-десктоп / веб-мобильный / ТВ;
   - **вводу:** клавиатура (Tab) / тач / пульт (D-pad).

   Веб-десктоп и веб-мобильный проверяются через dev-сервер и эмуляцию в браузере, телефон — на устройстве/эмуляторе. ТВ-проверка возможна только после установки релиза (adb со стороны пользователя нет, дорелизная проверка недоступна) — в отчёте ТВ-пункт указывается как «запланировать проверку на устройстве после установки релиза», а не как выполненная проверка.

Полные правила ведения docs — в `docs/README.md` и `docs/conventions.md`. AGENTS.md и docs/ должны оставаться консистентными.

### Обязательное покрытие резервной копией

Любые новые настройки приложения и пользовательские данные (новые ключи AsyncStorage, локальные базы, избранное, история и т.п.) обязаны добавляться в payload функции резервного копирования — `src/features/settings-backup/` (`model/backupPayload.ts` + `lib/readScalars.ts` / `lib/buildPayload.ts` / `lib/applyImport.ts`) — и корректно восстанавливаться при импорте в обоих режимах (`replace` и `merge`). При добавлении новой настройки обнови схему бэкапа и его тесты в том же PR; формат и семантика — в [`docs/features/settings-backup.md`](docs/features/settings-backup.md).

## Changelog Maintenance

The changelog is **agent-maintained**, not generated from commits. The release script only promotes what the agent wrote.

When a change ships something user-facing (a `feat` commit, a user-visible `fix`, anything a user would notice), in the SAME PR/commit the agent adds:

1. One concise, meaningful note to `CHANGELOG.md` under the `## [Unreleased]` section, inside the matching Keep a Changelog group (`### Added`, `### Changed`, `### Deprecated`, `### Removed`, `### Fixed`, `### Security`). No internal noise: chores, refactors, docs, CI, dependency bumps and dev-tooling changes get no note.
2. The same release notes (en + ru) to the fastlane working files `fastlane/metadata/android/en-US/changelogs/unreleased.txt` and `fastlane/metadata/android/ru/changelogs/unreleased.txt`. Do NOT include the "Full changelog" link there — the bump script appends it. Both files must stay within **500 chars total including the appended link** (ru link is ~117 chars), so keep them short.

The fastlane `unreleased.txt` files **accumulate** across the unreleased cycle: append new notes to them, never delete existing entries or drop their meaning. When the 500-char cap is under pressure, proactively reword or merge adjacent lines (keeping en + ru in sync). They are cleared only when `bump-version` renames them to `<versionCode>.txt`.

At release time `bump-version` renames `## [Unreleased]` to `## [X.Y.Z] - date` (and creates a fresh empty `## [Unreleased]`), and renames both `unreleased.txt` files to `<versionCode>.txt`. It FAILS if the `[Unreleased]` section has no notes or a fastlane file is missing/empty/too long — fix the notes and re-run.

Other per-release artifacts follow the same principle: the Forgejo release body is extracted from the promoted `## [X.Y.Z]` section of `CHANGELOG.md` by CI — nothing to maintain by hand there.

## Agent Division of Labor: Plan vs Implement

When work is delegated to a coding agent, the DELEGATOR owns analysis and planning; the CODING agent owns mechanical implementation only.

- The delegator hands over a ready implementation plan: exact files to change, what to change in each, the chosen approach (no alternatives to weigh), verification commands, and a commit plan. Root-cause analysis, library/node_modules research, and design decisions happen BEFORE delegation.
- The coding agent does NOT do open-ended exploration, architecture research, or option weighing. Allowed: reading the specific files named in the task (plus the minimal call-graph context needed to apply the change), running checks/tests, committing.
- If the plan turns out to be wrong or a required fact is missing, the coding agent STOPS and reports back with the blocking fact instead of improvising a design.

### Agent Session Hygiene: Fresh Sessions Over Follow-ups

Follow up in an EXISTING session ONLY to continue that session's CURRENT task: same goal, same files and scope, its final report not yet delivered. Amendments strictly belonging to the in-flight task may be folded in — but only while it is still in flight.

EVERYTHING else goes to a FRESH subagent session with a self-contained brief (repo paths, current uncommitted state, constraints, report format): a new request, report or bug, a different subtask even within the same feature area, any follow-up arriving after the previous task's final report, and amendments that have started to accumulate.

Long-lived "amendment chains" in one session are the anti-pattern: each fold-in re-pays the whole history, bloating context and degrading reasoning. A session that has already absorbed several fold-ins is bloated — cut it off and spawn fresh rather than appending another. When in doubt, spawn fresh: a self-contained brief is cheap, a bloated context is not.

Rationale:

- A reused session carries its full history in the context window — every follow-up pays for all previous turns again, burning tokens and degrading quality as context grows.
- A fresh session reads only `AGENTS.md`, the brief, and the files it actually needs — cheaper, and reasoning stays sharp.
- Exception (narrow): continuing an INTERRUPTED run of the same task in the same session is allowed only when the brief fully restates what remains to be done.

## Barrel Export Rules

- **One barrel per slice**: Each FSD slice should have only ONE barrel export file: `index.ts` at the slice root
- **No segment barrels**: DO NOT create `index.ts` files for segments (e.g., `ui/index.ts`, `lib/index.ts`)
- **Re-exports only in slice-root index.ts**: Re-export lines (`export … from`) live ONLY in the slice-root `index.ts`. No `export … from` in any other source file (exemptions: `@x` segments, `app/` router entries, platform-resolution `index.ts` like `entities/player/lib/PlayerService/index.ts`). A file that needs a symbol from a sibling module imports it directly (`import { X } from './cacheQueueState'`) instead of re-exporting it onward.
- **Export only public API**: Export ONLY what's actually reused externally from other slices/layers. Internal implementation details (helper functions, internal components, atoms) should NOT be exported
- **Named re-exports only — `export *` is banned**: Barrels must list their public symbols explicitly (`export { X } from './X'`). `export *` — including the `export * as NS` namespace form — hides the real public surface and defeats knip's unused-export detection. Re-export only symbols actually consumed outside the slice (`export *` also breaks the "Export on demand" rule below, because it drags dead surface back in automatically). **Exemption:** `src/shared/api/generated/**` barrels and the `shared/api/index.ts` re-export of them keep `export *` / `export * as NS` — that surface is orval-generated and machine-owned; hand-maintaining named lists over generated code is friction and drifts. The named-re-exports rule applies to all hand-written barrels.
- **Internal imports must be relative**: Inside a slice, files import each other via relative paths (`./lib/usePlayer`, `../model`), NEVER through the slice's own barrel (`'entities/player'`). This extends to the whole `shared` layer: inside `src/shared/**`, imports from one shared segment into another are also relative (`'../../model/network'`), never via the `'shared/*'` alias. The `'shared/*'` alias is the convention for OTHER layers importing shared, not for shared importing itself. This keeps the source context visible while reading code and prevents circular imports through barrels. Enforced by ESLint (`no-restricted-imports` override for `src/shared/**`).
- **Same-layer imports point at the final file, never a barrel index**: when a module imports from a sibling segment/slice in the SAME layer, the specifier must resolve to the concrete module that exports the symbol (`'../theme/themed'`, `'../../model/network'`), never to a directory barrel (`'../theme'`, `'../../model'`). Barrels are the public API for OTHER layers only. If a single import pulls symbols from several source modules, split it into one direct import per module. Rationale: barrel-to-barrel edges inside a layer hide the real dependency graph and invite require cycles. Cross-layer imports (`app/`, `entities/`, … → `'shared/ui'`) keep using the public barrel.
- **Public API example**: If only one component is reused externally, export only that component:
  ```typescript
  export { MyComponent } from './ui/MyComponent'
  ```
  NOT:
  ```typescript
  export { MyComponent } from './ui/MyComponent'
  export { internalHelper } from './lib/internalHelper' // ❌ Internal, not reused externally
  export { InternalComponent } from './ui/InternalComponent' // ❌ Internal, not reused externally
  export { myAtom } from './model' // ❌ Internal state, not reused externally
  ```

### No re-exports of shared through higher layers

The `entities`, `features`, `widgets`, and `pages` layers must **NEVER** re-export anything from `shared/*` — no shim files (files whose content is essentially `export ... from 'shared/...'`), no re-export lines in slice barrels (`export { X } from 'shared/...'`). This ban covers BOTH value and type re-exports. Consumers must import from `shared/*` directly at the point of use.

```typescript
// ❌ BANNED: shim file inside an entity
// src/entities/player/lib/audioPlayerData.ts
export { audioPlayerDataSchema } from 'shared/model'

// ❌ BANNED: barrel line in a feature
// src/features/app-update/index.ts
export type { UpdateState } from 'shared/model'

// ✅ CORRECT: direct import at the point of use
import { audioPlayerDataSchema, type UpdateState } from 'shared/model'
```

Exemptions (NOT violations): `src/shared/**` itself; `app/` entry files re-exporting pages for Expo Router (`export { X as default } from 'pages/...'`); `@x` segment files (same-layer cross-slice convention); re-exports of NON-shared code (e.g. widgets composing entities — legal downward direction).

Rationale: such re-exports hide real dependencies (the import path no longer shows the symbol lives in `shared`), pull heavy module graphs through barrels, and caused Metro require cycles (player ↔ listening-history incident, 2026-08: the shim `entities/player/lib/audioPlayerData.ts` had to be deleted and every consumer rewired to import directly from `shared/model`). See [`docs/architecture.md`](docs/architecture.md) → «Запрет реэкспортов shared через верхние слои». This ban is enforced by code review only — there is no automated guard (steiger cannot see shims because a shim is a legal downward import; depcruise only catches cycles that result).

## Reuse Before You Write (Utilities Policy)

Before writing typical or generic logic, search `shared/` **by concept, not by name** (`shared/lib`, `shared/ui`, `shared/model`). Then:

1. **Reusable utility exists** → use it.
2. **Missing, but the logic is generic** → add it to the appropriate `shared` slice with a co-located test, then use it.
3. **Inline stays inline** only for truly one-off, context-bound logic.

An inline re-implementation of an existing `shared` utility is a duplicate and must be refactored to the shared one.

Typical categories that always trigger the search: debounce/throttle, timers/intervals (including deferred calls that auto-clear on unmount), `null`/`undefined` type guards, collection/object emptiness checks, random values, formatting/parsing (time, numbers).

- **Enforcement:** process rule for agents and code review — there is no ESLint rule for it (yet).
- **knip interplay:** a utility lives only while features actually use it. Deliberately kept "spare" utilities must be listed in `ignore` of `knip.config.ts` with a justifying comment. Hoarding unused code "for later" is not allowed.

Full version (Russian): [`docs/conventions.md`](docs/conventions.md) → «Переиспользование утилит вместо инлайн-дублей».

## Code Style Guidelines

### Imports

```typescript
// Order: external → internal (FSD layers) → types → relative
import { useEffect } from 'react'
import { View } from 'react-native'
import { usePlayer } from 'entities/player'
import { COLORS } from 'shared/ui/theme'
import { type StyleProp, type ViewStyle } from 'react-native'
import { type PlaylistData } from 'shared/model'
import { localHelper } from './lib/helper'
```

- Use absolute imports for FSD layers: `'entities/*'`, `'features/*'`, `'shared/*'`, `'widgets/*'`, `'pages/*'`. This absolute form is for OTHER layers importing `shared`. INSIDE `src/shared/**`, all shared-to-shared imports are relative (`'../../model/network'`), never `'shared/*'` — enforced by ESLint (`no-restricted-imports`).
- **Named type imports are always inline**: `import { type Foo, bar } from 'some/module'` — including when the module is imported purely for types (`import { type Foo } from 'some/module'`). The standalone `import type { Foo } …` form is **banned**; a standalone `import type` remains ONLY for default (`import type z from 'zod'`) and namespace (`import type * as NS from 'some/module'`) type imports. Enforced by `@typescript-eslint/consistent-type-imports` (`fixStyle: 'inline-type-imports'`) with `import/no-duplicates` (`prefer-inline: true`), plus a `no-restricted-syntax` ban on `ImportDeclaration[importKind='type']:has(ImportSpecifier)`; `yarn lint:fix` merges split type/value imports.
- No relative imports across layers (enforced by ESLint)
- Imports are alphabetically sorted (perfectionist plugin)

### Export on demand

Never add an `export` — a declaration export or a barrel re-export line — until another module actually imports that symbol. Helpers, types, atoms, constants and components used only inside their own file stay module-private: an export without a consumer is dead API surface that gets deleted, not hoisted "for later". This extends the **Export only public API** barrel rule above to **every** file, not just barrels.

```typescript
// ❌ Nothing imports buildLabel — it stays module-private
export const buildLabel = (name: string) => `Sermon: ${name}`
```

- **Enforcement:** `yarn check:unused` (knip) reports unused exports — treat every hit as a review error and delete the export (or the whole file when nothing is left to export). A deliberately kept "spare" export must be listed in `ignore` of `knip.config.ts` with a justifying comment, like a spare utility.

### Component Style

```typescript
// Use arrow functions as named exports (preferred)
export const MyComponent = ({ prop1, prop2 }: MyComponentProps) => {
  return <View>...</View>
}
```

- **CRITICAL:** `export default` should ONLY be used in the `app/` folder for Expo Router entry points
- In all other folders (src/pages/, src/widgets/, src/features/, src/entities/, src/shared/), use ONLY named exports
- Arrow functions preferred over function declarations
- Use `export const` for named exports
- Max 130 lines per file (enforced by ESLint)
- Self-closing components required: `<View />` not `<View></View>`
- **UI components live in `ui/` segment:** Every slice (pages, widgets, features, entities) places its UI components and their co-located tests inside the `ui/` folder, never at the slice root
- **One component or hook per file:** Each component and hook gets its own file — helper components (e.g. `HistorySeparator`, `SearchRowSeparator`) must not be declared inside another component's file
- **Skeletons go through the Composition API:** a component's skeleton is attached as a static property next to its declaration (`Slider.Skeleton`, `SliderItem.Skeleton`, `SliderItemText.Skeleton`, `TracksListItem.Skeleton`, `AdminSermonRow.Skeleton`) and consumers use `Parent.Skeleton` — never a direct import of the skeleton file. Only the file declaring the static may import it (plus another skeleton composing it). See `docs/conventions.md` → «Скелетоны — только через Composition API».

### Formatting

- Single quotes for strings
- No semicolons
- 2 spaces indentation
- Trailing commas always (except JSON files)
- Arrow parens: avoid when single param
- Print width: 100 characters
- JSX: single quotes, bracket on new line
- Platform-specific line endings (LF on Unix, CRLF on Windows)

### Linting Requirements and Best Practices

When fixing linting errors, follow these guidelines:

1. **Max Lines Limit (130 lines)**:
   - When a file exceeds the 130-line limit, **decompose** code into smaller, focused pieces
   - Extract large components into sub-components
   - Extract complex logic into helper functions/hooks
   - Extract repetitive patterns into utilities
   - **DO NOT** remove blank lines between logical blocks to reduce line count
   - Maintain readability through proper separation of concerns

2. **Duplicate String Warnings**:
   - Extract duplicate strings into named constants at the top of the file
   - Use descriptive names: `TEST_ID`, `SLIDER_ITEM_ID`, `ERROR_MESSAGE`, etc.
   - Place constants before component/function declarations

3. **General Principles**:
   - **Readability first**: Better to have more well-named, focused functions than one monolithic file
   - **Decomposition over compression**: Extract logic rather than remove spacing
   - **Preserve logical separation**: Blank lines between logical blocks are intentional and should be kept

**Example of proper decomposition:**

```typescript
// ❌ BAD: Removing blank lines to fit line limit
const MyComponent = () => {
  const data = fetchData()
  const transformed = transformData(data)
  const filtered = filterData(transformed)
  return <List items={filtered} />
}

// ✅ GOOD: Decomposing into focused functions
const useFilteredData = () => {
  const data = fetchData()

  const transformed = transformData(data)

  return filterData(transformed)
}

export const MyComponent = () => {
  const filteredData = useFilteredData()

  return <List items={filteredData} />
}
```

**Mandatory `yarn check:unused`.** Alongside `yarn lint` and `yarn check:types`, every code change MUST run `yarn check:unused` (knip) and keep it at **zero findings**. Treat any finding as a review error: delete the export (or the whole file when nothing is left to export), or justify it via `ignore` in `knip.config.ts` with a comment. See «Export on demand» above.

**Lint-fix escalation** (strictly in this order):

- `yarn lint:fix` — auto-fix everything ESLint can
- `yarn prettier:write` — formatting pass
- Whatever still remains — manual fixes by the coding agent (following the decomposition rules above: extract components/helpers, do NOT squeeze lines or remove blank lines)
- After all steps, run `yarn lint` to verify zero errors remain, then `yarn check:types` to ensure no type errors were introduced

### Types

```typescript
// Prefer interfaces for props
interface MyComponentProps {
  title: string
  onPress?: () => void
}

// Use type for unions/intersections
type Status = 'loading' | 'success' | 'error'

// Use const assertions for constants
export const COLORS = {
  primary: '#f16031',
  white: '#fff',
} as const
```

### Inline props types unless reused

If a component's props type is not reused anywhere else — no other component, no test building the props object — write it inline in the component signature instead of extracting a standalone `interface`/`type`. Extract it only when it is genuinely reused; a test that constructs the props object counts as reuse.

```typescript
// ❌ Single-use type: a named export nobody imports is dead API surface
interface SermonCardProps {
  title: string
}

// ✅ Inline until a second consumer appears
export const SermonCard = ({ title }: { title: string }) => <Text>{title}</Text>
```

### Type Assertions (`as`)

**`as` type assertions are BANNED in production code (`src/`).** Type mismatches must be fixed at boundaries, not bypassed.

**Allowed exceptions:**

- `as const` — compile-time literal narrowing (not a runtime suppression)
- `as unknown` — only as an intermediate step before zod validation (e.g., `JSON.parse(raw) as unknown` before `schema.parse()`)
- `as` in test files (`*.test.ts`, `*.test.tsx`) — acceptable when truly necessary, but minimize even in tests

**What to do instead of `as`:**

1. **Fix at mapper boundaries** — normalize API responses where data enters the domain:

   ```typescript
   // ❌ BAD: null enters the domain, `as` hides it downstream
   artwork: apiSermon.artwork // API may return null

   // ✅ GOOD: normalize at the boundary — honest null, not a fake empty string
   // (domain type is `string | null`; consumers handle null: placeholder, fallback)
   artwork: apiSermon.artwork ?? null
   ```

2. **Construct new objects with narrowed types** instead of casting:

   ```typescript
   // ❌ BAD: `as` hides that SermonData ≠ AudioPlayerData
   return nextTrack as AudioPlayerData

   // ✅ GOOD: construct a new object, TypeScript narrows via truthiness check
   return { ...nextTrack, audioUrl: nextTrack.audioUrl }
   ```

3. **Fix zod schemas** — if a field can be null from the API, declare it honestly with `.nullable()` so the domain type is `string | null`. Do NOT normalize null to a fake value like `''` (empty string is also invalid — it just moves the lie downstream)

**Rationale:** `as` suppresses TypeScript's type checking at runtime. When the assumption behind `as` is wrong (e.g., API returns `null` where the type says `string`), the code compiles but crashes at runtime. This was a root cause of Issue #45 crashes.

### Native Module Boundary

Values passed to native modules must be validated at the JS boundary.

- For URIs use `hasUriProtocol` from `shared/lib/app-icon` — native `java.net.URL` casts throw on protocol-less values (`MalformedURLException`).
- Wrap native calls that can throw in try-catch + `reportError`. Cosmetic features (lock screen artwork, metadata) must never crash the app.
- expo-asset: `asset.uri`/`asset.localUri` may be bare asset names in release builds — validate before use.
- AsyncStorage data survives app updates — treat stored values as untrusted legacy input; validate at the read boundary.

**Rationale:** Issue #45 crash loop (protocol-less `assets_fallbackartwork` → `MalformedURLException` → uncaught throw → fatal). See [`docs/contracts/native-modules.md`](docs/contracts/native-modules.md).

### Styling

```typescript
// Use StyleSheet.create for styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
})

// Use themed constants from shared/ui/theme
import { COLORS, FONT_SIZES, INDENTS, RADIUSES } from 'shared/ui/theme'
```

### Naming Conventions

- **Components:** PascalCase (`PlayerControls.tsx`)
- **Utilities:** camelCase (`usePlayer.ts`, `timeConverters.ts`)
- **Constants:** SCREAMING_SNAKE_CASE (`CURRENT_AUDIO`)
- **Folders:** kebab-case (`sermon-player-controls`)
- **FSD segments:** camelCase (`lib/`, `ui/`, `model.ts`)

## State Management (Reatom)

This project uses Reatom for state management.

### Atoms

```typescript
// model.ts
import { atom, action } from '@reatom/framework'

export const currentAudioAtom = atom<AudioPlayerData | null>(null, 'currentAudioAtom')
```

### Actions

```typescript
// model.ts
export const setCurrentAudio = action(async (ctx, audio: AudioPlayerData) => {
  await AsyncStorage.setItem(CURRENT_AUDIO, JSON.stringify(audio))
  await ctx.schedule(() => {
    currentAudioAtom(ctx, audio)
  })
  return audio
}, 'setCurrentAudio')
```

### Usage in Components

```typescript
import { useAtom, useAction } from '@reatom/npm-react'

const currentAudio = useAtom(currentAudioAtom)[0]
const setCurrentAudio = useAction(setCurrentAudioAction)
```

### Root Provider

The Reatom context is set up in `app/_layout.tsx`:

```typescript
import { createCtx } from '@reatom/framework'
import { reatomContext } from '@reatom/npm-react'

const ctx = createCtx()

const RootLayoutWithProvider = () => (
  <reatomContext.Provider value={ctx}>
    <RootLayout />
  </reatomContext.Provider>
)
```

## Navigation

### Navigation Hooks

Navigation logic is centralized in `shared/routing/`:

```typescript
// shared/routing/useListenNavigation.ts
export const useListenNavigation = () => {
  const router = useRouter()

  const navigateToPlaylist = (playlist: PlaylistData) => {
    router.push({
      params: { playlist: JSON.stringify(playlist) },
      pathname: '/listen/playlist',
    })
  }

  return { navigateToPlaylist }
}
```

### Screen Re-export Pattern

```typescript
// app/(tabs)/listen.tsx
// NOTE: export default is ONLY allowed in app/ folder for Expo Router
export { ListenScreen as default } from 'pages/listen'

// src/pages/listen/ui.tsx
// NOTE: Use named exports, NOT default exports in src/ folder
export const ListenScreen = () => {
  // component implementation
}

// src/pages/listen/index.ts
export { ListenScreen } from './ui'
```

## Testing

### Test File Setup

- Test file naming: `ComponentName.test.tsx`
- Place test files next to the component
- **Temporary debug/diagnostic code is untested.** Flag-gated debug modules (e.g. `capsuleTravelDebug.ts`, `insetsDebug.ts`) live WITHOUT co-located tests even though they sit next to their modules: they are debt-tracked for removal, and tests on soon-deleted code are wasted effort. The `docs/debt.md` entry (rule 3 above) is the removal contract instead; keep the module behaviorally inert when the flag is off — a manual smoke with the flag on is enough.
- **Temporary debug/diagnostic code is NOT committed.** Debug modules and debug logging live as uncommitted working-tree changes while debugging; commits carry only the fixes, cleaned of debug logs and debug modules. Keep the removal note in the module header; if a `docs/debt.md` entry was opened for the diagnostic, it lands and is closed together with the fix commit (never before).
- Jest preset: `jest-expo`
- Setup file: `__mocks__/@react-native-async-storage/async-storage.js`

### Test Patterns

```typescript
import { render } from '@testing-library/react-native'

jest.mock('../lib/usePlayer', () => ({
  usePlayer: jest.fn(),
}))

let mockedUsePlayer = usePlayer as jest.MockedFunction<typeof usePlayer>

describe('<PlayerControls>', () => {
  beforeEach(() => {
    mockedUsePlayer.mockReturnValue(mockUsePlayerReturnValue)
  })

  test('PlayerControls renders correctly', () => {
    // Prefer accessibility queries (text, role, label) over testID
    const { getByRole } = render(<PlayerControls {...props} />)
    expect(getByRole('button', { name: /play/i })).toBeTruthy()
  })
})
```

### Testing Guidelines

- **Never use `testID` when role/label/text can identify the element**: query elements by text (`getByText`), role/label (`getByRole`, `getByLabelText`, `aria-label`) first. `testID` duplicates identity already expressed via accessible name/role and doesn't verify real accessibility. It is acceptable only when text/role genuinely don't apply (e.g., an unnamed container without text). Icon-only buttons get their identity from a mandatory `accessibilityLabel` — `IconButton` enforces this at the type level (`testID?: never`)
- Extended matchers (`toHaveStyle`, `toHaveTextContent`, `toBeDisabled`, `toBeExpanded`, `toBeSelected`, …) are built into `@testing-library/react-native` v12.4+ and auto-registered on import — no `extend-expect` import needed. `toHaveTextContent` defaults to an **exact** string match (jest-native defaulted to substring); pass `{ exact: false }` for a substring assert.
- Mock external dependencies and hooks
- Use `beforeEach` to reset mock state
- **`yarn test` caveat:** the script filters with `--changedSince=origin/main`, so if the working diff contains no test files it reports "No tests found" — that is expected behavior, not a failure. The ban on calling `testFinal`/`jest` directly still stands.
- **Server responses in tests come from the generated `<area>Mocks` namespace factories** (`sermonsMocks`, `playlistsMocks`, `sectionsMocks`, `filesMocks`, `usersMocks`, `authMocks`), imported through the `'shared/api/generated'` barrel; deep imports into `*.faker` modules are banned. Faker values are random (types are fixed, values are not): derive assertions FROM the mock instance (`expect(...).toEqual(dto)`, `getByText(dto.title)`) instead of hardcoding literals faker controls. Need a specific field (null artwork, exact duration, order)? Call the factory once, then override/mutate that field on the returned typed object — never hand-build a whole DTO. Each factory call yields a different random dataset: reuse one instance when the tested code fetches twice, or assert inequality deliberately.

  ```typescript
  // ❌ wrong
  import { getSectionControllerFindOneResponseMock } from 'shared/api/generated/sections/sections.faker'

  // ✅ right
  import { sectionsMocks } from 'shared/api/generated'

  const createSectionEntity = (itemsRows: null | number) =>
    sectionsMocks.getSectionControllerFindOneResponseMock({ itemsRows })
  ```

  `jest.mock` factories are hoisted above imports and may only reference `mock`-prefixed bindings: alias the namespace factory with a `mock` prefix (e.g. `const mockCreateDistinctValuesResponse = sermonsMocks.getSermonControllerGetDistinctValuesResponseMock`) instead of falling back to a deep import path.

- Domain/UI fixtures (`SermonData`, `PlaylistData`, `SectionData`, `AudioPlayerData`) are not server DTOs — keep building them directly.

## Error Handling

```typescript
// Use try-catch for async operations
useEffect(() => {
  const fetchData = async () => {
    try {
      const data = await api.getData()
      setData(data)
    } catch (error) {
      console.error('Error fetching data:', error)
    }
  }
  void fetchData()
}, [])
```

Note: `console.log` is warned in ESLint; use `console.warn` or `console.error`.

## Pre-commit Hooks

Husky + lint-staged runs on every commit:

```bash
# .husky/pre-commit
yarn lint:staged && yarn check:types && yarn check:patches
```

Runs ESLint fix + Prettier on staged files, then TypeScript check, then the patch guard (`check:patches`).

**.husky/commit-msg** validates the conventional-commit message (commitlint) and appends the DCO `Signed-off-by:` trailer.

**Never bypass.** NEVER pass `--no-verify`/`-n` to `git commit`; never skip, disable or tamper with the `commit-msg` hook. If a hook fails, fix the underlying issue — lint-staged findings in the files you touched, type errors, patch drift — and re-commit. Never weaken the check instead. The `commit-msg` hook is what adds `Signed-off-by:`, so a bypassed commit is an unsigned commit that fails the DCO gate.

## Commit Convention

Conventional commits with these types:

- `feat` - New feature
- `fix` - Bug fix
- `refactor` - Code change without feature/fix
- `test` - Adding/modifying tests
- `docs` - Documentation only
- `style` - Formatting only
- `chore` - Maintenance tasks
- `build` - Build system changes
- `ci` - CI configuration changes
- `perf` - Performance improvements
- `revert` - Reverting changes

Max header length: 100 characters

Commit messages are English only (header and body) — see [`docs/conventions.md`](docs/conventions.md).

- Hooks must pass on every commit — no `--no-verify`/`-n`, never skip `commit-msg`.
- Every commit message ends with a `Signed-off-by:` trailer, added by the `commit-msg` hook. When amending, use `git commit --amend -s` so the trailer is refreshed.
- Reason: on 2026-11-20 six commits landed unsigned via `--no-verify` and the history had to be rewritten and force-pushed.

## Key Dependencies

- **Navigation:** expo-router, @react-navigation/\*
- **State:** @reatom/npm-react, @reatom/framework
- **Audio:** expo-audio
- **HTTP:** axios
- **Storage:** @react-native-async-storage/async-storage
- **Book parsing:** xml-js (FB2 format)

## Multi-Platform Navigation & Interaction

When implementing, adding or removing any element that can affect navigation or interactivity, ALL platforms (phone, tablet, Android TV, desktop web) and ALL interaction modes (touch, keyboard, D-pad remote) must behave correctly on that element — from the first commit, not retroactively. Recurring checks:

- focusability and focus indication for every mode;
- touch/gesture priority vs focus;
- invisible-for-touch zones are keyboard/D-pad UNFOCUSABLE by default and become focusable only on explicit product request (precedent: the playlist-page invisible open-search button);
- menu-key semantics (`MENU` on the remote, `Enter`/`OK` activation);
- escape routes and Back behavior;
- Autofocus on mount/launch: only on pointerless D-pad/keyboard-primary platforms (Android TV); mouse or touch presence disables autofocus.

Mirror: [`docs/conventions.md`](docs/conventions.md) → «Мультиплатформенная навигация и интерактивность».

## Platform-Specific Code

Use `.native.ts` and `.web.ts` extensions for platform-specific implementations:

```
src/entities/player/lib/PlayerService/
├── index.ts        # Default export
├── index.native.ts # React Native implementation
└── index.web.ts    # Web implementation
```

## Package Manager

**IMPORTANT:** This project uses **yarn** as the package manager. Always use yarn instead of npm for all operations:

- Install dependencies: `yarn` or `yarn install`
- Add packages: `yarn add <package>`
- Add dev packages: `yarn add -D <package>`
- Run scripts: `yarn <script>`
- Run CLI tools: `yarn <tool>` (e.g., `yarn jest`)
  Do NOT use npm or npx commands.

## Gotchas

1. **AsyncStorage Mock:** Must be mocked in `__mocks__/` for tests
2. **Generated API Code:** everything under `src/shared/api/generated/` is auto-generated except `index.ts`, which is hand-written (orval skips it via `indexFiles: false`; the `delete-generated-api-files` script also preserves it). It includes:
   - Axios API functions (auth, sermons, playlists, sections, files, users)
   - Zod schemas for runtime validation
   - Faker data factories (`get*ResponseMock`) — source of server responses in tests
   - TypeScript types (exported as APITypes)
3. **Reanimated v4 worklets:** never call JS-side functions (React state setters, callbacks) synchronously from worklet/animation callbacks (`withTiming` completion, `useAnimatedReaction`, gesture handlers) — it throws "Tried to synchronously call a Remote Function". Use `scheduleOnRN` from `react-native-worklets`. `runOnJS` is DEPRECATED — do not use it in new code (see docs/conventions.md).

## API Usage

The project uses Orval for API code generation. The generated API is located in `src/shared/api/generated/` and includes:

- **APITypes**: All TypeScript types from the OpenAPI schema
- **API Functions**: Axios-wrapped functions for all endpoints
- **Zod Schemas**: Runtime validation schemas
- **Faker data factories**: `get*ResponseMock` (Orval FAKER generator) — source of server responses in tests via `<area>Mocks`; MSW is not used (no dependency, no runtime mocking)

### Example Usage

```typescript
import { API } from 'shared/api'
import type { APITypes } from 'shared/api/generated'

// Use generated API functions
const result = await API.getAllSermons()

// Use types
const sermon: APITypes.SermonEntity = result.data.sermons[0]

// Use Zod schemas for validation
import { createSermonBody } from 'shared/api/generated/API'
const validated = createSermonBody.parse(sermonData)
```

### Token Management

The project uses AsyncStorage for token storage with automatic refresh token mechanism:

```typescript
import { tokenStorage } from 'shared/api/axiosInstance'

// Set tokens
await tokenStorage.setTokens(accessToken, refreshToken)

// Get access token
const token = await tokenStorage.getAccessToken()

// Clear tokens (logout)
await tokenStorage.clearTokens()
```

3. **FSD Insignificant Slice:** Rule set to 'warn' - single-use features should be relocated eventually
4. **No Semicolons:** Project uses no semicolons, enforced by ESLint
5. **React 19:** Project uses React 19
6. **Expo SDK 58:** Using Expo SDK 58 (RN 0.88)
