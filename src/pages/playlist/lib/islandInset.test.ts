import { Platform } from 'react-native'
import { SLIDER_REST_INSET } from 'shared/ui'
import { getIslandMargin, ISLAND_MARGIN, NATIVE_HEADER_SIDE_INSET } from './islandInset'

const EXPECTED_NATIVE_INSET = Platform.select({ android: 16, default: 16 })

describe('islandInset', () => {
  test('is the native header inset of the current platform, known before layout', () => {
    expect(NATIVE_HEADER_SIDE_INSET).toBe(EXPECTED_NATIVE_INSET)
    expect(ISLAND_MARGIN).toBe(SLIDER_REST_INSET - EXPECTED_NATIVE_INSET)
    expect(ISLAND_MARGIN).toBe(8)
  })

  test('tops the native inset up to the content gutter, never below zero', () => {
    expect(getIslandMargin(16, SLIDER_REST_INSET)).toBe(8)
    expect(getIslandMargin(0, SLIDER_REST_INSET)).toBe(SLIDER_REST_INSET)
    expect(getIslandMargin(40, SLIDER_REST_INSET)).toBe(0)
  })
})
