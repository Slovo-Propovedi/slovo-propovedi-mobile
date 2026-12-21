import { act, screen } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { isKeyboardFocusAtom } from '../../lib/focus-visibility/isKeyboardFocus'
import { installFakeDom } from '../../lib/testing/installFakeDom'
import { getSharedTestCtx, renderWithProviders } from '../../mocks'
import { ArrowHintOverlay } from './ArrowHintOverlay'

const ARROW_ATTRIBUTE = 'data-arrow-hint'
const TABBAR_RECT = { height: 60, left: 100, top: 700, width: 80 }
const SLIDER_RECT = { height: 200, left: 200, top: 400, width: 160 }
const PILL_RECT = { height: 48, left: 20, top: 820, width: 48 }

const memberOf = (group: string, rect: typeof TABBAR_RECT) => {
  const container = {
    getAttribute: (name: string) => (name === ARROW_ATTRIBUTE ? group : null),
  }

  return {
    closest: (selector: string) => (selector === `[${ARROW_ATTRIBUTE}]` ? container : null),
    getBoundingClientRect: () => rect,
  }
}

describe('<ArrowHintOverlay>', () => {
  let dom: ReturnType<typeof installFakeDom>
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  const setActive = (active: unknown) => {
    Object.defineProperty(dom.document, 'activeElement', {
      configurable: true,
      value: active,
      writable: true,
    })
  }

  const fire = async (type: string) => {
    await act(async () => {
      dom.document.getListeners(type).forEach(listener => listener())
    })
  }

  beforeEach(() => {
    dom = installFakeDom()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    isKeyboardFocusAtom(getSharedTestCtx(), true)
  })

  afterEach(() => {
    restorePlatform.restore()
    dom.restore()
  })

  test('shows the right hint above a focused member and follows focus across group types', async () => {
    await renderWithProviders(<ArrowHintOverlay />)

    setActive(memberOf('tabbar', TABBAR_RECT))
    await fire('focusin')
    expect(screen.getByText('←/→')).toBeTruthy()
    expect(screen.getByText('по вкладкам')).toBeTruthy()

    setActive(memberOf('slider', SLIDER_RECT))
    await fire('focusin')
    expect(screen.getByText('↑/↓')).toBeTruthy()
    expect(screen.getByText('между слайдерами')).toBeTruthy()

    setActive(memberOf('pill', PILL_RECT))
    await fire('focusin')
    expect(screen.getByText('←/→')).toBeTruthy()
    expect(screen.getByText('по кнопкам')).toBeTruthy()
  })

  test('hides on pointerdown and blur', async () => {
    await renderWithProviders(<ArrowHintOverlay />)
    setActive(memberOf('slider', SLIDER_RECT))
    await fire('focusin')
    expect(screen.getByText('↑/↓')).toBeTruthy()

    await fire('pointerdown')
    expect(screen.queryByText('↑/↓')).toBeNull()

    await fire('focusin')
    expect(screen.getByText('↑/↓')).toBeTruthy()

    setActive(null)
    await fire('focusout')
    expect(screen.queryByText('↑/↓')).toBeNull()
  })

  test('hides when pointer input disarms keyboard modality', async () => {
    await renderWithProviders(<ArrowHintOverlay />)
    setActive(memberOf('slider', SLIDER_RECT))
    await fire('focusin')
    expect(screen.getByText('↑/↓')).toBeTruthy()

    await act(async () => {
      isKeyboardFocusAtom(getSharedTestCtx(), false)
    })

    expect(screen.queryByText('↑/↓')).toBeNull()
  })
})
