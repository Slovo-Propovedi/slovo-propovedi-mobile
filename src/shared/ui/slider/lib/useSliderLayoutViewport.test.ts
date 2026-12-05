import { Platform } from 'react-native'
import { renderHookWithProviders } from '../../../mocks/renderWithProviders'
import { MAX_SLIDER_LAYOUT_BASIS } from '../slider-layout.lib'
import { useSliderLayoutViewport } from './useSliderLayoutViewport'

const ORIGINAL_PLATFORM = Platform.OS

let mockWindowWidth = 0
let mockWindowHeight = 0

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

const renderViewportAt = async (width: number, height: number) => {
  mockWindowWidth = width
  mockWindowHeight = height

  const { result } = await renderHookWithProviders(() => useSliderLayoutViewport())

  return result.current.layoutViewport
}

describe('useSliderLayoutViewport', () => {
  afterEach(() => {
    Platform.OS = ORIGINAL_PLATFORM
  })

  test('sizes from the short side of a phone in landscape', async () => {
    expect(await renderViewportAt(844, 390)).toBe(390)
  })

  test('does not resize on rotation: the short side is the basis either way', async () => {
    const portraitViewport = await renderViewportAt(390, 844)
    const landscapeViewport = await renderViewportAt(844, 390)

    expect(portraitViewport).toBe(390)
    expect(landscapeViewport).toBe(390)
  })

  test('sizes from the short side on web too: a short window is not capped to the ceiling', async () => {
    // A 700x300 web window used to size cards from the live width (730 -> the
    // 430 cap). The slider basis follows the short side on every platform, so
    // the cards shrink with the window height instead of staying phone-sized.
    Platform.OS = 'web'

    expect(await renderViewportAt(700, 300)).toBe(300)
  })

  test('caps the short side at the biggest-phone reference on web', async () => {
    Platform.OS = 'web'

    expect(await renderViewportAt(1366, 900)).toBe(MAX_SLIDER_LAYOUT_BASIS)
  })
})
