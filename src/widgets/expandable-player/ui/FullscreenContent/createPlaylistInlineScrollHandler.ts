import { type ScrollHandlers, type SharedValue } from 'react-native-reanimated'

interface PlaylistInlineScrollHandlerParams {
  /** Shared list offset the animated queue top block is driven by. */
  scrollY: SharedValue<number>
}

/**
 * Single scroll worklet of the inline queue: publishes every list offset into
 * the shared value that hides the top block and the header chrome band. A plain
 * factory (not a hook) because the worklet mutates its shared-value input; the
 * list component only wires it into `useAnimatedScrollHandler`.
 * @param params - The shared offset channel.
 * @param params.scrollY - Shared list offset written on every scroll event.
 * @returns The scroll handler consumed by `useAnimatedScrollHandler`.
 */
export const createPlaylistInlineScrollHandler = ({
  scrollY,
}: PlaylistInlineScrollHandlerParams): ScrollHandlers<Record<string, unknown>> => ({
  onScroll: event => {
    'worklet'
    scrollY.value = event.contentOffset.y
  },
})
