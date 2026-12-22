import { useAction, useAtom } from '@reatom/npm-react'
import { useRouter } from 'expo-router'
import { useCallback, useState } from 'react'
import {
  loadMyPlaylists,
  type LocalPlaylistData,
  myPlaylistsLoadedAtom,
  renameLocalPlaylist,
  reorderLocalPlaylistSermons,
  togglePlaylistSermon,
} from 'entities/playlist'
import { hasOrderChanged } from 'shared/lib/utils/hasOrderChanged'
import { type SermonShape } from 'shared/model'

/**
 * Состояние экрана редактирования локального плейлиста.
 *
 * Держит локальную копию названия и явный пользовательский порядок проповедей.
 * «Сохранить» доступно, только когда название непустое и изменено название
 * **или** порядок. Сохранение при необходимости гидратирует `myPlaylistsAtom`
 * (`loadMyPlaylists`), затем вызывает переименование и/или reorder (только
 * изменившиеся части), после чего уводит на экран плейлиста (`router.navigate`
 * — детерминированный маршрут, поэтому прямой вход по deep link не падает с
 * необработанным `GO_BACK`).
 *
 * Порядок хранится как `userOrder: SermonShape[] | null`: `null` — пользователь
 * ещё не переставлял проповеди, поэтому показывается живая база `displaySermons`
 * (она догидратируется вместе с секциями), а не порядок, замороженный на mount.
 * @param playlist - Редактируемый локальный плейлист.
 * @param displaySermons - Проповеди в порядке `sermonIds` (у id-only плейлиста —
 * резолвленные) — база для отображения и детекта изменения порядка.
 * @returns Значение/сеттер названия, отображаемый порядок и его сеттер, доступность и обработчик сохранения.
 */
export const usePlaylistEditForm = (playlist: LocalPlaylistData, displaySermons: SermonShape[]) => {
  const router = useRouter()
  const rename = useAction(renameLocalPlaylist)
  const reorder = useAction(reorderLocalPlaylistSermons)
  const toggleSermon = useAction(togglePlaylistSermon)
  const loadPlaylists = useAction(loadMyPlaylists)
  const [isLoaded] = useAtom(myPlaylistsLoadedAtom)
  const [title, setTitle] = useState(playlist.title)
  const [userOrder, setUserOrder] = useState<null | SermonShape[]>(null)

  const orderedSermons = userOrder ?? displaySermons
  const trimmedTitle = title.trim()
  const isTitleChanged = trimmedTitle !== playlist.title.trim()
  const isOrderChanged = userOrder !== null && hasOrderChanged(displaySermons, userOrder)
  const canSave = trimmedTitle.length > 0 && (isTitleChanged || isOrderChanged)

  const save = useCallback(async () => {
    if (!canSave) return
    if (!isLoaded) await loadPlaylists()

    if (isTitleChanged) await rename(playlist.id, trimmedTitle)
    if (isOrderChanged)
      await reorder(
        playlist.id,
        orderedSermons.map(sermon => sermon.id),
      )
    router.navigate({ params: { playlist: playlist.id }, pathname: '/listen/playlist' })
  }, [
    canSave,
    isLoaded,
    isOrderChanged,
    isTitleChanged,
    loadPlaylists,
    orderedSermons,
    playlist.id,
    rename,
    reorder,
    router,
    trimmedTitle,
  ])

  const removeSermon = useCallback(
    async (sermon: SermonShape) => {
      setUserOrder(current => (current ?? orderedSermons).filter(item => item.id !== sermon.id))
      if (!isLoaded) await loadPlaylists()
      await toggleSermon(playlist.id, sermon, false)
    },
    [isLoaded, loadPlaylists, orderedSermons, playlist.id, toggleSermon],
  )

  return { canSave, orderedSermons, removeSermon, save, setTitle, setUserOrder, title }
}
