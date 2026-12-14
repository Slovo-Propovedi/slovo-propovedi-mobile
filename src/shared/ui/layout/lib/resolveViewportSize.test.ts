import { resolveViewportSize } from './resolveViewportSize'

const PORTRAIT = { height: 800, width: 400 }
const LANDSCAPE = { height: 400, width: 800 }

describe('resolveViewportSize', () => {
  test('falls back to the live window dimensions without a native frame', () => {
    expect(resolveViewportSize(null, PORTRAIT.width, PORTRAIT.height)).toEqual(PORTRAIT)
  })

  test('takes the native frame when it reports the other orientation', () => {
    // Portrait window dims still lag while the native frame already flipped.
    expect(resolveViewportSize(LANDSCAPE, PORTRAIT.width, PORTRAIT.height)).toEqual(LANDSCAPE)
    expect(resolveViewportSize(PORTRAIT, LANDSCAPE.width, LANDSCAPE.height)).toEqual(PORTRAIT)
  })

  test('keeps the live window dimensions for a same-orientation resize', () => {
    // Split screen / window drag: the native frame is portrait too, so the live
    // width wins even though the frame numbers differ.
    expect(resolveViewportSize({ height: 800, width: 390 }, 420, 800)).toEqual({
      height: 800,
      width: 420,
    })
  })

  test('keeps the live tv viewport for a same-orientation native frame', () => {
    expect(resolveViewportSize({ height: 540, width: 960 }, 960, 540)).toEqual({
      height: 540,
      width: 960,
    })
  })

  test('ignores a native frame with unresolved or non-positive dimensions', () => {
    expect(resolveViewportSize({ height: Number.NaN, width: Number.NaN }, 960, 540)).toEqual({
      height: 540,
      width: 960,
    })
    expect(resolveViewportSize({ height: 0, width: 0 }, 960, 540)).toEqual({
      height: 540,
      width: 960,
    })
  })

  test('sanitizes non-finite window dimensions to a finite viewport', () => {
    expect(resolveViewportSize(null, Number.NaN, 540)).toEqual({ height: 540, width: 0 })
    expect(resolveViewportSize(null, 960, Number.NaN)).toEqual({ height: 0, width: 960 })
  })
})
