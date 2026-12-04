import Ionicons from '@expo/vector-icons/Ionicons'
import { type APITypes } from 'shared/api'
import { IconButton } from 'shared/ui/icon-button'
import { useTheme } from 'shared/ui/theme'

const ASCENDING = 'asc'

/**
 * Ascending/descending direction toggle for the covers catalog, mirroring the
 * admin-sermons header: the arrow shows the active direction and a press swaps
 * it. The order itself is applied by the server.
 * @param props - Current effective direction and the toggle handler.
 * @param props.onToggle - Flips the direction and reloads the first page.
 * @param props.order - Effective sort direction.
 */
export const CoversOrderToggle = ({
  onToggle,
  order,
}: {
  onToggle: () => void
  order: APITypes.CoversControllerFindAllOrder
}) => {
  const { currentTheme } = useTheme()
  const isAscending = order === ASCENDING

  return (
    <IconButton
      onPress={onToggle}
      accessibilityLabel={isAscending ? 'По возрастанию' : 'По убыванию'}
      Icon={
        <Ionicons
          size={22}
          color={currentTheme.text}
          name={isAscending ? 'arrow-up' : 'arrow-down'}
        />
      }
    />
  )
}
