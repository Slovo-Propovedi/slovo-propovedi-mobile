/**
 * Moves DOM focus onto a mounted web element. React-native-web Pressables and
 * Views forward their DOM node through refs; refs of other kinds (or test
 * instances) simply no-op.
 * @param node - Mounted DOM element-like object, or nothing.
 */
export const requestWebFocus = (node: unknown): void => {
  if (typeof node !== 'object' || node === null) return
  if (!('focus' in node)) return
  const focus = node.focus
  if (typeof focus === 'function') focus.call(node)
}
