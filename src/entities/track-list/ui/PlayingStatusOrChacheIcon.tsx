import { MaterialCommunityIcons } from '@expo/vector-icons'
import { type ColorValue, View } from 'react-native'
import { type ThemeColors } from 'shared/ui/theme'
import { COLORS } from 'shared/ui/theme/colors'
import { AnimatedSoundBars } from './AnimatedSoundBars'
import { createTracksListStyles } from './styles'

export const PlayingStatusOrChacheIcon = ({
  badgeColors,
  isAudioPlaying,
  isPlaying,
  isQueued = false,
  isSermonCachingEnabled,
  theme,
}: {
  /** Palette pair for the playlist badge; defaults to the theme primary/white. */
  badgeColors?: { background: ColorValue; icon: string }
  isAudioPlaying: boolean
  isPlaying: boolean
  isQueued?: boolean
  /** Global sermon-caching setting; when off, no cloud/clock indicator is drawn. */
  isSermonCachingEnabled: boolean
  theme: ThemeColors
}) => {
  const tracksListStyles = createTracksListStyles(theme)
  const iconColor = badgeColors?.icon ?? COLORS.white
  const icon = (() => {
    if (isPlaying && isAudioPlaying)
      return (
        <AnimatedSoundBars
          colors={
            badgeColors === undefined
              ? undefined
              : { background: badgeColors.background, bar: badgeColors.icon }
          }
        />
      )
    if (isPlaying) return <MaterialCommunityIcons size={16} name='play' color={iconColor} />
    // Caching off in settings: no cloud (download available) and no clock
    // (queued) indicator — nothing to offer and nothing in flight.
    if (!isSermonCachingEnabled) return null
    if (isQueued) return <MaterialCommunityIcons size={16} color={iconColor} name='clock-outline' />
    return <MaterialCommunityIcons size={16} color={iconColor} name='cloud-download-outline' />
  })()

  // The container paints a tinted square over the artwork corner, so with nothing
  // inside it must not render at all — an empty wrapper would still show the box.
  if (!icon) return null

  const containerStyle = isPlaying
    ? tracksListStyles.playOrSoundBarsIconContainer
    : tracksListStyles.cacheIconContainer
  const style =
    badgeColors === undefined
      ? containerStyle
      : [containerStyle, { backgroundColor: badgeColors.background }]

  return <View style={style}>{icon}</View>
}
