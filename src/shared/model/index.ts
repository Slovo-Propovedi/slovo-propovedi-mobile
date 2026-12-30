// Структурные формы на границе shared-слоя (см. domain/common)
export {
  APK_SUGGEST_DISMISSED_KEY,
  readApkSuggestDismissed,
  setApkSuggestDismissed,
} from './apkSuggest'
export {
  type PlaylistShape,
  type PreacherShape,
  type SectionShape,
  type SermonShape,
} from './domain/common'
export { getParseJsonWithSchema } from './getParseJsonWithSchema'
export {
  DEFAULT_INVIDIOUS_BASE_URL,
  DEFAULT_SETTINGS,
  type ImportSettings,
  loadImportSettings,
  persistImportSettings,
  readImportSettings,
} from './importSettings'
export { importSettingsSchema, legacyImportSettingsSchema } from './importSettingsSchema'
export { isOnlineAtom, serverUnreachableAtom } from './network'
export { isScreenTransitioningAtom } from './screenTransition'
export { markSessionExpired, sessionExpiredAtom } from './sessionExpiry'
export {
  hapticsEnabledAtom,
  initServerUrlAction,
  loadHapticsEnabled,
  loadToursDisabled,
  serverUrlAtom,
  setHapticsEnabled,
  setServerUrlAction,
  setToursDisabled,
  setToursSeenVersion,
  TOURS_SEEN_VERSION_KEY,
  toursDisabledAtom,
} from './settings'
export { showToast, toastAtom } from './toast'
export { checkForUpdateAction, latestVersionAtom, releaseUrlAtom } from './update'
export {
  isBusyUpdateState,
  updateDialogVisibleAtom,
  updateErrorAtom,
  updateErrorKindAtom,
  updateProgressAtom,
  type UpdateState,
  updateStateAtom,
} from './updateInstall'
export {
  resetUpdateAction,
  resumeUpdateAfterPermissionAction,
  startUpdateAction,
} from './updateInstallFlow'
export { decideOtaAutoApply } from './updateOtaAutoApply'
export {
  decideOtaForegroundCheck,
  OTA_FOREGROUND_CHECK_THROTTLE_MS,
  type OtaCheckTrigger,
  otaResumeCheckRequiredAtom,
  resolveOtaForegroundCheckOutcome,
} from './updateOtaForegroundCheck'
export { checkAndDownloadOtaUpdate } from './updateOtaStatus'
export { decideReleaseForegroundCheck, RELEASE_CHECK_PERIOD_MS } from './updateReleaseCheckGate'
export { webUpdateModalVisibleAtom } from './webUpdateVisibility'
