import { action, atom } from '@reatom/framework'
import { readStoredMyPlaylists } from './lib/readStoredMyPlaylists'
import { shareInflightLoad } from './lib/shareInflightLoad'
import { FAVORITES_PLAYLIST, type LocalPlaylistData, withFavoritesFirst } from './localPlaylists'
import { persistMyPlaylists } from './localPlaylistStorage'

export const myPlaylistsAtom = atom<LocalPlaylistData[]>([FAVORITES_PLAYLIST], 'myPlaylistsAtom')

/**
 * `true` после первой успешной гидратации `myPlaylistsAtom` из хранилища.
 *
 * Экран «Слушать» размонтирует слайдеры, пока активен поиск; без этого флага
 * каждый возврат к секциям перечитывал бы AsyncStorage. Флаг поднимает сам
 * `loadMyPlaylists` (единственный путь гидратации), а pull-to-refresh вызывает
 * экшен напрямую и потому по-прежнему форсирует чтение. Конкурентные вызовы на одном
 * контексте делят одно чтение — гидратация не перезаписывает `createLocalPlaylist`.
 */
export const myPlaylistsLoadedAtom = atom(false, 'myPlaylistsLoadedAtom')

/**
 * Гидратация локальных плейлистов из AsyncStorage.
 *
 * Хранилище недоверенное: читается через zod (`myPlaylistsArraySchema`),
 * невалидные данные трактуются как отсутствующие; при первом чтении
 * (ключа нет) засеивается `FAVORITES_PLAYLIST`, отказ хранилища логируется
 * и трактуется так же. По завершении поднимает `myPlaylistsLoadedAtom`.
 *
 * Конкурентные вызовы на одном контексте делят одно чтение (per-ctx in-flight
 * dedupe): чтение, запущенное до `createLocalPlaylist`, не перезаписывает его
 * коммит. После завершения запись снимается — pull-to-refresh читает снова.
 * @param ctx - Reatom action context.
 */
export const loadMyPlaylists = action(
  ctx =>
    shareInflightLoad(ctx, async () => {
      const playlists = await readStoredMyPlaylists()
      await ctx.schedule(() => {
        myPlaylistsAtom(ctx, playlists)
        myPlaylistsLoadedAtom(ctx, true)
      })
      return playlists
    }),
  'loadMyPlaylists',
)

/**
 * Гидратация `myPlaylistsAtom` при старте приложения, гейтированная
 * `myPlaylistsLoadedAtom`.
 *
 * Bootstrap в `app/_layout.tsx` вызывает этот экшен, чтобы атом не оставался
 * сидом `[FAVORITES_PLAYLIST]` до монтирования секции «Мои плейлисты»: иначе
 * после перезагрузки web-страницы не на «Слушать» сердца избранного читают
 * `false`, а переключение избранного пишет сид поверх хранилища и стирает
 * пользовательские плейлисты. Повторные вызовы (в т.ч. Гвардированный вызов
 * слайдера) хранилище не читают — флаг поднимает сам `loadMyPlaylists`.
 * Pull-to-refresh и импорт по ссылке по-прежнему зовут `loadMyPlaylists`
 * напрямую и форсируют чтение.
 * @param ctx - Reatom action context.
 */
export const hydrateMyPlaylistsGuarded = action(async ctx => {
  if (ctx.get(myPlaylistsLoadedAtom)) return ctx.get(myPlaylistsAtom)
  return loadMyPlaylists(ctx)
}, 'hydrateMyPlaylistsGuarded')

/**
 * Переупорядочивание локальных плейлистов (drag-and-drop на экране «Мои плейлисты»).
 *
 * Сохраняет новый порядок в `myPlaylists` (локально, без сервера) и коммитит
 * его в `myPlaylistsAtom`. `orderedIds` — желаемый порядок id; «Избранные»
 * пинятся первыми через `withFavoritesFirst`, поэтому их нельзя сдвинуть с
 * первой позиции. Неизвестные id молча отбрасываются, а id, присутствующие в
 * атоме, но отсутствующие в `orderedIds`, дописываются в конец — конкурентное
 * добавление плейлиста не теряется.
 *
 * Чтение атома → вычисление `nextPlaylists` → коммит идут без `await` между
 * ними, поэтому конкурентные операции не теряют изменения друг друга.
 *
 * Запись в хранилище может отклониться (сломанный нативный модуль, квота, …);
 * такой отказ логируется, но атом уже закоммичен — та же политика деградации,
 * что и у `readStoredMyPlaylists`.
 */
export const reorderMyPlaylists = action(async (ctx, orderedIds: string[]) => {
  const byId = new Map(ctx.get(myPlaylistsAtom).map(playlist => [playlist.id, playlist]))
  const ordered = orderedIds.flatMap(id => {
    const playlist = byId.get(id)
    return playlist ? [playlist] : []
  })
  const seen = new Set(ordered.map(playlist => playlist.id))
  const missing = [...byId.values()].filter(playlist => !seen.has(playlist.id))
  const nextPlaylists = withFavoritesFirst([...ordered, ...missing])
  await ctx.schedule(() => {
    myPlaylistsAtom(ctx, nextPlaylists)
  })
  try {
    await persistMyPlaylists(nextPlaylists)
  } catch (error) {
    console.error('[reorderMyPlaylists] failed to persist order:', error)
  }
  return nextPlaylists
}, 'reorderMyPlaylists')
