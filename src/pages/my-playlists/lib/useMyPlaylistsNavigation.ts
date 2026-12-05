import { useAction } from '@reatom/npm-react'
import { useRouter } from 'expo-router'
import { type LocalPlaylistData, rememberPlaylistHandoff } from 'entities/playlist'
import { type SermonShape } from 'shared/model'
import { useNavigationGuard } from 'shared/routing'

interface PlaylistHandoffCandidate {
  id: string
  sermons?: SermonShape[]
  title?: string
}

/**
 * Row-tap navigation for the «Мои плейлисты» screen.
 *
 * Rows are guarded against a double-tap stacking two playlist screens. In edit
 * mode navigation is suppressed entirely: leaving would drop the uncommitted
 * local order.
 * @param isEditing - Whether the section edit mode is open.
 * @param favorites - The pinned favorites playlist, when present.
 * @returns Handlers for a playlist row and the favorites row.
 */
export const useMyPlaylistsNavigation = (isEditing: boolean, favorites?: LocalPlaylistData) => {
  const router = useRouter()
  const runGuarded = useNavigationGuard()
  const rememberHandoff = useAction(rememberPlaylistHandoff)

  // Принимает любую строку с id: и `LocalPlaylistData`, и `PlaylistListItemData`
  // из общего виджета списка структурно ей удовлетворяют. Строки «Моих
  // плейлистов» несут снапшоты проповедей — отдаём их экрану до перехода.
  const onPressPlaylist = ({ id, sermons, title }: PlaylistHandoffCandidate) =>
    runGuarded(() => {
      if (sermons && sermons.length > 0 && title !== undefined)
        void rememberHandoff({ artwork: null, description: '', id, sermons, title })
      router.push({ params: { playlist: id }, pathname: '/listen/playlist' })
    })

  const onPressFavorites = () => {
    if (isEditing || !favorites) return

    onPressPlaylist(favorites)
  }

  return { onPressFavorites, onPressPlaylist }
}
