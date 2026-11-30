import { PixelRatio } from 'react-native'
import { type PaddingInsets } from './types'

/**
 * Dp → the raw pixels of the native commit trigger. The placement target stays
 * the last dispatched insets; these values only witness that a commit landed.
 * @param insets - Applied dp insets.
 */
export const toNativePixels = (insets: PaddingInsets): PaddingInsets => {
  const scale = PixelRatio.get()

  return {
    left: Math.round(insets.left * scale),
    right: Math.round(insets.right * scale),
    top: Math.round(insets.top * scale),
  }
}
