import { Entypo, Ionicons } from '@expo/vector-icons'
import { useAction, useAtom, useCtx } from '@reatom/npm-react'
import { View } from 'react-native'
import { UNAVAILABLE_TAB_MESSAGE, UNAVAILABLE_TAB_TITLE } from 'widgets/tab-bar/ui/useTabPress'
import { OnboardingTarget } from 'features/onboarding'
import { isSyntheticPlaylist, openPlayerSheetAction } from 'entities/player'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { useMergedRef } from 'shared/lib/hooks/useMergedRef'
import { useNonTouchPlatform } from 'shared/lib/tv'
import { showInfo } from 'shared/model/info-dialog'
import { IconButton } from 'shared/ui/icon-button'
import { PressableButton } from 'shared/ui/pressable-button'
import { showNoPlaylistInfo } from '../../lib/noPlaylistInfo'
import { usePlayerFocusTarget } from '../../lib/usePlayerFocusTarget'
import { useRestrictedCursor } from '../../lib/useRestrictedCursor'
import { requestPlayPauseFocusOnKeyboardOpen } from '../../model/playerFocusRequest'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { MINI_PILL_FOCUS_SLOTS, useMiniPillFocusTarget } from './miniPillFocusContext'
import { MiniPlayerMenuAnchor } from './MiniPlayerMenuAnchor'
import { MINI_PLAY_HIT_SLOP } from './miniStyles'
import { type createWideMiniStyles, MINI_WIDE_ICON_SIZE } from './miniWideStyles'

const TEXT_SERMON_LABEL = 'Текст проповеди'
const OPEN_PLAYLIST_LABEL = 'Открыть плейлист'
const EXPAND_PLAYER_LABEL = 'Развернуть плеер'

/**
 * Right cluster of the wide pill: the ⋯ menu, the dimmed text-sermon
 * placeholder whose tap opens the «Coming soon» info dialog, and the queue
 * burger, always in that order. The burger expands the player with the inline
 * queue already open — the same expansion the pill tap performs, plus the
 * `showPlaylistAtom` flag the fullscreen content renders as list mode.
 * @param root0 - Cluster props.
 * @param root0.audio - Current sermon (menu source).
 * @param root0.onAddToPlaylist - Opens the add-to-playlist picker from the pill menu.
 * @param root0.playlist - Current playlist context, if known.
 * @param root0.styles - Wide-pill styles built for the active theme.
 */
export const MiniPlayerMenuCluster = ({
  audio,
  onAddToPlaylist,
  playlist,
  styles,
}: {
  audio: AudioPlayerData
  onAddToPlaylist?: (sermon: AudioPlayerData) => void
  playlist?: null | PlaylistData
  styles: ReturnType<typeof createWideMiniStyles>
}) => {
  const [, setShowPlaylist] = useAtom(showPlaylistAtom)
  const ctx = useCtx()
  const openPlayerSheet = useAction(openPlayerSheetAction)
  const canOpenPlaylist = !isSyntheticPlaylist(playlist ?? null, audio.id)
  const restrictedCursorRef = useRestrictedCursor(!canOpenPlaylist)
  const menuFocus = useMiniPillFocusTarget(MINI_PILL_FOCUS_SLOTS.menu)
  const { ref: textRef, ...textFocus } = useMiniPillFocusTarget(MINI_PILL_FOCUS_SLOTS.text) ?? {}
  const { ref: playlistRef, ...playlistFocusProps } =
    useMiniPillFocusTarget(MINI_PILL_FOCUS_SLOTS.playlist) ?? {}
  const { ref: expandRef, ...expandFocusProps } =
    useMiniPillFocusTarget(MINI_PILL_FOCUS_SLOTS.expand) ?? {}
  const expandTargetRef = usePlayerFocusTarget('expand', expandRef)
  const mergedPlaylistRef = useMergedRef(restrictedCursorRef, playlistRef ?? restrictedCursorRef)
  const showExpand = useNonTouchPlatform()

  const handleOpenPlaylist = () => {
    requestPlayPauseFocusOnKeyboardOpen(ctx)
    void openPlayerSheet()
    setShowPlaylist(true)
  }

  return (
    <View style={styles.rightCluster}>
      <MiniPlayerMenuAnchor
        audio={audio}
        styles={styles}
        dpadFocus={menuFocus}
        onAddToPlaylist={onAddToPlaylist}
      />
      <PressableButton
        ref={textRef}
        {...textFocus}
        style={styles.textButton}
        accessibilityLabel={TEXT_SERMON_LABEL}
        onPress={() => showInfo(UNAVAILABLE_TAB_MESSAGE, UNAVAILABLE_TAB_TITLE)}
      >
        <Ionicons style={styles.icon} size={MINI_WIDE_ICON_SIZE} name='document-text-outline' />
      </PressableButton>
      <IconButton
        ref={mergedPlaylistRef}
        {...playlistFocusProps}
        style={styles.iconButton}
        hitSlop={MINI_PLAY_HIT_SLOP}
        accessibilityLabel={OPEN_PLAYLIST_LABEL}
        onPress={canOpenPlaylist ? handleOpenPlaylist : showNoPlaylistInfo}
        accessibilityState={canOpenPlaylist ? undefined : { disabled: true }}
        Icon={
          <Entypo
            name='list'
            size={MINI_WIDE_ICON_SIZE}
            style={[styles.icon, !canOpenPlaylist && styles.iconDisabled]}
          />
        }
      />
      {showExpand && (
        <OnboardingTarget id='player.mini-expand'>
          <IconButton
            ref={expandTargetRef}
            {...expandFocusProps}
            style={styles.iconButton}
            hitSlop={MINI_PLAY_HIT_SLOP}
            accessibilityLabel={EXPAND_PLAYER_LABEL}
            Icon={<Ionicons name='chevron-up' style={styles.icon} size={MINI_WIDE_ICON_SIZE} />}
            onPress={() => {
              requestPlayPauseFocusOnKeyboardOpen(ctx)
              void openPlayerSheet()
            }}
          />
        </OnboardingTarget>
      )}
    </View>
  )
}
