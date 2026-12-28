# Tasks: Сущность Проповедник

**Tests**: включены (TDD обязателен). Коммиты после каждой задачи/группы, conventional commits.

## Phase 1: Setup

- [ ] T001 [P] Verify published spec 0.26.1 reachable and client regenerated (commit `1a642d1` exists); confirm `preachersApi`/`preachersMocks`/`preachersSchemas` exported from `shared/api/generated`

## Phase 2: Foundational

- [ ] T002 [P] TDD: `src/entities/preacher/` — `PreacherItem` + `mapPreacherEntityToPreacherItem` (id/name/avatar) + `usePreachers` hook (GET /preachers, search param, pagination as existing list patterns) + tests (fixtures from `preachersMocks`)
- [ ] T003 [P] TDD: extend `src/shared/model/domain/common.ts` SermonShape with optional `preachers` (array of {id, name, avatar|null}) and `src/entities/sermon/lib/mappers/mapSermonEntityToSermonData.ts` to map `apiSermon.preachers` → domain; mapper tests
- [ ] T004 [P] TDD: extend playlist mappers (`mapPlaylistEntityToPlaylistData`, `mapSectionPlaylistToPlaylistData`) + `playlistDataSchema` (server-only optional fields `durationSeconds`, `preachers`) + mapper tests (0.26.1 shapes from `playlistsMocks`/`sectionsMocks`)

## Phase 3: US1 — Серверные агрегаты в сводке (P1)

- [ ] T005 [P] [US1] Failing tests: playlist screen source exposes summary from server aggregates when present; local fallback uses `computePlaylistSummary`/`getPlaylistPreachers`
- [ ] T006 [US1] Implement summary derivation in the playlist screen source + change `PlaylistSummaryFooter` props to receive computed summary (`count`, `totalDurationSeconds`, `preachers`) instead of raw sermons; update footer tests (depends: T005, T004)

## Phase 4: US2 — Админ «Проповедники» (P1)

- [ ] T007 [P] [US2] TDD: `src/pages/admin-preachers/` catalog (list rows avatar/placeholder + name, search, pagination, `PlaylistList`-like or covers-catalog pattern — mirror `admin-covers`), `usePreachers` wiring, create/delete actions
- [ ] T008 [US2] TDD: `src/pages/admin-preachers/` editor (`[id]/edit` + `new`): name input, CoverPicker preview/attach via `coverId`, save (`preacherControllerCreate/Update`), delete with unlink note
- [ ] T009 [US2] Routes `app/admin/preachers.tsx`, `app/admin/preachers/[id]/edit.tsx`, `usePreachersScreens` registration in `app/admin/_layout.tsx`, entry row «Проповедники» in `AdminMoreActions` (+ tests) (depends: T007, T008)

## Phase 5: US3 — Страница проповедника по uuid (P1)

- [ ] T010 [US3] TDD: `usePreacherPlaylistSource` uuid mode (`GET /preachers/{id}/sermons`) + artist fallback (resolve via `GET /preachers?search=` exact name match); route param `preacher` accepted alongside `artist`; navigation helpers accept uuid (`navigateToPreacherPlaylist({ preacher } | { artist })`); screen tests (depends: T002)

## Phase 6: US4/US5 — Поиск (P2)

- [ ] T011 [P] [US4] TDD: preacher hints (`PreacherHint`) render avatar/placeholder + name in suggestions rows; hint tap → preacher page by uuid (depends: T010)
- [ ] T012 [P] [US5] TDD: preacher results from `GET /preachers?search=` (replace `collectMatchingPreachers`), row shows avatar/placeholder + name, tap → uuid page (depends: T010)
- [ ] T013 [US5] `SearchPreacherRow` gains avatar/placeholder + preacher id props; remove artist-only usages (depends: T012)

## Phase 7: US6 — Форма проповеди (P3)

- [ ] T014 [US6] TDD: sermon form preacher multi-picker (catalog picker by `usePreachers`), payload `preacherIds`, prefill from `sermon.preachers` on edit (depends: T003, T002)

## Phase 8: Polish

- [ ] T015 [P] Docs: `docs/features/preachers.md` (новый модуль: домен, админка, поиск), updates to `docs/features/navigation.md`, `docs/contracts/rest-api.md`, `docs/screens/*` для затронутых экранов
- [ ] T016 [P] Changelog: `CHANGELOG.md` [Unreleased] + fastlane en/ru (≤500 с линком, дополнение)
- [ ] T017 Onboarding: `whatsNew` шаги про админ-проповедников и поиск с аватарками (если релизная заметка уместна)
- [ ] T018 Final verification (ORCHESTRATOR-ONLY, single run): lint/types/unused/fsd/circular/full test; failures routed back

## Dependencies & Execution Order
- Phase 1 → Phase 2 (T002–T004 parallel) → US1 (T005–T006) → US2 (T007–T009) ∥ US3 (T010) → US4/US5 (T011–T013) → US6 (T014) → Polish (T015–T018)
- T013 зависит от T010 (uuid-переходы); T014 от T002+T003.

## Implementation Strategy
- MVP: Phase 1–3 (агрегаты в сводке) + Phase 4 (админка) — можно демонстрировать без поиска.
- Каждый US — отдельный коммит; full verification один раз в конце (оркестратор).
