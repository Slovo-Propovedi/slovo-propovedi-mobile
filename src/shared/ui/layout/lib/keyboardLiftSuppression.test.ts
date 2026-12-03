import { act, renderHook } from '@testing-library/react-native'
import { getEffectiveKeyboardLift, setKeyboardLiftSuppressed } from './keyboardLiftSuppression'
import { useKeyboardLiftSuppression } from './useKeyboardLiftSuppression'

const SEARCH_OWNER = 'test-search'
const PLAYLIST_OWNER = 'test-playlist'
const KEYBOARD_HEIGHT = 240

describe('keyboard lift suppression owners', () => {
  afterEach(() => {
    setKeyboardLiftSuppressed(false, SEARCH_OWNER)
    setKeyboardLiftSuppressed(false, PLAYLIST_OWNER)
  })

  test('keeps the chrome under the keyboard while any owner holds a claim', () => {
    setKeyboardLiftSuppressed(true, SEARCH_OWNER)
    setKeyboardLiftSuppressed(true, PLAYLIST_OWNER)

    expect(getEffectiveKeyboardLift(KEYBOARD_HEIGHT)).toBe(0)

    setKeyboardLiftSuppressed(false, SEARCH_OWNER)

    // One surface releasing must not hand the lift back to the other.
    expect(getEffectiveKeyboardLift(KEYBOARD_HEIGHT)).toBe(0)

    setKeyboardLiftSuppressed(false, PLAYLIST_OWNER)

    expect(getEffectiveKeyboardLift(KEYBOARD_HEIGHT)).toBe(-KEYBOARD_HEIGHT)
  })

  test('keeps the lift suppressed for the whole active lifetime of a hook owner', async () => {
    const { rerender, unmount } = await renderHook(() =>
      useKeyboardLiftSuppression(SEARCH_OWNER, true),
    )

    expect(getEffectiveKeyboardLift(KEYBOARD_HEIGHT)).toBe(0)

    await rerender(undefined)

    expect(getEffectiveKeyboardLift(KEYBOARD_HEIGHT)).toBe(0)

    await act(async () => unmount())

    expect(getEffectiveKeyboardLift(KEYBOARD_HEIGHT)).toBe(-KEYBOARD_HEIGHT)
  })

  test('releases the claim when the hook owner becomes inactive', async () => {
    const { rerender } = await renderHook(
      ({ isActive }: { isActive: boolean }) => useKeyboardLiftSuppression(PLAYLIST_OWNER, isActive),
      { initialProps: { isActive: true } },
    )

    expect(getEffectiveKeyboardLift(KEYBOARD_HEIGHT)).toBe(0)

    await rerender({ isActive: false })

    expect(getEffectiveKeyboardLift(KEYBOARD_HEIGHT)).toBe(-KEYBOARD_HEIGHT)
  })
})
