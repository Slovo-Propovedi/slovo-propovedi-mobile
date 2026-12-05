import { createCtx } from '@reatom/framework'
import { Platform } from 'react-native'
import {
  isSearchChromeRetractAtom,
  isSearchFieldFocusedAtom,
  setSearchFieldFocused,
} from './model-searchField'

describe('setSearchFieldFocused', () => {
  test('writes the field focus flag', () => {
    const ctx = createCtx()

    expect(ctx.get(isSearchFieldFocusedAtom)).toBe(false)

    setSearchFieldFocused(ctx, true)
    expect(ctx.get(isSearchFieldFocusedAtom)).toBe(true)

    setSearchFieldFocused(ctx, false)
    expect(ctx.get(isSearchFieldFocusedAtom)).toBe(false)
  })
})

describe('isSearchChromeRetractAtom', () => {
  test('mirrors the focus flag on native', () => {
    const ctx = createCtx()

    expect(ctx.get(isSearchChromeRetractAtom)).toBe(false)

    setSearchFieldFocused(ctx, true)
    expect(ctx.get(isSearchChromeRetractAtom)).toBe(true)
  })

  test('never retracts the compact chrome on web', () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const ctx = createCtx()

      setSearchFieldFocused(ctx, true)

      // On web the focus flag only gates the keyboard lift: the island and
      // mini player must stay visible under the keyboard.
      expect(ctx.get(isSearchChromeRetractAtom)).toBe(false)
    } finally {
      restorePlatform.restore()
    }
  })
})
