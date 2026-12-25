import { type ReactNode } from 'react'
import { type ColorValue, StyleSheet, Text, View } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { type SermonData } from 'entities/sermon'
import { formatDurationText } from 'shared/lib/durationText'
import { pluralize } from 'shared/lib/pluralize'
import { SLIDER_REST_INSET } from 'shared/ui'
import { FONT_SIZES, INDENTS, useTheme } from 'shared/ui/theme'
import { withAlpha } from 'shared/ui/theme/withAlpha'
import { computePlaylistSummary } from '../lib/playlistSummary'
import { PlaylistPreachersSlider } from './PlaylistPreachersSlider'
import { PlaylistPullBlock } from './PlaylistPullBlock'

const COUNT_FORMS = ['проповедь', 'проповеди', 'проповедей'] as const

export const PlaylistSummaryFooter = ({
  children,
  contentPull,
  onPressPreacher,
  onPressPreachersTitle,
  reserveHeight,
  separatorColor,
  sermons,
  textColor,
}: {
  children?: ReactNode
  contentPull: SharedValue<number>
  onPressPreacher?: (artist: string) => void
  onPressPreachersTitle?: () => void
  reserveHeight: number
  separatorColor: ColorValue
  sermons: SermonData[]
  textColor: string
}) => {
  const { currentTheme } = useTheme()
  const { count, totalDurationSeconds } = computePlaylistSummary(sermons)

  if (count === 0) return null

  const duration =
    totalDurationSeconds === null ? '' : `, ${formatDurationText(totalDurationSeconds)}`
  const summary = `${count} ${pluralize(count, COUNT_FORMS)}${duration}`

  return (
    <PlaylistPullBlock contentPull={contentPull} reserveHeight={reserveHeight}>
      <View style={[styles.container, { backgroundColor: withAlpha(currentTheme.primary, 0.12) }]}>
        <View style={[styles.divider, { borderTopColor: separatorColor }]} />
        <Text style={[styles.summary, { color: textColor }]}>{summary}</Text>
        <PlaylistPreachersSlider
          sermons={sermons}
          textColor={textColor}
          onPressPreacher={onPressPreacher}
          onPressTitle={onPressPreachersTitle}
        />
        {children}
      </View>
    </PlaylistPullBlock>
  )
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: INDENTS.medium,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    marginHorizontal: SLIDER_REST_INSET,
  },
  summary: {
    fontSize: FONT_SIZES.sm,
    marginHorizontal: SLIDER_REST_INSET,
    marginTop: INDENTS.medium,
  },
})
