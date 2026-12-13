import { useAtom } from '@reatom/npm-react'
import { type StyleProp, type ViewStyle } from 'react-native'
import { sermonCachingEnabledAtom } from 'entities/offline-cache'
import { PlayerProgressBar } from 'entities/player'
import { useDisplayedDownloadProgress } from '../../model/useDisplayedDownloadProgress'

export const FullscreenDownloadProgressBar = ({
  audioUrl,
  duration,
  hideTime,
  onFocusChange,
  onPreviewChange,
  onSeek,
  position,
  style,
}: {
  audioUrl: string
  duration: number
  hideTime?: boolean
  onFocusChange?: (isFocused: boolean) => void
  onPreviewChange?: (position: null | number) => void
  onSeek?: (position: number) => void
  position: number
  style?: StyleProp<ViewStyle>
}) => {
  const [isSermonCachingEnabled] = useAtom(sermonCachingEnabledAtom)
  const rawProgress = useDisplayedDownloadProgress(audioUrl)
  // Caching off in settings: no grey download layer (0 width) over the
  // playback bar — the bar itself must stay (it is the seek control).
  const displayProgress = isSermonCachingEnabled ? rawProgress : 0

  return (
    <PlayerProgressBar
      style={style}
      onSeek={onSeek}
      hideTime={hideTime}
      duration={duration}
      position={position}
      onFocusChange={onFocusChange}
      onPreviewChange={onPreviewChange}
      downloadProgress={displayProgress}
    />
  )
}
