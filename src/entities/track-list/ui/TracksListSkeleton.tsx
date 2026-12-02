import { Fragment } from 'react'
import { View } from 'react-native'
import { useTheme } from 'shared/ui/theme'
import { createTracksListStyles, getTextColumnLeftOffset } from './styles'
import { TracksListItemSkeleton } from './TracksListItemSkeleton'

const DEFAULT_ROW_COUNT = 6

export const TracksListSkeleton = ({
  rowCount = DEFAULT_ROW_COUNT,
  rowGutter,
  showDividers = true,
}: {
  /** Number of placeholder rows to render. */
  rowCount?: number
  rowGutter?: number
  /** Render the standard track-list divider between rows. */
  showDividers?: boolean
}) => {
  const { currentTheme } = useTheme()
  const tracksListStyles = createTracksListStyles(currentTheme)
  const dividerStyle =
    rowGutter === undefined
      ? tracksListStyles.divider
      : { ...tracksListStyles.divider, marginLeft: getTextColumnLeftOffset(rowGutter) }

  return (
    <>
      {Array.from({ length: rowCount }, (_, index) => (
        <Fragment key={index}>
          {showDividers && index > 0 && <View style={dividerStyle} />}
          <TracksListItemSkeleton rowGutter={rowGutter} />
        </Fragment>
      ))}
    </>
  )
}
