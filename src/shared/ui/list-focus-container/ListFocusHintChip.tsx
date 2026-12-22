import { useAtom } from '@reatom/npm-react'
import { Platform } from 'react-native'
import { useIsKeyboardFocus } from '../../lib/focus-visibility/useIsKeyboardFocus'
import { type ListFocusModel } from '../../lib/list-navigation/createListFocusModel'
import { isTVPlatform } from '../../lib/tv/isTVPlatform'
import { type HintChipClampTarget } from './hintChipClampDom'
import { type KeyHint } from './KeyHintCapsule'
import { KeyHintChip } from './KeyHintChip'

// Remote-key hint: the key name is drawn as a key cap, the action after it as
// plain text. Only a TV has a D-pad remote; web reuses the same chip for its
// keyboard-armed content regions.
const ENTER_HINT = { action: 'открыть', key: 'Ок' } as const
const EXIT_HINT = { action: 'выйти', key: 'Назад' } as const

/**
 * Key hint anchored to the list container viewport. TV shows «Ок — открыть»
 * while the unentered wrapper owns focus and a sticky «Назад — выйти» for the
 * whole entered state; web shows its region-specific keyboard hints while the
 * region is focused and the keyboard modality is armed. Nothing otherwise.
 * @param props - The surface's focus model, top clearance and web hints.
 * @param props.topInset - Distance from the list top edge in dp; callers pass
 *   the top chrome reserve so the chip floats below the header islands/tab bar
 *   and above the list content, never over the first row.
 * @param props.model - Focus model of the list the chip belongs to.
 * @param props.tvHints - Native TV hint override for the entered state; absent
 *   keeps the default «Назад — выйти» exit chip.
 * @param props.webHints - Web keyboard hints for this region; absent hides the web chip.
 * @param props.webVisible - Web focus-within override for regions without an
 *   entered model.
 * @param props.clampTarget - Web sticky clamp edge (page tab bar or player surface).
 * @param props.forceVisible - Show the chip even when the list is not entered;
 *   for example while an active drag mode owns the keys before focus catches up.
 */
export const ListFocusHintChip = ({
  clampTarget = undefined,
  forceVisible = false,
  model,
  topInset = undefined,
  tvHints = undefined,
  webHints = undefined,
  webVisible = undefined,
}: {
  clampTarget?: HintChipClampTarget
  forceVisible?: boolean
  model: ListFocusModel
  topInset?: number
  tvHints?: readonly KeyHint[]
  webHints?: readonly KeyHint[]
  webVisible?: boolean
}) => {
  const isKeyboardFocus = useIsKeyboardFocus()
  const [isEntered] = useAtom(model.enteredAtom)
  const [isContainerFocused] = useAtom(model.containerFocusedAtom)

  if (Platform.OS === 'web') {
    if (webHints === undefined || !isKeyboardFocus) return null
    if (!(webVisible ?? (isEntered || forceVisible))) return null

    return <KeyHintChip hints={webHints} topInset={topInset} clampTarget={clampTarget} />
  }

  if (!isTVPlatform() || !isKeyboardFocus) return null
  if (!isEntered && !isContainerFocused && !forceVisible) return null

  const hint = isEntered || forceVisible ? (tvHints ?? [EXIT_HINT]) : [ENTER_HINT]

  return <KeyHintChip hints={hint} topInset={topInset} />
}
