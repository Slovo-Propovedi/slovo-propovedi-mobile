import { type ComponentProps } from 'react'
import { type ListFocusHintChip } from 'shared/ui'
import { usePlaylistSliderRegion } from '../lib/usePlaylistSliderRegion'
import { PlaylistSliderHintChip } from './PlaylistSliderHintChip'
import { TrackListHintChip } from './TrackListHintChip'

/**
 * The track-list and slider region hint chips of the playlist page: the list
 * chip owns the roving rows, the slider chip takes over while focus is inside
 * the preachers slider (the list has left its entered state by then).
 * @param props - Track-list focus model.
 * @param props.model - Focus model of the track list.
 */
export const PlaylistTrackListHints = ({
  model,
}: {
  model: ComponentProps<typeof ListFocusHintChip>['model']
}) => {
  const { hints, isRegionFocused } = usePlaylistSliderRegion()

  return (
    <>
      <TrackListHintChip model={model} />
      <PlaylistSliderHintChip model={model} webHints={hints} webVisible={isRegionFocused} />
    </>
  )
}
