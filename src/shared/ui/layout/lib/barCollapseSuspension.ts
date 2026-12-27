import { makeMutable } from 'react-native-reanimated'

/**
 * Whether scrolling may collapse the floating bottom bar is suspended because
 * another surface owns the screen (the expanded player or no active track).
 * A module-level shared value (same pattern as `keyboardBottomInsetSv`): the
 * screen surfaces mirror their snapshot into it without subscribing React
 * state, so expanding the player never re-renders the page's content lists.
 */
export const barCollapseSuspendedSv = makeMutable(false)
