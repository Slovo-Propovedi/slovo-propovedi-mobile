import { useCallback } from 'react'
import { type RenderItemParams } from 'react-native-draggable-flatlist'
import { type SermonShape } from 'shared/model'
import { PlaylistEditRow } from './PlaylistEditRow'

/**
 * Builds the stable `DraggableFlatList` renderer for the edit screen's sermon
 * rows. The wrapper component reads focus/drag state from context, so the
 * renderer keeps its identity across keystrokes in the title field and a long
 * list does not re-render on every character typed.
 * @returns A memoized row renderer.
 */
export const usePlaylistEditItemRenderer = () =>
  useCallback((params: RenderItemParams<SermonShape>) => <PlaylistEditRow {...params} />, [])
