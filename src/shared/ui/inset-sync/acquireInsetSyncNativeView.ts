import { requireNativeView } from 'expo'
import { INSET_SYNC_MODULE_NAME, INSET_SYNC_VIEW_NAME, isInsetSyncAvailable } from 'inset-sync'
import { type ComponentType, type ReactNode } from 'react'
import { type StyleProp, type ViewStyle } from 'react-native'

interface InsetSyncNativeViewProps {
  children?: ReactNode
  debugLogging?: boolean
  edges?: string[]
  style?: StyleProp<ViewStyle>
}

let cachedNativeView: ComponentType<InsetSyncNativeViewProps> | null | undefined

/**
 * Resolves the native view once per JS runtime. The view is Android-only:
 * when the module is not linked (iOS, web, an older build) the caller renders
 * a plain View instead of crashing.
 */
export const acquireInsetSyncNativeView = () => {
  if (cachedNativeView !== undefined) return cachedNativeView

  if (!isInsetSyncAvailable()) {
    cachedNativeView = null
    return cachedNativeView
  }

  try {
    cachedNativeView = requireNativeView<InsetSyncNativeViewProps>(
      INSET_SYNC_MODULE_NAME,
      INSET_SYNC_VIEW_NAME,
    )
  } catch (error) {
    console.warn('[inset-sync] native view is unavailable, falling back to a plain View', error)
    cachedNativeView = null
  }

  return cachedNativeView
}
