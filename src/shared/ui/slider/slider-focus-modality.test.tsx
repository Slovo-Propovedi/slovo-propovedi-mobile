import { act, fireEvent, screen } from '@testing-library/react-native'
import { type PropsWithChildren } from 'react'
import { Platform } from 'react-native'
import { isKeyboardFocusAtom } from '../../lib/focus-visibility/isKeyboardFocus'
import { useKeyboardFocusTracking } from '../../lib/focus-visibility/useKeyboardFocusTracking'
import { ctx } from '../../lib/reatom-ctx'
import { createKeyDownEvent } from '../../lib/testing/createKeyEvent'
import { installFakeDom } from '../../lib/testing/installFakeDom'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { SLIDER_FOCUS_RING_TEST_ID } from './slider-focus-ring'
import { SliderItem } from './slider-item/slider-item'
import { SliderTitle } from './slider-title'

const ARTWORK = 'https://example.com/artwork.jpg'
const TITLE = 'Секция'
const POINTER_DOWN_EVENT = 'pointerdown'

// The tracker lives where `_layout` mounts it: above the content, inside the
// reatom provider whose ctx the slider reads.
const KeyboardFocusTracking = ({ children }: PropsWithChildren) => {
  useKeyboardFocusTracking()

  return <>{children}</>
}

const renderWithTracking = (ui: React.ReactElement) =>
  renderWithProviders(ui, { AdditionalWrapper: KeyboardFocusTracking, ctx })

const pressPointer = async (windowTarget: ReturnType<typeof installFakeDom>['window']) => {
  await act(async () => {
    windowTarget.getListeners(POINTER_DOWN_EVENT).forEach(listener => listener())
  })
}

const originalNavigator = globalThis.navigator

const setTouchUserAgent = () => {
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { maxTouchPoints: 5 },
  })
}

const restoreNavigator = () => {
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: originalNavigator,
  })
}

describe('focus indicators follow the input modality on web', () => {
  beforeEach(() => {
    isKeyboardFocusAtom(ctx, false)
  })

  test('a focused slide draws no ring before Tab arms the keyboard mode', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderWithTracking(<SliderItem title='Hello' artwork={ARTWORK} />)
      const button = screen.getByRole('button')

      await fireEvent(button, 'focus')
      expect(screen.queryByTestId(SLIDER_FOCUS_RING_TEST_ID)).toBeNull()

      await act(async () => {
        dom.fireKeyDown(createKeyDownEvent('Tab'))
      })
      expect(screen.getByTestId(SLIDER_FOCUS_RING_TEST_ID)).toBeTruthy()
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('a clicked slide shows no ring until the keyboard takes over', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderWithTracking(<SliderItem title='Hello' artwork={ARTWORK} />)
      const button = screen.getByRole('button')

      await pressPointer(dom.window)
      await fireEvent(button, 'focus')
      expect(screen.queryByTestId(SLIDER_FOCUS_RING_TEST_ID)).toBeNull()

      await act(async () => {
        dom.fireKeyDown(createKeyDownEvent('Tab'))
      })
      expect(screen.getByTestId(SLIDER_FOCUS_RING_TEST_ID)).toBeTruthy()
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('a programmatic focus that follows an arrow key draws the ring', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderWithTracking(<SliderItem title='Hello' artwork={ARTWORK} />)
      const button = screen.getByRole('button')

      await pressPointer(dom.window)
      await act(async () => {
        dom.fireKeyDown(createKeyDownEvent('ArrowDown'))
      })
      await fireEvent(button, 'focus')

      expect(screen.getByTestId(SLIDER_FOCUS_RING_TEST_ID)).toBeTruthy()
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('touch web device with a keyboard: tap is ring-less, Tab draws the ring', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    setTouchUserAgent()
    try {
      await renderWithTracking(<SliderItem title='Hello' artwork={ARTWORK} />)
      const button = screen.getByRole('button')

      await pressPointer(dom.window)
      await fireEvent(button, 'focus')
      expect(screen.queryByTestId(SLIDER_FOCUS_RING_TEST_ID)).toBeNull()

      await act(async () => {
        dom.fireKeyDown(createKeyDownEvent('Tab'))
      })
      expect(screen.getByTestId(SLIDER_FOCUS_RING_TEST_ID)).toBeTruthy()
    } finally {
      restoreNavigator()
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('a keyboard-focused title keeps its ring', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderWithTracking(<SliderTitle title={TITLE} fontSize={24} />)
      const button = screen.getByRole('button', { name: TITLE })

      await act(async () => {
        dom.fireKeyDown(createKeyDownEvent('Tab'))
      })
      await fireEvent(button, 'focus')
      expect(screen.getByTestId(SLIDER_FOCUS_RING_TEST_ID)).toBeTruthy()

      await pressPointer(dom.window)
      expect(screen.queryByTestId(SLIDER_FOCUS_RING_TEST_ID)).toBeNull()
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })
})
