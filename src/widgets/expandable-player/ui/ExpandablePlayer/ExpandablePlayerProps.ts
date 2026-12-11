import { type StyleProp } from 'react-native'
import { type PlaylistMenuSlot } from '../../model/PlaylistMenuSlot'
import { type NonGeometricStyle } from './ContainerViewProps'

/**
 * Props of the expandable-player widget entry point. Lives in its own module so
 * ExpandablePlayer.tsx stays within the 130-line cap.
 */
export interface ExpandablePlayerProps {
  playlistMenuComponent?: PlaylistMenuSlot
  style?: StyleProp<NonGeometricStyle>
}
