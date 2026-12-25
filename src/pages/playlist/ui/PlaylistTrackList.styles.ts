import { StyleSheet } from 'react-native'
import { INDENTS } from 'shared/ui/theme'

export const styles = StyleSheet.create({
  content: { flex: 1 },
})

/**
 * Content padding of the playlist track list: the bottom chrome plus the tight
 * gap, and the top chrome uniformly overlaid under the transparent header.
 * @param topChromeHeight - Height of the floating top chrome.
 * @param bottomChromeHeight - Height of the bottom tab bar / mini player chrome.
 * @returns The FlatList contentContainerStyle padding.
 */
export const getContentContainerStyle = (topChromeHeight: number, bottomChromeHeight: number) => ({
  paddingBottom: bottomChromeHeight + INDENTS.low,
  // Wide top island would cover the header artwork; compact reserves nothing.
  paddingTop: topChromeHeight,
})
