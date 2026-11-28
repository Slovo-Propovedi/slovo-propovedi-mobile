import { requireOptionalNativeModule } from 'expo-modules-core'

export const INSET_SYNC_MODULE_NAME = 'InsetSync'
export const INSET_SYNC_VIEW_NAME = 'InsetSyncView'

// The prototype is Android-only: on Android the module is linked by autolinking,
// everywhere else it is simply absent and the JS wrapper falls back to a plain View.
export const isInsetSyncAvailable = (): boolean =>
  requireOptionalNativeModule(INSET_SYNC_MODULE_NAME) !== null
