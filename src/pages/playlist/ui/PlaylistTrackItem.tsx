import { memo, type ReactElement, useCallback, useMemo } from 'react'
import { useTrackItemCache } from 'entities/offline-cache'
import {
  type MenuActionItem,
  type MenuPrimaryActionItem,
  type TrackListMenuControls,
  TracksListItem,
} from 'entities/track-list'
import { MENU_KEY_PRIORITY } from 'shared/lib/tv'
import { type SermonShape } from 'shared/model'
import { useFavoriteMenuAction } from '../lib/useFavoriteMenuAction'
import { usePlaylistRowFocus } from './playlistRowFocusContext'

export const PlaylistTrackItem = memo(
  ({
    artwork,
    audioUrl,
    backgroundColor,
    bindMenuOpener,
    blurhash,
    buildMenuActions,
    cacheActionOnboardingTargetIds,
    cacheTrigger,
    currentAudioId,
    favoriteMenuOnboardingTargetId,
    id,
    imageHeight,
    imageWidth,
    index,
    isPlaying,
    onPress,
    renderMenuItem,
    renderPrimaryAction,
    sermon,
    storedProgress,
    subtitle,
    textColor,
    title,
  }: {
    artwork: null | string
    audioUrl?: null | string
    /** Palette background color for the playlist variant's inverted badge. */
    backgroundColor?: string
    bindMenuOpener?: (controls: TrackListMenuControls) => void
    /** BlurHash of the row artwork (sermon cover or playlist fallback). */
    blurhash?: null | string
    /**
     * Builds the row's context menu. Kept as a stable callback so the memoized
     * row does not re-render for a freshly allocated actions array.
     */
    buildMenuActions?: (index: number) => MenuActionItem[] | undefined
    cacheActionOnboardingTargetIds?: { add: string; remove: string }
    cacheTrigger?: number
    currentAudioId?: string
    favoriteMenuOnboardingTargetId?: string
    id: string | undefined
    /** Original cover height; decodes the placeholder at the source aspect. */
    imageHeight?: null | number
    /** Original cover width; decodes the placeholder at the source aspect. */
    imageWidth?: null | number
    index: number
    isPlaying: boolean
    onPress: (index: number) => void
    renderMenuItem?: (row: ReactElement, item: MenuActionItem) => ReactElement
    renderPrimaryAction?: (tile: ReactElement, action: MenuPrimaryActionItem) => ReactElement
    sermon?: SermonShape
    storedProgress?: number
    subtitle?: string
    textColor?: string
    title: string
  }) => {
    const handlePress = useCallback(() => onPress(index), [index, onPress])
    const cacheState = useTrackItemCache(audioUrl ?? undefined, cacheTrigger)
    const favoriteMenuAction = useFavoriteMenuAction(sermon, favoriteMenuOnboardingTargetId)
    const menuActions = useMemo(() => buildMenuActions?.(index), [buildMenuActions, index])
    const listFocus = usePlaylistRowFocus(index)

    return (
      <TracksListItem
        title={title}
        sermon={sermon}
        artwork={artwork}
        variant='playlist'
        blurhash={blurhash}
        subtitle={subtitle}
        listFocus={listFocus}
        onPress={handlePress}
        textColor={textColor}
        imageWidth={imageWidth}
        cacheState={cacheState}
        imageHeight={imageHeight}
        progress={storedProgress}
        menuActions={menuActions}
        bindMenuOpener={bindMenuOpener}
        renderMenuItem={renderMenuItem}
        audioUrl={audioUrl ?? undefined}
        backgroundColor={backgroundColor}
        isPlaying={currentAudioId === id}
        renderPrimaryAction={renderPrimaryAction}
        menuKeyPriority={MENU_KEY_PRIORITY.pageRow}
        isAudioPlaying={currentAudioId === id && isPlaying}
        cacheActionOnboardingTargetIds={cacheActionOnboardingTargetIds}
        leadingMenuActions={favoriteMenuAction === undefined ? undefined : [favoriteMenuAction]}
      />
    )
  },
)
