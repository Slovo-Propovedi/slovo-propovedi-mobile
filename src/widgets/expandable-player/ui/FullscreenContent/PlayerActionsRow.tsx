import { Entypo } from '@expo/vector-icons'
import { View } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { type TrackCacheVisualState } from 'entities/offline-cache'
import { PlayerRepeatToggle } from 'entities/player'
import { type AudioPlayerData } from 'entities/sermon'
import { IconButton } from 'shared/ui/icon-button'
import { showNoPlaylistInfo } from '../../lib/noPlaylistInfo'
import { useRestrictedCursor } from '../../lib/useRestrictedCursor'
import { type createStyles } from '../ExpandablePlayer/styles'
import { PlayerMenuAnchor } from './PlayerMenuAnchor'

const OPEN_PLAYLIST_LABEL = 'Открыть плейлист'
const BACK_TO_COVER_LABEL = 'Показать обложку'

/**
 * Второй ряд контролов: повтор / плейлист / ⋮-якорь меню.
 *
 * Якорь держит поповер внутри `PlayerMenuAnchor`, поэтому меню и его диалоги
 * не зависят от ряда и переживают перерисовки. В режиме списка ряд остаётся на
 * месте под транспортом, а кнопка плейлиста возвращает к обложке.
 * @param root0 - Свойства ряда.
 * @param root0.audio - Текущая проповедь для меню и якоря.
 * @param root0.canOpenPlaylist - Текущий контекст — настоящий плейлист (кнопка активна).
 * @param root0.isCached - Текущая проповедь скачана в офлайн.
 * @param root0.isPlaylistOpen - Открыт режим списка (кнопка называется «Показать обложку»).
 * @param root0.onOpenPlaylist - Открывает шторку очереди (или закрывает её в режиме списка).
 * @param root0.onOpenSoundSettings - Открывает шторку настроек звука.
 * @param root0.onShowDetails - Открывает оверлей «Подробнее».
 * @param root0.onToggleCache - Скачивает/удаляет текущую проповедь.
 * @param root0.setShowMenu - Переключает видимость поповера меню.
 * @param root0.showMenu - Поповер меню открыт.
 * @param root0.styles - Стили полноэкранного плеера.
 * @param root0.visualState - Визуальное состояние кэша трека.
 */
export const PlayerActionsRow = ({
  audio,
  canOpenPlaylist,
  isCached,
  isPlaylistOpen = false,
  onOpenPlaylist,
  onOpenSoundSettings,
  onShowDetails,
  onToggleCache,
  setShowMenu,
  showMenu,
  styles,
  visualState,
}: {
  audio: AudioPlayerData
  /** Whether the current context is a real playlist (the playlist button acts on press). */
  canOpenPlaylist: boolean
  isCached?: boolean
  /** Whether the inline queue is open, turning the playlist button into back-to-cover. */
  isPlaylistOpen?: boolean
  onOpenPlaylist: () => void
  onOpenSoundSettings: () => void
  onShowDetails: () => void
  onToggleCache: () => void
  setShowMenu: (show: boolean) => void
  showMenu: boolean
  styles: ReturnType<typeof createStyles>
  visualState: TrackCacheVisualState
}) => {
  const restrictedCursorRef = useRestrictedCursor(!canOpenPlaylist)
  const playlistLabel = isPlaylistOpen ? BACK_TO_COVER_LABEL : OPEN_PLAYLIST_LABEL

  return (
    <View style={styles.actionsRow}>
      <OnboardingTarget id='player-fullscreen.repeat'>
        <PlayerRepeatToggle style={styles.sideControl} />
      </OnboardingTarget>
      <OnboardingTarget id='player-fullscreen.playlist'>
        <IconButton
          ref={restrictedCursorRef}
          style={styles.sideControl}
          accessibilityLabel={playlistLabel}
          onPress={canOpenPlaylist ? onOpenPlaylist : showNoPlaylistInfo}
          accessibilityState={canOpenPlaylist ? undefined : { disabled: true }}
          Icon={
            <Entypo
              name='list'
              style={[styles.controlIcon, !canOpenPlaylist && styles.controlIconDisabled]}
            />
          }
        />
      </OnboardingTarget>
      <PlayerMenuAnchor
        audio={audio}
        styles={styles}
        isCached={isCached}
        showMenu={showMenu}
        setShowMenu={setShowMenu}
        visualState={visualState}
        onShowDetails={onShowDetails}
        onToggleCache={onToggleCache}
        onOpenSoundSettings={onOpenSoundSettings}
        onboardingTargetId='player-fullscreen.menu'
      />
    </View>
  )
}
