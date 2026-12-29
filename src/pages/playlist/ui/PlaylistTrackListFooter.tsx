import { ActivityIndicator, type ColorValue } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { type PreacherPressTarget } from 'shared/routing'
import { INDENTS } from 'shared/ui/theme'
import { type FooterSummary } from '../lib/playlistScreenSummary'
import { PlaylistPullFooterReserve } from './PlaylistPullFooterReserve'
import { PlaylistSummaryFooter } from './PlaylistSummaryFooter'

const FOOTER_LOADER_STYLE = { paddingVertical: INDENTS.medium }

export const PlaylistTrackListFooter = ({
  contentPull,
  dominantColor,
  isLoadingMore = false,
  isSummaryFooterHidden = false,
  onPressPreacher,
  onPressPreachersTitle,
  reserveHeight,
  separatorColor,
  summary,
  textColor,
}: {
  contentPull: SharedValue<number>
  /** Dominant playlist color painting the page; modulates the preachers tile tint. */
  dominantColor: string
  /** Shows the inline footer spinner while the next list page loads. */
  isLoadingMore?: boolean
  /** Hides the summary footer block (preacher page) while keeping the end reserve. */
  isSummaryFooterHidden?: boolean
  onPressPreacher?: (target: PreacherPressTarget) => void
  onPressPreachersTitle?: () => void
  reserveHeight: number
  separatorColor: ColorValue
  summary: FooterSummary
  textColor: string
}) => (
  <>
    {isLoadingMore ? <ActivityIndicator style={FOOTER_LOADER_STYLE} /> : null}
    {isSummaryFooterHidden ? null : (
      <PlaylistSummaryFooter
        summary={summary}
        textColor={textColor}
        contentPull={contentPull}
        dominantColor={dominantColor}
        reserveHeight={reserveHeight}
        separatorColor={separatorColor}
        onPressPreacher={onPressPreacher}
        onPressPreachersTitle={onPressPreachersTitle}
      />
    )}
    <PlaylistPullFooterReserve contentPull={contentPull} reserveHeight={reserveHeight} />
  </>
)
