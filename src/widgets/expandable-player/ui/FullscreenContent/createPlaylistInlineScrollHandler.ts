import { type ScrollHandlers, type SharedValue } from 'react-native-reanimated'

interface PlaylistInlineScrollHandlerParams {
  /** Shared list offset read by the close morph hand-off. */
  scrollY: SharedValue<number>
}

/**
 * Single scroll worklet of the inline queue: publishes every list offset into
 * the shared value the close morph hand-off reads, so closing a scrolled queue
 * starts the artwork from its scrolled slot instead of jumping. No layout is
 * driven from it: the rows, the cover and the band all ride the native offset.
 * A plain factory (not a hook) because the worklet mutates its shared-value
 * input; the list component only wires it into `useAnimatedScrollHandler`.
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
