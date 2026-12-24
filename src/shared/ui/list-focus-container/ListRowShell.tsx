import { type ReactNode, useState } from 'react'
import { Platform, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import { type ListFocusGate } from '../../lib/list-navigation'
import { PressableButton, type PressableButtonProps } from '../pressable-button'
import { INDENTS, useTheme, withAlpha } from '../theme'
import { ListRowFocusRing } from './ListRowFocusRing'
import { getListRowContentInset } from './listRowMetrics'

const FOCUSED_ROW_ALPHA = 0.12
const ACTIVE_ROW_ALPHA = 0.12

export const LIST_ROW_TINT_TEST_ID = 'list-row-tint'

/**
 * Full-bleed list row shell: the row box spans the whole list width and only
 * the content is inset by the gutter plus the standard row padding. The focus
 * ring, the focus highlight and the menu-open active tint are inset by the same
 * gutter, so the visible geometry matches the old inset-container rows while
 * the hit target reaches the screen edges.
 * @param props - Row shell props.
 * @param props.accessibilityLabel - Row accessible label.
 * @param props.accessibilityRole - Row interactive role.
 * @param props.children - Row content.
 * @param props.gutter - Horizontal gutter of the row; defaults to the 12dp row rhythm.
 * @param props.isActive - Whether the row is active (e.g. Its menu is open).
 * @param props.listFocus - Opt-in roving/D-pad focus gate of the row.
 * @param props.onContextMenu - Desktop web context-menu handler.
 * @param props.onLongPress - Touch long-press handler.
 * @param props.onPress - Row press handler.
 * @param props.style - Extra row style; overrides the default content inset.
 */
export const ListRowShell = ({
  accessibilityLabel,
  accessibilityRole,
  children,
  gutter = INDENTS.middle,
  isActive = false,
  listFocus,
  onContextMenu,
  onLongPress,
  onPress,
  style,
}: {
  accessibilityLabel?: string
  accessibilityRole?: PressableButtonProps['accessibilityRole']
  children: ReactNode
  gutter?: number
  isActive?: boolean
  listFocus?: ListFocusGate
  onContextMenu?: PressableButtonProps['onContextMenu']
  onLongPress?: PressableButtonProps['onLongPress']
  onPress?: PressableButtonProps['onPress']
  style?: StyleProp<ViewStyle>
}) => {
  const { currentTheme } = useTheme()
  const [isFocused, setIsFocused] = useState(false)
  const isHighlighted = listFocus?.highlighted === true
  const tintColor = isHighlighted
    ? withAlpha(currentTheme.primary, FOCUSED_ROW_ALPHA)
    : isActive
      ? withAlpha(currentTheme.text, ACTIVE_ROW_ALPHA)
      : null
  const rowStyle = [styles.row, { paddingHorizontal: getListRowContentInset(gutter) }, style]

  const handleFocus = () => {
    const reportRowFocus = listFocus?.native?.onFocus ?? listFocus?.onFocus
    setIsFocused(true)
    reportRowFocus?.()
  }

  const handleBlur = () => {
    setIsFocused(false)
    listFocus?.onBlur?.()
  }

  return (
    <PressableButton
      onPress={onPress}
      ref={listFocus?.rowRef}
      onLongPress={onLongPress}
      onContextMenu={onContextMenu}
      {...listFocus?.native}
      style={rowStyle}
      focusRingDisabled
      onBlur={handleBlur}
      onFocus={handleFocus}
      tabIndex={listFocus?.tabIndex}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
    >
      {tintColor === null ? null : (
        <View
          pointerEvents='none'
          testID={LIST_ROW_TINT_TEST_ID}
          style={[styles.tint, { backgroundColor: tintColor, left: gutter, right: gutter }]}
        />
      )}
      {children}
      {Platform.OS !== 'ios' && isFocused ? (
        <ListRowFocusRing gutter={gutter} radiusSource={rowStyle} />
      ) : null}
    </PressableButton>
  )
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingVertical: INDENTS.middle,
  },
  tint: {
    bottom: 0,
    position: 'absolute',
    top: 0,
  },
})
