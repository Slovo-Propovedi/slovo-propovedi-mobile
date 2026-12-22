import { type KeyboardInputSource } from 'shared/lib/focus-visibility'

// Structural chip hint pair (same shape as `KeyHint` in shared/ui).
interface PlaylistEditHint {
  action: string
  key: string
}

// Roaming hint for a row, handle or delete stop when no drag mode is active.
export const PLAYLIST_EDIT_LIST_HINTS: readonly PlaylistEditHint[] = [
  { action: 'к плееру', key: 'Tab' },
  { action: 'по списку', key: '↑/↓' },
]

// Handle-focused idle hint: Enter/OK starts keyboard drag mode, arrows still rove the row stops.
export const PLAYLIST_EDIT_HANDLE_HINTS: readonly PlaylistEditHint[] = [
  { action: 'режим перетаскивания', key: 'Enter' },
  { action: 'по списку', key: '↑/↓' },
]

/**
 * Keyboard-drag exit key name follows the active input modality: Escape on a
 * keyboard (web or a native hardware keyboard), Back on a D-pad remote. When
 * the modality is ambiguous on native, default to the TV/remote label.
 * @param params - Active input source and platform OS.
 * @param params.platform - `Platform.OS` of the running app.
 * @param params.source - Last keyboard/D-pad input source, or null when unknown.
 * @returns The key-cap label for leaving drag mode.
 */
export const resolveDragExitKey = ({
  platform,
  source,
}: {
  platform: string
  source: KeyboardInputSource | null
}): string => {
  if (source === 'keyboard') return 'Esc'
  if (source === 'dpad') return 'Назад'

  return platform === 'web' ? 'Esc' : 'Назад'
}

/**
 * Drag-mode chip hints: arrows move the sermon, the modality-appropriate key exits.
 * @param exitKey - Platform/modality exit key label (`Esc` or `Назад`).
 * @returns Hint pairs for the active drag mode.
 */
export const dragModeHints = (exitKey: string): readonly PlaylistEditHint[] => [
  { action: 'перетаскивают проповедь', key: '↑/↓' },
  { action: 'выйти из режима', key: exitKey },
]
