import { type Ref } from 'react'
import {
  type ColorValue,
  type StyleProp,
  Text,
  type ViewInstance,
  type ViewStyle,
} from 'react-native'
import { PressableButton } from 'shared/ui/pressable-button'
import { useTheme, withAlpha } from 'shared/ui/theme'
import { styles } from './PillTabs.styles'

// Gray selection overlay on the scope track: subtle on the white track, clearly
// lighter on the pure-black one where a 10% black overlay disappears.
const SCOPE_SELECTED_ALPHA = { dark: 0.18, light: 0.1 } as const

const getScopeSelectedFill = (isLight: boolean, text: ColorValue) =>
  withAlpha(text, isLight ? SCOPE_SELECTED_ALPHA.light : SCOPE_SELECTED_ALPHA.dark)

// Unselected cells inside the scope pill paint nothing: the glass track behind
// them is the only fill, so the cell stays fully transparent. Android does not
// need a background drawable for the touch area — Pressable keeps the cell as
// collapsable={false}, and the flat-row device smoke proved the whole segment
// (including its empty half) still receives taps without a drawable.
// In results the cells sit on the page background directly, so they keep it.
const getUnselectedFill = (isResults: boolean, background: ColorValue) =>
  isResults ? { backgroundColor: background } : undefined

// In results the accent fill marks the selection, so the contrast comes from
// boldness of the unselected labels instead of the selected one.
const getFontWeight = (isResults: boolean, selected: boolean) => {
  if (isResults) return selected ? '400' : '700'

  return selected ? '600' : '400'
}

export const PillTabSegment = ({
  disabled = false,
  isResults,
  label,
  nextFocusDown,
  nextFocusLeft,
  nextFocusUp,
  onKeyDown,
  onPress,
  segmentHeight,
  segmentRef,
  selected,
  stretch = false,
  tabIndex,
}: {
  disabled?: boolean
  isResults: boolean
  label: string
  nextFocusDown?: number
  nextFocusLeft?: number
  nextFocusUp?: number
  onKeyDown?: (event: unknown) => void
  onPress?: () => void
  segmentHeight?: number
  segmentRef?: Ref<ViewInstance>
  selected: boolean
  stretch?: boolean
  /** Hidden pose: the segment leaves the native tab order. */
  tabIndex?: -1 | 0
}) => {
  const { currentTheme, isLight } = useTheme()

  const segmentStyle: StyleProp<ViewStyle> = [
    isResults ? styles.resultsItem : styles.segment,
    !isResults && stretch && styles.segmentStretch,
    !isResults && segmentHeight !== undefined && { height: segmentHeight },
    isResults && selected && styles.resultsItemSelected,
    !selected && getUnselectedFill(isResults, currentTheme.background),
    selected && {
      backgroundColor: isResults
        ? currentTheme.primary
        : getScopeSelectedFill(isLight, currentTheme.text),
    },
  ]

  return (
    <PressableButton
      ref={segmentRef}
      onPress={onPress}
      // RN Pressable already sets this on its inner View; repeated explicitly so
      // the segment cell is never collapsed away from the native hit test.
      collapsable={false}
      tabIndex={tabIndex}
      style={segmentStyle}
      onKeyDown={onKeyDown}
      nextFocusUp={nextFocusUp}
      accessibilityLabel={label}
      nextFocusDown={nextFocusDown}
      nextFocusLeft={nextFocusLeft}
      // No `disabled` here: RN maps it to native setEnabled(false), and Android's
      // TouchTargetHelper then treats the view as BOX_NONE (only the Text child
      // stays reachable). The muted label + info dialog convey the locked state.
      accessibilityState={{ selected }}
      focusRingVariant={selected && isResults ? 'contrast' : undefined}
    >
      <Text
        // Both variants sit in fixed-height rows (34/36 plus the morph's 44):
        // cap the system font scale as the tab bar does so large text never
        // clips against those heights.
        maxFontSizeMultiplier={1.2}
        style={[
          styles.label,
          isResults && styles.resultsLabel,
          {
            color: disabled
              ? currentTheme.textMuted
              : isResults && selected
                ? currentTheme.onPrimary
                : currentTheme.text,
            fontWeight: getFontWeight(isResults, selected),
          },
        ]}
      >
        {label}
      </Text>
    </PressableButton>
  )
}
