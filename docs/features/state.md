# Состояние (Reatom)

**Стек:** `@reatom/framework`, `@reatom/npm-react`

## Reatom в проекте

Состояние строится на атомах и экшен-атомах (`action`). Единый контекст:

- `ctx` — `src/shared/lib/reatom-ctx/ctx.ts` (экспорт через `src/shared/lib/reatom-ctx/index.ts`).
- Провайдер — `app/_layout.tsx`: `<reatomContext.Provider value={ctx}>`.
- В компонентах — хуки `useAtom`, `useAction`, `useCtx` из `@reatom/npm-react`.

## Карта атомов по слоям

| Слой              | Файл                                        | Атомы / экшены                                                                                                                                                                                            | Назначение                                           |
| ----------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| entities/player   | `src/entities/player/model.ts`              | `currentAudioAtom`, `currentPlaylistAtom`, `isPlayingAtom`, `positionAtom`, `durationAtom`, `volumeAtom`, `isBufferingAtom`, `isSeekingAtom`, `pauseTypeAtom`, `repeatModeAtom` + set-экшены              | состояние плеера                                     |
| entities/player   | `src/entities/player/playback-rate.ts`      | `playbackRateAtom` + `setPlaybackRateAction`                                                                                                                                                               | скорость воспроизведения                             |
| entities/player   | `src/entities/player/playerSheet.ts`        | `isPlayerExpandedAtom`, `openPlayerSheetAction`, `closePlayerSheetAction`                                                                                                                                 | развёрнут/свёрнут плеер                              |
| entities/player   | `src/entities/player/lib/download-model.ts` | `downloadProgressAtom`, `isDownloadingAtom`, `downloadingAudioUrlAtom` + set-экшены                                                                                                                       | скачивание трека                                     |
| shared/ui/theme   | `src/shared/ui/theme/model.ts`              | `themeModeAtom`, `currentThemeAtom`, `systemThemeAtom`, `dynamicColorsEnabledAtom` + `setThemeMode`, `loadThemeMode`, `setSystemTheme`, `setDynamicColors`, `loadDynamicColors`, `updateThemeBasedOnMode` | тема и Material You                                  |
| shared/ui/layout  | `src/shared/ui/layout/model.ts`             | `tabBarHeightAtom`, `setTabBarHeight`                                                                                                                                                                     | выведенная высота таб-бара (`useTabBarMeasurement`: высота ряда + защёлкнутый нижний паддинг; без `onLayout`) |
| shared/model      | `src/shared/model/network.ts`               | `isOnlineAtom` (пишется только через `setOnlineStatus`), `serverUnreachableAtom`, `setOnlineStatus`, `reportServerReachable`, `reportServerUnreachable`                                                   | сеть и доступность сервера                           |
| shared/model      | `src/shared/model/settings.ts`              | `hapticsEnabledAtom` + `setHapticsEnabled`, `loadHapticsEnabled`, `toursDisabledAtom` + `setToursDisabled`, `loadToursDisabled`, `setToursSeenVersion`, `serverUrlAtom` + `setServerUrlAction`, `initServerUrlAction`                                                                                                                                        | виброотклик; обзоры и подсказки; URL сервера (синхронизирует `axiosInstance.baseURL`, при смене сбрасывает админ-сессию)             |
| shared/model      | `src/shared/model/toast.ts`                 | `toastAtom`, `showToast`                                                                                                                                                                                  | транзиентный тост (авто-скрытие через 2 с)           |
| shared/model      | `src/shared/model/update.ts`                | `latestVersionAtom`, `releaseUrlAtom`, `checkForUpdateAction`                                                                                                                                             | проверка обновлений                                  |
| shared/model      | `src/shared/model/updateInstall.ts` + `updateInstallFlow.ts` | `updateStateAtom`, `updateProgressAtom`, `updateErrorAtom`, `updateErrorKindAtom`, `updateDialogVisibleAtom`, `startUpdateAction`, `resumeUpdateAfterPermissionAction`, `resetUpdateAction` | самообновление (in-app)                              |
| shared/model      | `src/shared/model/updateOtaGate.ts`         | `getRunningManifestVersion`, `resolveEffectiveAppVersion`, `isReleaseNewerThanRunning` (чистые хелперы, без атомов)                                                                                      | версия запущенного кода для гейта обновлений (OTA-бандл vs APK) |
| entities/section  | `src/entities/section/model.ts` + `src/entities/section/lib/fetchAllSections.ts`| `dynamicSectionsAtom`, `isLoadingSectionsAtom`, `sectionDataSourceAtom`, `fetchAllSections`                                                                                                               | секции главного экрана                               |
| pages/playlist    | `src/pages/playlist/model.ts`               | `isCachingPlaylistAtom`                                                                                                                                                                                    | скачивание плейлиста                                 |
| entities/offline-cache | `src/entities/offline-cache/model.ts`      | `cacheUpdateTriggerAtom`, `incrementCacheTrigger`, `playlistDownloadProgressAtom`, `setTrackDownloadProgress`, `removeTrackDownloadProgress`                                                              | триггеры обновления кэша                             |
| entities/offline-cache | `src/entities/offline-cache/lib/sermonCachingSetting.ts` | `sermonCachingEnabledAtom` + `setSermonCachingEnabled`, `loadSermonCachingEnabled`                                                                                              | настройка «Кеширование проповедей» (Issue #77)       |

## Паттерны

- **Атом + экшен set** — простые атомы (`atom<T>(initial, name)`) обновляются через `action`, который сначала делает побочные операции, затем `ctx.schedule(() => atom(ctx, value))`.
- **Тост поверх модалок** — `Toast` (`src/shared/ui/toast/Toast.tsx`) смонтирован и в корне (`app/_RootLayout.tsx`), и внутри `shared/ui/modal` рядом с backdrop: нативный `Modal` рисуется поверх корневого дерева, поэтому без второго экземпляра тост из-под открытой модалки (например, «Ссылка скопирована» в «Поделиться плейлистом») был бы не виден.
- **Персистенция в AsyncStorage** — внутри экшена до `ctx.schedule` выполняется `await AsyncStorage.setItem(KEY, ...)`. Примеры: `setCurrentAudioAction`, `setVolumeAction`, `setRepeatModeAction` (`model.ts`), `setThemeMode` (`theme/model.ts`), `setServerUrlAction`.
- **Безопасный парсинг** — восстановление из AsyncStorage через `getParseJsonWithSchema(schema)` (`src/shared/model/getParseJsonWithSchema.ts`, оборачивает Zod `safeParse`). Пример: `initializePlayer` (`src/entities/player/lib/initializePlayer.ts`), `getCachedSections`.
- **Атомы, синхронизируемые с expo-audio** — `isPlaying/position/duration/volume/isBuffering/isSeeking` обновляются из статус-событий `PlayerStatusListener`/`nativePlayerHelpers`.

## Использование в компонентах

```tsx
import { useAtom, useAction } from '@reatom/npm-react'
import { isPlayingAtom, setRepeatModeAction } from 'entities/player'

const [isPlaying] = useAtom(isPlayingAtom)
const setRepeatMode = useAction(setRepeatModeAction)
```

Для управления прямо из кода (не в компоненте) используется глобальный `ctx` из `shared/lib/reatom-ctx` (например, в `axiosInstance.ts`, `networkSubscription.ts`, `TrackAutoAdvanceService`).

### useCtx для чтения/записи в обработчиках

В колбэках и хендлерах, где нужно прочитать текущее значение атома (например, в `PlaylistOfflineService.addPlaylistToOffline`), используется `useCtx()` из `@reatom/npm-react` или импортированный `ctx`. Пример:

```tsx
import { useCtx } from '@reatom/npm-react'
const ctx = useCtx()
const caching = ctx.get(isCachingPlaylistAtom) // текущее значение
ctx.get(cacheUpdateTriggerAtom) // чтение триггера
```

## Ключевые экшены-инициализаторы

- `initializePlayer()` (`src/entities/player/lib/initializePlayer.ts`) — восстановление состояния плеера при старте.
- `initServerUrlAction(ctx)` (`src/shared/model/settings.ts`) — восстановление URL сервера (синхронизирует `axiosInstance.baseURL`).
- `loadThemeMode` / `loadDynamicColors` (`src/shared/ui/theme/model.ts`) — восстановление темы.
- `loadHapticsEnabled` (`src/shared/model/settings.ts`) — восстановление глобальной настройки виброотклика (дефолт `true`).
- `loadToursDisabled` (`src/shared/model/settings.ts`) — восстановление настройки «Обзоры и подсказки» (дефолт `false`).
- `hydrateMyPlaylistsGuarded(ctx)` (`src/entities/playlist/model.ts`) — гидратация `myPlaylistsAtom` из хранилища при старте (гейт по `myPlaylistsLoadedAtom`), чтобы избранное и пикеры не работали по сиду до монтирования секции «Мои плейлисты».
- `fetchAllSections` (`src/entities/section/lib/fetchAllSections.ts`) — загрузка секций (кэш → сеть, stale-while-revalidate).

Вызываются модульно или в `app/_layout.tsx` до/после монтирования провайдера.

## Когда использовать `ctx.schedule`

Обновления атомов из асинхронных экшенов оборачиваются в `ctx.schedule(() => atom(ctx, value))`, чтобы записать значение в текущем актуальном транзакционном контексте. Простые синхронные обновления (например, в `src/entities/offline-cache/model.ts`) могут записывать атом напрямую без `schedule`.

## Публичные API срезов (barrel)

Каждый FSD-срез экспортирует только публичные атомы/экшены через `index.ts` (один barrel на срез). Например, `entities/player` (`src/entities/player/index.ts`) реэкспортирует `currentAudioAtom`, `isPlayingAtom`, `setRepeatModeAction`, `PlayerProgressBar`, `usePlayNewSermon` и т.д. Внутренние атомы (например, `serverErrorShownAtom` в `network.ts`) наружу не экспортируются — это дисциплина FSD (правила границ проверяет steiger).

Внешние модули (axios-интерцепторы, NetInfo-подписки) получают доступ к атомам через импортированный глобальный `ctx`, не через React-хуки, поскольку они живут вне дерева компонентов.

## Связанные документы

- [player.md](./player.md) — состояние плеера подробно
- [storage.md](../contracts/storage.md) — персист ключей AsyncStorage
