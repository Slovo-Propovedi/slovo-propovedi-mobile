import { type RefCallback } from 'react'
import { type ViewInstance } from 'react-native'
import { SearchBarClearButton } from './SearchBarClearButton'
import { SearchBarMicButton } from './SearchBarMicButton'

/**
 * Trailing action of the field: the mic on an empty query, the clear chip once
 * typed. The field's TV arrow handler moves native focus to whichever button is
 * mounted through the callback ref.
 * @param props - Button state, handlers and the shared action ref.
 * @param props.focusable - Whether the button may take focus.
 * @param props.isListening - Whether voice recognition is active.
 * @param props.isQueryEmpty - Whether the field shows the mic instead of clear.
 * @param props.isUnavailable - Whether voice recognition cannot run here.
 * @param props.leftFocusTarget - Native tag of the search field for the Left route.
 * @param props.nextFocusDown - Explicit D-pad Down target of the trailing action.
 * @param props.onClear - Clears the query.
 * @param props.onStartListening - Starts voice recognition.
 * @param props.setActionRef - Registers the mounted action button node.
 */
export const SearchBarActions = ({
  focusable,
  isListening,
  isQueryEmpty,
  isUnavailable,
  leftFocusTarget,
  nextFocusDown,
  onClear,
  onStartListening,
  setActionRef,
}: {
  focusable: boolean
  isListening: boolean
  isQueryEmpty: boolean
  isUnavailable: boolean
  leftFocusTarget?: number
  nextFocusDown?: number
  onClear: () => void
  onStartListening: () => void
  setActionRef: RefCallback<ViewInstance>
}) =>
  isQueryEmpty ? (
    <SearchBarMicButton
      ref={setActionRef}
      focusable={focusable}
      isListening={isListening}
      onPress={onStartListening}
      isUnavailable={isUnavailable}
      nextFocusDown={nextFocusDown}
      nextFocusLeft={leftFocusTarget}
    />
  ) : (
    <SearchBarClearButton
      onPress={onClear}
      ref={setActionRef}
      focusable={focusable}
      nextFocusDown={nextFocusDown}
      nextFocusLeft={leftFocusTarget}
    />
  )
