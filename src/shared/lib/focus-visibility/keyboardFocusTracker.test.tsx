import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { renderHookWithProviders } from '../../mocks/renderWithProviders'
import { ctx } from '../reatom-ctx'
import { createKeyDownEvent } from '../testing/createKeyEvent'
import { installFakeDom } from '../testing/installFakeDom'
import { isKeyboardFocusAtom, keyboardInputSourceAtom } from './isKeyboardFocus'
import { useKeyboardFocusTracking } from './useKeyboardFocusTracking'

const KEY_DOWN_EVENT = 'keydown'
const POINTER_DOWN_EVENT = 'pointerdown'
const originalNavigator = globalThis.navigator

const setTouchDevice = () => {
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { maxTouchPoints: 5 },
  })
}

const restoreTouchDevice = () => {
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: originalNavigator,
  })
}

const renderTracking = async () => renderHookWithProviders(() => useKeyboardFocusTracking())

const firePointerDown = async (windowTarget: ReturnType<typeof installFakeDom>['window']) => {
  await act(async () => {
    windowTarget.getListeners(POINTER_DOWN_EVENT).forEach(listener => listener())
  })
}

const fireClick = async (windowTarget: ReturnType<typeof installFakeDom>['window']) => {
  await act(async () => {
    windowTarget.getListeners('click').forEach(listener => listener())
  })
}

describe('keyboard focus tracking', () => {
  beforeEach(() => {
    isKeyboardFocusAtom(ctx, false)
  })

  test('starts disarmed until the keyboard is actually used', () => {
    expect(ctx.get(isKeyboardFocusAtom)).toBe(false)
  })

  test('arms on a navigation keydown and disarms on pointerdown', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderTracking()

      await act(async () => {
        dom.fireKeyDown(createKeyDownEvent('Tab'))
      })
      expect(ctx.get(isKeyboardFocusAtom)).toBe(true)
      expect(ctx.get(keyboardInputSourceAtom)).toBe('keyboard')

      await firePointerDown(dom.window)
      expect(ctx.get(isKeyboardFocusAtom)).toBe(false)
      expect(ctx.get(keyboardInputSourceAtom)).toBeNull()
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('registers the keydown arming listener in the capture phase with passive', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const rendered = await renderTracking()

      const keydownRegistration = dom.window.addEventListener.mock.calls.find(
        ([eventType]) => eventType === KEY_DOWN_EVENT,
      )
      expect(keydownRegistration?.[2]).toMatchObject({ capture: true, passive: true })

      await act(async () => {
        rendered.unmount()
      })
      const keydownRemoval = dom.window.removeEventListener.mock.calls.find(
        ([eventType]) => eventType === KEY_DOWN_EVENT,
      )
      expect(keydownRemoval?.[2]).toMatchObject({ capture: true })
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('desktop web: pointerdown (mouse click) disarms as landed', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderTracking()

      await act(async () => {
        dom.fireKeyDown(createKeyDownEvent('ArrowDown'))
      })
      expect(ctx.get(isKeyboardFocusAtom)).toBe(true)

      await firePointerDown(dom.window)
      expect(ctx.get(isKeyboardFocusAtom)).toBe(false)
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('touch web: Tab arms and pointerdown disarms', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    setTouchDevice()
    try {
      await renderTracking()

      await act(async () => {
        dom.fireKeyDown(createKeyDownEvent('Tab'))
      })
      expect(ctx.get(isKeyboardFocusAtom)).toBe(true)
      expect(ctx.get(keyboardInputSourceAtom)).toBe('keyboard')

      await firePointerDown(dom.window)
      expect(ctx.get(isKeyboardFocusAtom)).toBe(false)
      expect(ctx.get(keyboardInputSourceAtom)).toBeNull()
    } finally {
      restoreTouchDevice()
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('touch web: a connected keyboard arms on every key, not just Tab', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    setTouchDevice()
    try {
      await renderTracking()

      await act(async () => {
        dom.fireKeyDown(createKeyDownEvent('ArrowDown'))
      })
      expect(ctx.get(isKeyboardFocusAtom)).toBe(true)

      await firePointerDown(dom.window)
      expect(ctx.get(isKeyboardFocusAtom)).toBe(false)

      await act(async () => {
        dom.fireKeyDown(createKeyDownEvent('Enter'))
      })
      expect(ctx.get(isKeyboardFocusAtom)).toBe(true)
    } finally {
      restoreTouchDevice()
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('typing a non-navigation key arms the modality as keyboard input', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderTracking()

      await act(async () => {
        dom.fireKeyDown(createKeyDownEvent('a'))
      })

      expect(ctx.get(isKeyboardFocusAtom)).toBe(true)
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('desktop web: a click event disarms pointer focus even without pointerdown', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderTracking()

      await act(async () => {
        dom.fireKeyDown(createKeyDownEvent('Tab'))
      })
      expect(ctx.get(isKeyboardFocusAtom)).toBe(true)

      await fireClick(dom.window)
      expect(ctx.get(isKeyboardFocusAtom)).toBe(false)
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('keeps the keyboard modality when a keyboard activation dispatches a detail-0 click', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderTracking()

      await act(async () => {
        dom.fireKeyDown(createKeyDownEvent('Enter'))
      })
      expect(ctx.get(isKeyboardFocusAtom)).toBe(true)

      await act(async () => {
        dom.window.getListeners('click').forEach(listener => listener({ detail: 0, type: 'click' }))
      })
      expect(ctx.get(isKeyboardFocusAtom)).toBe(true)

      await act(async () => {
        dom.window.getListeners('click').forEach(listener => listener({ detail: 1, type: 'click' }))
      })
      expect(ctx.get(isKeyboardFocusAtom)).toBe(false)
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
      expect(dom.window.getListenerCount()).toBe(3)

      const second = await renderTracking()
      expect(dom.window.getListenerCount()).toBe(3)

      await act(async () => {
        first.unmount()
      })
      expect(dom.window.getListenerCount()).toBe(3)

      await act(async () => {
        second.unmount()
      })
      expect(dom.window.getListenerCount()).toBe(0)
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('never attaches window listeners outside web', async () => {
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
