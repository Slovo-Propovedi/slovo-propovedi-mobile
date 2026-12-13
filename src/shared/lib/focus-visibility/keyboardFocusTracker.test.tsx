import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { renderHookWithProviders } from '../../mocks/renderWithProviders'
import { ctx } from '../reatom-ctx'
import { createKeyDownEvent } from '../testing/createKeyEvent'
import { installFakeDom } from '../testing/installFakeDom'
import { isKeyboardFocusAtom } from './isKeyboardFocus'
import { useKeyboardFocusTracking } from './useKeyboardFocusTracking'

const POINTER_DOWN_EVENT = 'pointerdown'

const renderTracking = async () => renderHookWithProviders(() => useKeyboardFocusTracking())

const firePointerDown = async (windowTarget: ReturnType<typeof installFakeDom>['window']) => {
  await act(async () => {
    windowTarget.getListeners(POINTER_DOWN_EVENT).forEach(listener => listener())
  })
}

describe('keyboard focus tracking', () => {
  beforeEach(() => {
    isKeyboardFocusAtom(ctx, true)
  })

  test('assumes keyboard modality until a pointer proves otherwise', () => {
    expect(ctx.get(isKeyboardFocusAtom)).toBe(true)
  })

  test('flips to pointer modality on pointerdown and back on keydown', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderTracking()

      await firePointerDown(dom.window)
      expect(ctx.get(isKeyboardFocusAtom)).toBe(false)

      await act(async () => {
        dom.fireKeyDown(createKeyDownEvent('Tab'))
      })
      expect(ctx.get(isKeyboardFocusAtom)).toBe(true)
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('keeps one window listener set shared by every consumer', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const first = await renderTracking()
      expect(dom.window.getListenerCount()).toBe(2)

      const second = await renderTracking()
      expect(dom.window.getListenerCount()).toBe(2)

      await act(async () => {
        first.unmount()
      })
      expect(dom.window.getListenerCount()).toBe(2)

      await act(async () => {
        second.unmount()
      })
      expect(dom.window.getListenerCount()).toBe(0)
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('never attaches listeners outside web', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      await renderTracking()

      expect(dom.window.getListenerCount()).toBe(0)
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })
})
