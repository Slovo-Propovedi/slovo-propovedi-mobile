// Each row holds its own atom subscriptions and an async cache check, so the
// default window (21 viewports) lands in one expensive mount wave. Match the
// offline list's tuned window (docs/screens/offline.md) until rows get cheaper.
export const PLAYLIST_LIST_TUNING = {
  initialNumToRender: 8,
  maxToRenderPerBatch: 8,
  windowSize: 7,
} as const

// Anchor the first visible row while the in-flow hero header reflows on
// rotation; VirtualizedList adds +1 for the header component itself.
export const PLAYLIST_MAINTAIN_VISIBLE_POSITION = { minIndexForVisible: 0 }
