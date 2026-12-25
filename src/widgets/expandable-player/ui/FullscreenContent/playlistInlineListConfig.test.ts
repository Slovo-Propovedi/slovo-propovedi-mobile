import {
  getInlinePlayerListTuning,
  INLINE_PLAYER_COLD_INITIAL_NUM_TO_RENDER,
  INLINE_PLAYER_LIST_TUNING,
} from './playlistInlineListConfig'

describe('getInlinePlayerListTuning', () => {
  test('renders a small first batch while the cold cascade runs', () => {
    const cold = getInlinePlayerListTuning(true)

    expect(cold.initialNumToRender).toBe(INLINE_PLAYER_COLD_INITIAL_NUM_TO_RENDER)
    expect(cold.initialNumToRender).toBeLessThan(INLINE_PLAYER_LIST_TUNING.initialNumToRender)
    expect(cold.maxToRenderPerBatch).toBe(INLINE_PLAYER_LIST_TUNING.maxToRenderPerBatch)
    expect(cold.windowSize).toBe(INLINE_PLAYER_LIST_TUNING.windowSize)
  })

  test('keeps the warmed list tuning unchanged', () => {
    expect(getInlinePlayerListTuning(false)).toBe(INLINE_PLAYER_LIST_TUNING)
  })
})
