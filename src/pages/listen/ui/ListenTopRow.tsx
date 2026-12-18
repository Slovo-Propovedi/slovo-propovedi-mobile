import { ScreenTitleRow } from 'shared/ui'
import { ListenTopActions } from './ListenTopActions'

// Compact-only title row: wide renders no row at all (the island inset is the
// gap) and floats the actions in the fixed WideTopActions overlay.
export const ListenTopRow = ({
  onRefresh,
  refreshing,
  showAdminButton,
}: {
  onRefresh: () => Promise<void> | void
  refreshing: boolean
  showAdminButton: boolean
}) => (
  <ScreenTitleRow title='Слушать'>
    <ListenTopActions
      onRefresh={onRefresh}
      refreshing={refreshing}
      showAdminButton={showAdminButton}
    />
  </ScreenTitleRow>
)
