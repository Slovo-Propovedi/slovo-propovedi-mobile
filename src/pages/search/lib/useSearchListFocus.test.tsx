import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { createKeyDownEvent } from 'shared/lib/testing'
import { getSharedTestCtx, renderHookWithProviders } from 'shared/mocks'
import { useSearchListFocus } from './useSearchListFocus'

let mockIsDpadPlatform = false

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

jest.mock('shared/lib/tv/isDpadNavigationPlatform', () => ({
  isDpadNavigationPlatform: () => mockIsDpadPlatform,
}))

const renderFocus = (options: {
  resultRowCount: number
  resultStopsPerRow: 1 | 3
  suggestionCount: number
}) => renderHookWithProviders(() => useSearchListFocus(options))

describe('useSearchListFocus', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty> | undefined

  afterEach(() => {
    mockIsDpadPlatform = false
    restorePlatform?.restore()
    restorePlatform = undefined
  })

  test('keeps suggestions and results in one web roving ribbon', async () => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    const { result } = await renderFocus({
      resultRowCount: 2,
      resultStopsPerRow: 3,
      suggestionCount: 2,
    })

    expect(result.current.getRowFocus(0)?.menuRef).toBeUndefined()
    expect(result.current.getRowFocus(2)?.memberStops).toHaveLength(2)

    await act(async () => {
      result.current.getRowFocus(1)?.onFocus?.()
    })
    expect(result.current.getRowFocus(1)?.tabIndex).toBe(0)

    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent('ArrowDown'))
    })
    expect(result.current.getRowFocus(2)?.tabIndex).toBe(0)

    await act(async () => {
      result.current.containerProps.onKeyDown(createKeyDownEvent('ArrowUp'))
    })
    expect(result.current.getRowFocus(1)?.tabIndex).toBe(0)
  })

  test('puts suggestions and results into the same TV D-pad group', async () => {
    mockIsDpadPlatform = true
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    const { result } = await renderFocus({
      resultRowCount: 1,
      resultStopsPerRow: 3,
      suggestionCount: 2,
    })

    const keyTarget = result.current.containerProps.keyTarget
    expect(keyTarget).toBeTruthy()
    expect(keyTarget?.focusable).toBe(true)
    expect(result.current.getRowFocus(0)?.native?.focusable).toBe(false)
    expect(result.current.getRowFocus(2)?.native?.focusable).toBe(false)

    await act(async () => {
      keyTarget?.onPressIn?.()
      keyTarget?.onPressOut?.()
    })

    expect(result.current.getRowFocus(0)?.native?.focusable).toBe(true)
    expect(result.current.getRowFocus(1)?.native?.focusable).toBe(true)
    expect(result.current.getRowFocus(2)?.native?.focusable).toBe(true)
    expect(result.current.getRowFocus(2)?.memberStops?.[1]?.native?.focusable).toBe(true)
  })
})
