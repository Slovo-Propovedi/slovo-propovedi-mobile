import { Platform } from 'react-native'
import { renderHookWithProviders } from '../../../mocks/renderWithProviders'
import {
  BAR_TOP_ISLAND_MARGIN,
  WIDE_ACTIONS_TOP,
  WIDE_BAR_ROW_HEIGHT,
  WIDE_TAB_ISLAND_HEIGHT,
  WIDE_TOP_ROW_OFFSET,
} from '../bottomBarLayout'
import { useWideHeaderTopOffset } from './useWideHeaderTopOffset'

let mockWindowHeight = 800
let mockWindowWidth = 1280
let mockTopInset = 0

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

jest.mock('react-native-safe-area-context', () => {
  const actual = jest.requireActual('react-native-safe-area-context')

  return {
    ...actual,
    useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: mockTopInset }),
  }
})

const ORIGINAL_OS = Platform.OS
const isTvSpy = jest.spyOn(Platform, 'isTV', 'get')

const renderOffset = async () => {
  const { result } = await renderHookWithProviders(() => useWideHeaderTopOffset())

  return result.current
}

beforeEach(() => {
  mockWindowWidth = 1280
  mockWindowHeight = 800
  mockTopInset = 0
  Platform.OS = ORIGINAL_OS
  isTvSpy.mockReturnValue(false)
})

afterAll(() => {
  Platform.OS = ORIGINAL_OS
  isTvSpy.mockRestore()
})

describe('useWideHeaderTopOffset', () => {
  test('desktop web aligns the header row with the tab island top line', async () => {
    Platform.OS = 'web'

    const offset = await renderOffset()

    expect(offset).toBe(WIDE_TOP_ROW_OFFSET)
    expect(offset).toBe(BAR_TOP_ISLAND_MARGIN + WIDE_BAR_ROW_HEIGHT - WIDE_TAB_ISLAND_HEIGHT)
    expect(offset).toBe(WIDE_ACTIONS_TOP)
  })

  test('desktop web keeps the offset below a real top safe-area inset', async () => {
    Platform.OS = 'web'
    mockTopInset = 20

    expect(await renderOffset()).toBe(20 + WIDE_TOP_ROW_OFFSET)
  })

  test('Android TV aligns from the screen-edge safe-area top', async () => {
    Platform.OS = 'android'
    isTvSpy.mockReturnValue(true)
    mockWindowWidth = 960
    mockWindowHeight = 540

    expect(await renderOffset()).toBe(WIDE_TOP_ROW_OFFSET)
  })

  test('compact mobile web keeps the native header placement', async () => {
    Platform.OS = 'web'
    mockWindowWidth = 390
    mockWindowHeight = 844

    expect(await renderOffset()).toBeNull()
  })

  test('native wide tablet keeps the native header placement', async () => {
    Platform.OS = 'android'
    mockTopInset = 24

    expect(await renderOffset()).toBeNull()
  })
})
