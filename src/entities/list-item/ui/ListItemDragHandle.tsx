import Ionicons from '@expo/vector-icons/Ionicons'
import { type ListFocusStopBindings } from 'shared/lib/list-navigation'
import { IconButton } from 'shared/ui/icon-button'
import { useTheme } from 'shared/ui/theme'

export const ListItemDragHandle = ({
  focus,
  label,
  onDrag,
}: {
  focus?: ListFocusStopBindings
  label: string
  onDrag: () => void
}) => {
  const { currentTheme } = useTheme()

  return (
    <IconButton
      ref={focus?.ref}
      onPressIn={onDrag}
      onBlur={focus?.onBlur}
      onFocus={focus?.onFocus}
      tabIndex={focus?.tabIndex}
      accessibilityLabel={label}
      Icon={<Ionicons size={26} name='reorder-three' color={currentTheme.textMuted} />}
    />
  )
}
