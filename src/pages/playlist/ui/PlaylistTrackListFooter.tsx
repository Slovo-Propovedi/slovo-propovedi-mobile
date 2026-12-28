import { type ColorValue } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { type PreacherPressTarget } from 'shared/routing'
import { type FooterSummary } from '../lib/playlistScreenSummary'
import { PlaylistPullFooterReserve } from './PlaylistPullFooterReserve'
import { PlaylistSummaryFooter } from './PlaylistSummaryFooter'

export const PlaylistTrackListFooter = ({
  contentPull,
  isSummaryFooterHidden = false,
  onPressPreacher,
  onPressPreachersTitle,
  reserveHeight,
  separatorColor,
  summary,
  textColor,
}: {
  contentPull: SharedValue<number>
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
    {isSummaryFooterHidden ? null : (
      <PlaylistSummaryFooter
        summary={summary}
        textColor={textColor}
        contentPull={contentPull}
        reserveHeight={reserveHeight}
        separatorColor={separatorColor}
        onPressPreacher={onPressPreacher}
        onPressPreachersTitle={onPressPreachersTitle}
      />
    )}
    <PlaylistPullFooterReserve contentPull={contentPull} reserveHeight={reserveHeight} />
  </>
)
