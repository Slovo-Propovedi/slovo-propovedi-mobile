import { requireOptionalNativeModule } from 'expo-modules-core'

interface ScrollbarTintNativeModule {
  setVerticalScrollThumbColor: (viewTag: number, color: null | number) => void
}

const readNativeModule = (): null | ScrollbarTintNativeModule => {
  const nativeModule = requireOptionalNativeModule<ScrollbarTintNativeModule>('ScrollbarTint')
  if (nativeModule === null || typeof nativeModule.setVerticalScrollThumbColor !== 'function')
    return null

  return nativeModule
}

/**
 * Reports whether the native scrollbar tint module is linked in this build.
 * Absent on iOS, web and old binaries running an OTA JS update.
 * @returns True when the native bridge can tint scrollbar thumbs.
 */
export const isScrollbarTintAvailable = (): boolean => readNativeModule() !== null

/**
 * Tints the native vertical scrollbar thumb of the Android view behind the
 * given Fabric tag. `null` restores the view's original thumb drawable.
 * No-op when the native module is absent (old binary running an OTA JS update)
 * or predates this function.
 * @param viewTag - React Native native tag of the scrollable view.
 * @param color - Signed ARGB color, or null to restore the default thumb.
 */
export const setVerticalScrollThumbColor = (viewTag: number, color: null | number): void => {
  const nativeModule = readNativeModule()
  if (nativeModule === null) return

  try {
    nativeModule.setVerticalScrollThumbColor(viewTag, color)
  } catch {
    // Cosmetic bridge: a detached view or lost runtime must never crash the UI.
  }
}
