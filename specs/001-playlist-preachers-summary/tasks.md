# Tasks: Итоги плейлиста и проповедники

**Input**: Design documents from `specs/001-playlist-preachers-summary/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/rest-api.md, quickstart.md

**Tests**: включены — TDD обязателен в этом репозитории (AGENTS.md, Iron Law): тесты пишутся первыми и падают до имплементации.

**Organization**: фазы по user stories из spec.md; задачи по одному логическому куску с точными путями.

## Format: `[ID] [P?] [Story] Description`

- **[P]** — можно параллельно (разные файлы, нет зависимостей)
- **[Story]** — user story: US1 сводка, US2 слайдер проповедников, US3 список проповедников, US4 страница проповедника
- **Коммит**: после каждой задачи или логической группы (conventional commits, хуки должны проходить)

---

## Phase 1: Setup

- [ ] T001 [P] Fix nested-backtick row in `specs/001-playlist-preachers-summary/data-model.md` («App Links path»): заменить на обычный инлайн-код `+ /listen/preacher-playlist`
- [ ] T002 Create branch `feat/playlist-preachers` in this worktree (`git checkout -b feat/playlist-preachers`), run `yarn install`, commit all `specs/001-playlist-preachers-summary/` artifacts + `.specify/feature.json` as `docs(spec): add spec and plan artifacts for playlist summary & preachers (#165)`

---

## Phase 2: Foundational (blocking prerequisites)

**⚠️ CRITICAL**: никакая user story не начинается до завершения этой фазы.

- [ ] T003 [P] TDD: failing tests then `src/shared/lib/pluralize.ts` (русские формы 1/2-4/5+ для «проповедь/минута/час»-стиля форм) + `src/shared/lib/pluralize.test.ts`; rewire duplicates `src/pages/admin-playlist-detail/ui/PlaylistDetailHeader.tsx` and `src/pages/admin-playlists/ui/AdminPlaylistRow.tsx` to the shared helper
- [ ] T004 [P] TDD: failing tests then `src/shared/lib/durationText.ts` + `durationText.test.ts` (input: seconds; output «X часов Y минут»; russian plural forms; whole hours → no minutes; zero minutes → hours only; <1 hour → minutes only)
- [ ] T005 [P] TDD: failing tests then `src/entities/sermon/lib/preacherDisplay.ts` + `preacherDisplay.test.ts` (`shortName`: «Вовк Андрей Александрович» → «Вовк А.А», 2 tokens → «Фамилия И.», 1 token → as-is; `initials`: up to 2 letters)
- [ ] T006 [P] TDD: failing test in `src/shared/ui/slider/slider.test.tsx` (numeric `borderRadius` produces explicit radius) then extend `borderRadius: boolean | number` in `src/shared/ui/slider/slider-item/slider-item.tsx` (+ types + pass-through `SliderItemCard`), backward compatible boolean behavior
- [ ] T007 [P] API contract + backend: in `slovo-propovedi-docs/openAPI.yaml` add nullable `duration` (integer seconds) to `SermonEntity`, `PlaylistSermon`, optional in `CreateSermonDto`, `UpdateSermonDto`; in `slovo-propovedi-backend`: `sql/migrations/020_add_sermon_duration.sql` (+ mirror into `sql/bootstrap.sql` + row in `docs/db.md`), `duration` column in `src/sermon/entities/sermon.entity.ts`, optional `duration` in `src/sermon/dto/*` (create/update), duration in `PlaylistSermon` projection in `src/sermon/sermon.service.ts`, `npm run gen:schemas`, idempotent `scripts/backfill-sermon-durations.mjs` (music-metadata over MinIO stream)
- [ ] T008 Mobile API regeneration: `yarn api:generate`; add `durationSeconds: number | null` to `SermonData` in `src/entities/sermon/model/sermon.ts`; map at the boundary in `src/entities/sermon/lib/mappers/mapSermonEntityToSermonData.ts`; update affected sermon mapper tests (depends: T007)
- [ ] T009 Admin duration input: compute duration on audio file pick in the admin sermon form (expo-audio on native / HTMLAudio on web — locate via `src/widgets/admin-form-pickers/lib/useFileUpload.ts` and the admin sermon form slice) and send `duration` in create/update DTO; targeted tests (depends: T007, T008)

**Checkpoint**: контракт, данные и хелперы готовы — user stories можно начинать.

---

## Phase 3: User Story 1 - Итоговая сводка в конце плейлиста (P1) 🎯 MVP

**Goal**: черта + «N проповедей[, X часов Y минут]» + контейнер сводного блока внизу списка плейлиста.

**Independent Test**: открыть плейлист с проповедями, прокрутить до конца — блок виден; числа корректны; пустой плейлист — блока нет.

- [ ] T010 [P] [US1] Failing tests `src/pages/playlist/lib/playlistSummary.test.ts` (count; totalDurationSeconds; isComplete=all durations present; all-or-nothing rule per FR-002)
- [ ] T011 [US1] Implement `src/pages/playlist/lib/playlistSummary.ts` (uses T004 helpers; input: SermonData[] with durationSeconds) (depends: T010, T004, T008)
- [ ] T012 [P] [US1] Failing tests `src/pages/playlist/ui/PlaylistSummaryFooter.test.tsx` (divider visible; text «N проповедей[, X часов Y минут]» with pluralization; pastel background `withAlpha(primary, 0.12)`; renders slider children; empty playlist → renders nothing)
- [ ] T013 [US1] Implement `src/pages/playlist/ui/PlaylistSummaryFooter.tsx`: container wrapped in `PlaylistPullBlock`, divider (palette separator color, `SLIDER_REST_INSET` margins), summary line (`pluralize` + `durationText`), background per research D6, children slot for the slider (depends: T012, T003, T004, T011)
- [ ] T014 [US1] Wire into `src/pages/playlist/ui/PlaylistTrackList.tsx` `ListFooterComponent = [<PlaylistSummaryFooter/>][<PlaylistPullFooterReserve/>]`; pass unfiltered tracks through `PlaylistScreenContent`/`PlaylistScreenContent.types.ts` (already available as `search.allTracksData`); keep reserve after the block (depends: T013)

**Checkpoint**: сводка работает и проверяется независимо (кроме слайдера).

---

## Phase 4: User Story 2 - Проповедники в этом плейлисте (P1)

**Goal**: горизонтальный слайдер круглых карточек с инициалами и подписью «Фамилия И.О.» на пастельном фоне.

**Independent Test**: плейлист с ≥2 проповедниками — уникальные карточки в порядке следования; тап по заголовку пока не требует US3 (onPressTitle wired in US3).

- [ ] T015 [P] [US2] Failing tests `src/pages/playlist/lib/playlistPreachers.test.ts` (unique by exact artist string; order of first appearance; blank/whitespace artist excluded; shortName captions per data-model)
- [ ] T016 [US2] Implement `src/pages/playlist/lib/playlistPreachers.ts` (uses `preacherDisplay` from T005) (depends: T015, T005)
- [ ] T017 [US2] Slider integration in `src/pages/playlist/ui/PlaylistSummaryFooter.tsx`: `Slider` with title «Проповедники в этом плейлисте», items = preachers, `borderRadius: cardWidth/2` (numeric from T006), `artworkIcon` = round View `withAlpha(primary, 0.18)` with centered initials; loading state via `Slider.Skeleton`; `onPressTitle` prop exposed (wired in T021) (depends: T016, T006, T014)

**Checkpoint**: сводный блок полный (текст + слайдер), кнопка заголовка пока без маршрута.

---

## Phase 5: User Story 3 - Страница «Проповедники плейлиста» (P2)

**Goal**: страница-список всех проповедников плейлиста по образцу `pages/playlist-list`.

**Independent Test**: тап по заголовку слайдера открывает список; тап по строке ведёт на страницу проповедника (US4); Back работает.

- [ ] T018 [P] [US3] Failing tests `src/pages/playlist-preachers/ui/` screen test (rows with full names; press navigates; resolves playlist from params like `src/pages/playlist-list/ui/PlaylistListScreen.tsx` pattern)
- [ ] T019 [US3] Routes: `app/(tabs)/listen/playlist-preachers.tsx` + mirror in `app/(tabs)/search/playlist-preachers.tsx` + Stack.Screen registration in both `_layout.tsx` (transparent header, Back по образцу playlist-list); implement `src/pages/playlist-preachers/` slice (screen + test + barrel) (depends: T018)
- [ ] T020 [US3] Wire slider title press (from T017) to `router.push({ pathname: '/listen/playlist-preachers', params: { playlist: id } })` via a navigation helper (по образцу `useListenNavigation`); row press navigates to `/listen/preacher-playlist?artist=…` (US4 route) (depends: T019, T017)

**Checkpoint**: полный путь плейлист → список → проповедник.

---

## Phase 6: User Story 4 - Страница проповедника-плейлиста (P2)

**Goal**: копия страницы плейлиста для проповедника (виртуальный плейлист), свой маршрут + шаринг.

**Independent Test**: карточка/строка открывает страницу проповедника: полное имя, брендированная заглушка в хиро, нет блока проповедников и кнопок между заголовком и описанием; тап по проповеди — стандартная модалка; ссылка открывает страницу.

- [ ] T021 [P] [US4] Failing tests `src/pages/preacher-playlist/` (virtual playlist assembly: title = artist full name; artwork = brand fallback `BRAND_IMAGE_SOURCE`/CoverImage fallback; sermons of that artist; hero buttons + preachers block hidden)
- [ ] T022 [US4] Implement `src/pages/preacher-playlist/` slice: data hook + screen reusing `PlaylistScreenContent`/`PlaylistTrackList` (research D8); menu mapping per research D9 (keep per-sermon actions: offline cache, add-all-to-playlist, share page link; drop playlist-only: publish, clear); loading/error state «Проповедник не найден» по образцу `src/pages/preacher/ui/PreacherScreen.tsx`; standard sermon action modal comes with reused content (depends: T021)
- [ ] T023 [US4] Routes: `app/(tabs)/listen/preacher-playlist.tsx` + mirror in `app/(tabs)/search/preacher-playlist.tsx` + Stack.Screen registration; header title = artist via `useHeaderTitle` (depends: T022)
- [ ] T024 [P] [US4] TDD: failing test then `src/pages/preacher-playlist/lib/buildPreacherPlaylistShareUrl.ts` (`${ENV.webUrl}/listen/preacher-playlist?artist=<encoded>`, по образцу `src/pages/playlist/lib/buildPlaylistShareUrl.ts`) + интеграция в share flow страницы (depends: T022)
- [ ] T025 [US4] App Links: add `/listen/preacher-playlist` path in `plugins/flavorManifests.ts`; run `npx expo prebuild --platform android --clean`; verify `git status android/` shows only expected churn; commit regenerated `android/`; report exact command `yarn run:android` for the USER to build (never build) (depends: T023)

**Checkpoint**: страница проповедника полностью функциональна, включая шаринг.

---

## Phase 7: Polish & Cross-Cutting

- [ ] T026 [P] Documentation (same PR): update `docs/screens/playlist.md`, add screen docs for the two new pages (format per `docs/screens/README.md`), update `docs/contracts/rest-api.md` (duration field + preacher link), `docs/features/` navigation notes if flows changed
- [ ] T027 [P] Changelog: `CHANGELOG.md` note under `## [Unreleased]` (`### Added`) + `fastlane/metadata/android/en-US/changelogs/unreleased.txt` + `ru` (≤500 chars with appended link, append, never delete)
- [ ] T028 Onboarding: add `whatsNew` steps for the summary footer + preacher pages in `src/features/onboarding/lib/scenarioData/whatsNew.ts` (content fingerprint gate handles re-show)
- [ ] T029 Final verification pass (ORCHESTRATOR-ONLY, single dedicated run, never parallel with another full run): `yarn lint`, `yarn check:types`, `yarn check:unused`, `yarn check:fsd`, `yarn check:circular`, `yarn test --watch=false`; failures routed back to the responsible agent
- [ ] T030 Device check (USER): `yarn run:android`, walk through `specs/001-playlist-preachers-summary/quickstart.md` manual scenarios incl. TV after release install

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 (T002 before any code task: branch + node_modules for commit hooks)
- Phase 2: T003–T007 parallelizable ([P]); T008 after T007; T009 after T007/T008
- US1 (T010–T014) after Phase 2; US2 (T015–T017) after US1 footer skeleton; US3 after US2 (slider title press); US4 after US3 target route naming (T019 route file names can be agreed up front so US4 tasks don't block)
- T025 (prebuild) near the end of US4; docs/changelog/onboarding last

## Parallel Example

```text
Batch A (Phase 2): T003, T004, T005, T006, T007 — different files/repos, safe in parallel
Batch B (US1): T010 ∥ T012 (tests first), then T011 → T013 → T014
Batch C (US3 tests): T018 ∥ T021 (US4 tests) — different slices
```

## Implementation Strategy

- **MVP first**: Phase 1 + 2 + US1 → validate independently (summary visible with correct numbers)
- **Incremental**: US2 (slider) → US3 (list page) → US4 (preacher page) → polish
- Commits per task/group, conventional messages, hooks must pass (T002 ensures node_modules present)
