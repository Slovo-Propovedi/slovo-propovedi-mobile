const INITIAL_NUM_TO_RENDER = 10
// Cold queue open starts with a tiny first batch: the cascade stagger reveals
// the rest one row after another while FlatList grows the window in the
// background, so the first commit does not mount ten rows at once.
export const INLINE_PLAYER_COLD_INITIAL_NUM_TO_RENDER = 2

// Cell 0 is the compact-cover ListHeaderComponent; the header data item 0 is
// offset into cell 1.
export const STICKY_PLAYLIST_HEADER = [1]

// Both pager lists hold per-row subscriptions (cache, listening history) and a
// synchronous BlurHash decode per unique cover; the default 21-viewport window
// mounts dozens of offscreen rows in batches right after opening and keeps the
// JS thread busy past the first frame. Bound the window like the playlist and
// offline lists do for the same row cost.
export const INLINE_PLAYER_LIST_TUNING = {
  initialNumToRender: INITIAL_NUM_TO_RENDER,
  maxToRenderPerBatch: 8,
  windowSize: 7,
} as const

/**
 * Queue list tuning: reduced first batch on a cold cascade open, current tuning when warmed.
 * @param isCascadeOpen - Whether the queue list is opening with the cold cascade.
 */
export const getInlinePlayerListTuning = (isCascadeOpen: boolean) =>
  isCascadeOpen
    ? {
        ...INLINE_PLAYER_LIST_TUNING,
        initialNumToRender: INLINE_PLAYER_COLD_INITIAL_NUM_TO_RENDER,
      }
    : INLINE_PLAYER_LIST_TUNING
