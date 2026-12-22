import Ionicons from '@expo/vector-icons/Ionicons'
import { useCtx } from '@reatom/npm-react'
import { type FocusEvent } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { type ListFocusStopBindings } from 'shared/lib/list-navigation'
import { isTVPlatform } from 'shared/lib/tv'
import { IconButton } from 'shared/ui/icon-button'
import { useTheme } from 'shared/ui/theme'

export const ListItemDragHandle = ({
  focus,
  label,
  onDrag,
  onKeyboardPress,
}: {
  focus?: ListFocusStopBindings
  label: string
  onDrag: () => void
  onKeyboardPress?: () => void
}) => {
  const { currentTheme } = useTheme()
  const ctx = useCtx()
  const handleKeyboardPress = () => {
    if (onKeyboardPress === undefined) return
    // A pointer/touch press starts the gesture drag on press-in; the synthetic
    // press that follows it must not also toggle keyboard drag mode. Keyboard
    // and D-pad modalities arm the focus atom before the press arrives.
    if (!isTVPlatform() && !ctx.get(isKeyboardFocusAtom)) return
    onKeyboardPress()
  }
  const handleFocus =
    focus === undefined
      ? undefined
      : (event: FocusEvent) => {
          // Native member-stop focus must not bubble into the row stop and
          // overwrite its tracked ordinal.
          if (focus.native != null) event?.stopPropagation?.()
          focus.onFocus?.()
        }

  return (
    <IconButton
      ref={focus?.ref}
      onPressIn={onDrag}
      onBlur={focus?.onBlur}
      tabIndex={focus?.tabIndex}
      onPress={handleKeyboardPress}
      {...focus?.native}
      onFocus={handleFocus}
      accessibilityLabel={label}
      Icon={<Ionicons size={26} name='reorder-three' color={currentTheme.textMuted} />}
    />
  )
}
