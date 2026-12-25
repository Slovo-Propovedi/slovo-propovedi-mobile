import { ListItemBase } from 'entities/list-item'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { INDENTS } from 'shared/ui/theme'
import { type PlaylistPreacher } from '../../playlist/lib/playlistPreachers'

const ROW_STYLE = { marginHorizontal: INDENTS.middle }

// Row of the playlist preachers list: the preacher's full name, no media slot.
export const PlaylistPreacherRow = ({
  listFocus,
  onPress,
  preacher,
}: {
  listFocus?: ListFocusGate
  onPress: () => void
  preacher: PlaylistPreacher
}) => (
  <ListItemBase style={ROW_STYLE} onPress={onPress} listFocus={listFocus} title={preacher.artist} />
)
