import { type ColorValue, StyleSheet, Text, View } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { formatDurationText } from 'shared/lib/durationText'
import { pluralize } from 'shared/lib/pluralize'
import { type PreacherPressTarget } from 'shared/routing'
import { SLIDER_REST_INSET } from 'shared/ui'
import { FONT_SIZES, INDENTS, useTheme } from 'shared/ui/theme'
import { withAlpha } from 'shared/ui/theme/withAlpha'
import { type FooterSummary } from '../lib/playlistScreenSummary'
import { PlaylistPreachersSlider } from './PlaylistPreachersSlider'
import { PlaylistPullBlock } from './PlaylistPullBlock'

const COUNT_FORMS = ['проповедь', 'проповеди', 'проповедей'] as const
const SECONDS_PER_MINUTE = 60

export const PlaylistSummaryFooter = ({
  contentPull,
  onPressPreacher,
  onPressPreachersTitle,
  reserveHeight,
  separatorColor,
  summary,
  textColor,
}: {
  contentPull: SharedValue<number>
  onPressPreacher?: (target: PreacherPressTarget) => void
  onPressPreachersTitle?: () => void
  reserveHeight: number
  separatorColor: ColorValue
  summary: FooterSummary
  textColor: string
}) => {
  const { currentTheme } = useTheme()
  const { count, preachers, totalDurationSeconds } = summary

  if (count === 0) return null

  const duration =
    totalDurationSeconds === null || totalDurationSeconds < SECONDS_PER_MINUTE
      ? ''
      : `, ${formatDurationText(totalDurationSeconds)}`
  const summaryLine = `${count} ${pluralize(count, COUNT_FORMS)}${duration}`

  return (
    <PlaylistPullBlock contentPull={contentPull} reserveHeight={reserveHeight}>
      <View style={[styles.container, { backgroundColor: withAlpha(currentTheme.primary, 0.12) }]}>
        <View style={[styles.divider, { borderTopColor: separatorColor }]} />
        <Text style={[styles.summary, { color: textColor }]}>{summaryLine}</Text>
        <PlaylistPreachersSlider
          preachers={preachers}
          textColor={textColor}
          onPressPreacher={onPressPreacher}
          onPressTitle={onPressPreachersTitle}
        />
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
