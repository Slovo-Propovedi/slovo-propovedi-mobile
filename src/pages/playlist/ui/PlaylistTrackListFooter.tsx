import { type ColorValue } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { type SermonData } from 'entities/sermon'
import { PlaylistPullFooterReserve } from './PlaylistPullFooterReserve'
import { PlaylistSummaryFooter } from './PlaylistSummaryFooter'

export const PlaylistTrackListFooter = ({
  contentPull,
  isSummaryFooterHidden = false,
  onPressPreachersTitle,
  reserveHeight,
  separatorColor,
  sermons,
  textColor,
}: {
  contentPull: SharedValue<number>
  /** Hides the summary footer block (preacher page) while keeping the end reserve. */
  isSummaryFooterHidden?: boolean
  onPressPreachersTitle?: () => void
  reserveHeight: number
  separatorColor: ColorValue
  sermons: SermonData[]
  textColor: string
}) => (
  <>
    {isSummaryFooterHidden ? null : (
      <PlaylistSummaryFooter
        sermons={sermons}
        textColor={textColor}
        contentPull={contentPull}
        reserveHeight={reserveHeight}
        separatorColor={separatorColor}
        onPressPreachersTitle={onPressPreachersTitle}
      />
    )}
    <PlaylistPullFooterReserve contentPull={contentPull} reserveHeight={reserveHeight} />
  </>
)
