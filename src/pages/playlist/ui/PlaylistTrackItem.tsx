import { memo, type ReactElement, useCallback } from 'react'
import { useTrackItemCache } from 'entities/offline-cache'
import {
  type MenuActionItem,
  type TrackListMenuControls,
  TracksListItem,
} from 'entities/track-list'
import { type SermonShape } from 'shared/model'
import { useFavoriteMenuAction } from '../lib/useFavoriteMenuAction'

export const PlaylistTrackItem = memo(
  ({
    artwork,
    audioUrl,
    backgroundColor,
    bindMenuOpener,
    cacheActionOnboardingTargetIds,
    cacheTrigger,
    currentAudioId,
    favoriteMenuOnboardingTargetId,
    id,
    index,
    isPlaying,
    menuActions,
    onPress,
    renderMenuItem,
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
    cacheActionOnboardingTargetIds?: { add: string; remove: string }
    cacheTrigger?: number
    currentAudioId?: string
    favoriteMenuOnboardingTargetId?: string
    id: string | undefined
    index: number
    isPlaying: boolean
    menuActions?: MenuActionItem[]
    onPress: (index: number) => void
    renderMenuItem?: (row: ReactElement, item: MenuActionItem) => ReactElement
    sermon?: SermonShape
    storedProgress?: number
    subtitle?: string
    textColor?: string
    title: string
  }) => {
    const handlePress = useCallback(() => onPress(index), [index, onPress])
    const cacheState = useTrackItemCache(audioUrl ?? undefined, cacheTrigger)
    const favoriteMenuAction = useFavoriteMenuAction(sermon, favoriteMenuOnboardingTargetId)

    return (
      <TracksListItem
        title={title}
        sermon={sermon}
        artwork={artwork}
        variant='playlist'
        subtitle={subtitle}
        onPress={handlePress}
        textColor={textColor}
        cacheState={cacheState}
        progress={storedProgress}
        menuActions={menuActions}
        bindMenuOpener={bindMenuOpener}
        renderMenuItem={renderMenuItem}
        audioUrl={audioUrl ?? undefined}
        backgroundColor={backgroundColor}
        isPlaying={currentAudioId === id}
        isAudioPlaying={currentAudioId === id && isPlaying}
        cacheActionOnboardingTargetIds={cacheActionOnboardingTargetIds}
        leadingMenuActions={favoriteMenuAction === undefined ? undefined : [favoriteMenuAction]}
      />
    )
  },
)
