import { memo } from 'react'
import { TracksListItem, type TracksListItemProps } from 'entities/track-list'
import { BRAND_PLACEHOLDER_BLURHASH } from 'shared/brand'
import { APP_ICON_URI } from 'shared/lib/app-icon'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { type PreacherPressTarget } from 'shared/routing'

// A preacher has no audio, so the track row gets a neutral, cache-off state:
// no status badge, no download progress and no cache action in the menu.
const NEUTRAL_CACHE_STATE: TracksListItemProps['cacheState'] = {
  isCached: false,
  isCacheDisabled: true,
  isDownloading: false,
  isQueued: false,
  isSermonCachingEnabled: false,
  progressValue: 0,
  toggleCache: () => Promise.resolve(),
  visualState: 'cloud',
}

// The ⋯ dropdown would open onto nothing for an artist (its only generic action
// is the cache toggle, disabled above), so keep the row’s trailing slot empty
// instead of rendering a dead interactive button.
const renderNoMenuButton = () => <></>

export const SearchPreacherRow = memo(
  ({
    artist,
    avatar,
    listFocus,
    onPress,
    preacherId,
    rowGutter,
  }: {
    artist: string
    avatar?: null | string
    listFocus?: ListFocusGate
    onPress: (target: PreacherPressTarget) => void
    preacherId: string
    rowGutter?: number
  }) => {
    const hasAvatar = avatar != null

    return (
      <TracksListItem
        title={artist}
        isPlaying={false}
        listFocus={listFocus}
        rowGutter={rowGutter}
        cacheState={NEUTRAL_CACHE_STATE}
        renderMenuButton={renderNoMenuButton}
        artwork={hasAvatar ? avatar : APP_ICON_URI}
        blurhash={hasAvatar ? undefined : BRAND_PLACEHOLDER_BLURHASH}
        onPress={() =>
          onPress({
            identity: { avatar: avatar ?? null, id: preacherId, name: artist },
            preacher: preacherId,
          })
        }
      />
    )
  },
)
