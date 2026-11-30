import { makeMutable } from 'react-native-reanimated'

/**
 * Route-level override of the keyboard lift. While the search route owns the
 * keyboard, the bottom chrome (tab bar, mini player) must stay UNDER it instead
 * of sliding above: the user is typing in the page field, so a lifted island
 * would hop in front of the suggestions. Written on the JS thread by the search
 * page, read inside the lift worklets.
 */
const keyboardLiftSuppressedSv = makeMutable(false)

/**
 * Turns the keyboard lift off (or back on) for every bottom-chrome consumer.
 * @param value - True keeps the chrome under the keyboard.
 */
export const setKeyboardLiftSuppressed = (value: boolean) => {
  keyboardLiftSuppressedSv.value = value
}

/**
 * Folds the suppression flag into a raw bottom inset, returning the SIGNED
 * translateY the chrome should apply (zero or negative). Worklet-safe, so the
 * lift style and the mini-player container share ONE effective value instead of
 * each interpreting the flag. Returning an explicit `0` while suppressed also
 * avoids the `-0` transform value.
 * @param inset - Raw bottom occlusion in dp.
 */
export const getEffectiveKeyboardLift = (inset: number): number => {
  'worklet'

  return keyboardLiftSuppressedSv.value ? 0 : -inset
}
