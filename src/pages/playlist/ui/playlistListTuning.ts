// Each row holds its own atom subscriptions and an async cache check, so the
// default window (21 viewports) lands in one expensive mount wave. Match the
// offline list's tuned window (docs/screens/offline.md) until rows get cheaper.
export const PLAYLIST_LIST_TUNING = {
  initialNumToRender: 8,
  maxToRenderPerBatch: 8,
  windowSize: 7,
} as const
