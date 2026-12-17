import { type ViewInstance } from 'react-native'

/**
 * Moves native TV focus onto a mounted view. React Native attaches
 * `requestTVFocus` to every host View instance; refs of other node kinds (or
 * test instances) simply no-op.
 * @param node - Mounted native view instance, or nothing.
 */
export const requestNativeFocus = (node: null | undefined | ViewInstance): void => {
  if (node == null) return
  if ('requestTVFocus' in node) {
    const requestFocus = node.requestTVFocus
    if (typeof requestFocus === 'function') {
      requestFocus.call(node)
      return
    }
  }
  // Text inputs expose `focus()` instead of the View `requestTVFocus` command
  // (ReactTextInputManager has no TV focus command), so accept it as the
  // native focus request too.
  if (!('focus' in node)) return
  const focus = node.focus
  if (typeof focus === 'function') focus.call(node)
}
