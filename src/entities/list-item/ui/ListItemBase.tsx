import { memo, type ReactNode } from 'react'
import { Platform, type StyleProp, type ViewStyle } from 'react-native'
import { type ListFocusGate, type ListFocusStopBindings } from 'shared/lib/list-navigation'
import { ListRowItem } from 'shared/ui'
import { useLayoutBaseWidth } from 'shared/ui/layout'
import { PressableButton } from 'shared/ui/pressable-button'
import { useTheme } from 'shared/ui/theme'
import { ListItemBaseContent } from './ListItemBaseContent'
import { ListItemDragHandle } from './ListItemDragHandle'
import { createListItemBaseStyles } from './styles'
import { type ListItemVariant } from './types'

const DEFAULT_DRAG_LABEL = 'Переместить'

// Web: a row that carries the drag-handle IconButton must not itself be a
// <button> — RNW renders accessibilityRole='button' as a real <button>, so the
// nested handle <button> is invalid DOM and React errors on it. Use the link
// role on web (renders <div role="link" tabindex=0>); rows without a handle keep
// the default button role. Same pattern as TracksListItemBase ROW_ACCESSIBILITY_ROLE.
const DRAGGABLE_ROW_ROLE = Platform.OS === 'web' ? 'link' : 'button'

const ListItemBaseComponent = ({
  artwork,
  artworkNode,
  badges,
  blurhash,
  drag,
  dragHandleFocus,
  dragLabel = DEFAULT_DRAG_LABEL,
  imageHeight,
  imageWidth,
  isActive = false,
  listFocus,
  movingTitle = false,
  onDragHandlePress,
  onLongPress,
  onPress,
  right,
  style,
  subtitle,
  title,
  variant = 'card',
}: {
  artwork?: null | string
  artworkNode?: ReactNode
  badges?: ReactNode
  /** BlurHash placeholder shown while the artwork loads. */
  blurhash?: null | string
  drag?: () => void
  /** Focus stop of the drag handle when it is not the first member stop. */
  dragHandleFocus?: ListFocusStopBindings
  dragLabel?: string
  /** Original cover image height; decodes the placeholder at the source aspect. */
  imageHeight?: null | number
  /** Original cover image width; decodes the placeholder at the source aspect. */
  imageWidth?: null | number
  isActive?: boolean
  /** Opt-in keyboard/TV focus gate: roving tab stop and focus highlight. */
  listFocus?: ListFocusGate
  movingTitle?: boolean
  /** Keyboard/D-pad activation of the drag handle (Enter/OK enters drag mode). */
  onDragHandlePress?: () => void
  onLongPress?: () => void
  onPress: () => void
  right?: ReactNode
  style?: StyleProp<ViewStyle>
  subtitle?: string
  title: string
  variant?: ListItemVariant
}) => {
  const { currentTheme } = useTheme()
  const baseWidth = useLayoutBaseWidth()
  const styles = createListItemBaseStyles(currentTheme, baseWidth, listFocus != null)
  const isSurface = variant === 'surface'
  const dragHandle = drag ? (
    <ListItemDragHandle
      onDrag={drag}
      label={dragLabel}
      onKeyboardPress={onDragHandlePress}
      focus={dragHandleFocus ?? listFocus?.memberStops?.[0]}
    />
  ) : null
  const containerStyle: StyleProp<ViewStyle> = [
    isSurface ? styles.surface : styles.card,
    isSurface && isActive ? { borderColor: currentTheme.primary, opacity: 0.9 } : null,
    listFocus?.highlighted === true ? styles.focused : null,
    style,
  ]

  return (
    <ListRowItem>
      <PressableButton
        onPress={onPress}
        style={containerStyle}
        ref={listFocus?.rowRef}
        onLongPress={onLongPress}
        onBlur={listFocus?.onBlur}
        onFocus={listFocus?.onFocus}
        tabIndex={listFocus?.tabIndex}
        {...listFocus?.native}
        accessibilityRole={drag ? DRAGGABLE_ROW_ROLE : undefined}
      >
        <ListItemBaseContent
          title={title}
          badges={badges}
          artwork={artwork}
          variant={variant}
          blurhash={blurhash}
          subtitle={subtitle}
          imageWidth={imageWidth}
          artworkNode={artworkNode}
          imageHeight={imageHeight}
          movingTitle={movingTitle}
          isFocusGated={listFocus != null}
        />
        {right}
        {dragHandle}
      </PressableButton>
    </ListRowItem>
  )
}

export const ListItemBase = memo(ListItemBaseComponent)
ListItemBase.displayName = 'ListItemBase'
