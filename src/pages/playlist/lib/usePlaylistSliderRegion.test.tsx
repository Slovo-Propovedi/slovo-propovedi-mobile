import { act, screen } from '@testing-library/react-native'
import { Platform, View } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { createListFocusModel } from 'shared/lib/list-navigation/createListFocusModel'
import { installFakeDom } from 'shared/lib/testing/installFakeDom'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { ArrowHintOverlay, ListFocusHintChip } from 'shared/ui'
import {
  LISTEN_SLIDER_CARD_HINTS,
  LISTEN_SLIDER_HINTS,
} from 'shared/ui/list-focus-container/webHintPresets'
import { usePlaylistSliderRegion } from './usePlaylistSliderRegion'

const CARD_SELECTOR = '[data-testid="slider-item"]'
const REGION_SELECTOR = '[data-testid="slider-root"]'
const BETWEEN_SLIDERS = 'между слайдерами'
const BETWEEN_CARDS = 'между карточками'

const activeElement = (isCard: boolean) => ({
  closest: (selector: string) => {
    if (selector === REGION_SELECTOR) return {}
    if (isCard && selector === CARD_SELECTOR) return {}

    return null
  },
})

const Probe = () => {
  const { hints, isRegionFocused } = usePlaylistSliderRegion()
  const model = createListFocusModel(2)

  return (
    <View>
      <ListFocusHintChip model={model} webHints={hints} webVisible={isRegionFocused} />
      <ArrowHintOverlay />
    </View>
  )
}

describe('usePlaylistSliderRegion', () => {
  let dom: ReturnType<typeof installFakeDom>
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  const focus = async (isCard: boolean) => {
    Object.defineProperty(dom.document, 'activeElement', {
      configurable: true,
      value: activeElement(isCard),
      writable: true,
    })
    await act(async () => {
      dom.document.getListeners('focusin').forEach(listener => listener())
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

  test('shows one chip: three items on a focused card, two on a header', async () => {
    await renderWithProviders(<Probe />)

    await focus(true)
    expect(screen.getAllByText('Tab')).toHaveLength(1)
    expect(screen.getAllByText('↑/↓')).toHaveLength(1)
    expect(screen.getByText(BETWEEN_CARDS)).toBeTruthy()
    expect(screen.getByText(BETWEEN_SLIDERS)).toBeTruthy()
    expect(LISTEN_SLIDER_CARD_HINTS).toHaveLength(3)

    await focus(false)
    expect(screen.getAllByText('Tab')).toHaveLength(1)
    expect(screen.getAllByText('↑/↓')).toHaveLength(1)
    expect(screen.getByText(BETWEEN_SLIDERS)).toBeTruthy()
    expect(screen.queryByText(BETWEEN_CARDS)).toBeNull()
    expect(LISTEN_SLIDER_HINTS).toHaveLength(2)
  })

  test('switches items in place without remounting the chip', async () => {
    await renderWithProviders(<Probe />)
    await focus(true)
    const tabItem = screen.getByText('Tab')

    await focus(false)
    expect(screen.getByText('Tab')).toBe(tabItem)
    expect(screen.queryByText(BETWEEN_CARDS)).toBeNull()
  })
})
