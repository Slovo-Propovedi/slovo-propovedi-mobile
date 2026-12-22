import { act } from '@testing-library/react-native'
import { Platform, TextInput } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { renderWithProviders } from 'shared/mocks'
import { SEARCH_PILL_HEIGHT } from '../lib/searchPillStretch'
import { PlaylistSearchItem } from './PlaylistSearchItem'

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn(),
}))

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
  useNavigation: () => ({ addListener: jest.fn() }),
}))

// The collapsed host blocks every touch, so a pointer cannot reach the button:
// a keyboard/D-pad activation calls the same handler. Capturing that handler
// exercises the item's open glue without simulating a touch the host rejects.
let mockOpenSearchFromButton: (() => void) | undefined

jest.mock('./PlaylistSearchOpenButton', () => {
  const { View } = jest.requireActual('react-native')

  return {
    PlaylistSearchOpenButton: (props: { onOpenSearch: () => void }) => {
      mockOpenSearchFromButton = props.onOpenSearch

      return <View />
    },
  }
})

const HEADER_HEIGHT = 90.1818
const shared = (value: number) => ({ value }) as unknown as SharedValue<number>
const focusField = () =>
  (TextInput as unknown as { prototype: { focus: jest.Mock } }).prototype.focus

const buildItem = (isVisible: boolean, onOpenSearch: () => void) => (
  <PlaylistSearchItem
    isPinned={false}
    isSearchAvailable
    scrollY={shared(0)}
    isVisible={isVisible}
    onCloseSearch={jest.fn()}
    onOpenSearch={onOpenSearch}
    headerHeight={HEADER_HEIGHT}
    revealHeight={shared(isVisible ? SEARCH_PILL_HEIGHT : 0)}
  />
)

describe('<PlaylistSearchItem> caret on open', () => {
  test('a touch-web open moves the caret into the field it reveals', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    const originalNavigator = globalThis.navigator
    const originalWindow = globalThis.window
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { maxTouchPoints: 5 },
    })
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: { matchMedia: () => ({ matches: false }) },
      writable: true,
    })
    try {
      const onOpenSearch = jest.fn()
      const focus = focusField()
      const { rerender } = await renderWithProviders(buildItem(false, onOpenSearch))
      focus.mockClear()

      await act(async () => {
        mockOpenSearchFromButton?.()
      })
      expect(onOpenSearch).toHaveBeenCalledTimes(1)

      await act(async () => {
        rerender(buildItem(true, onOpenSearch))
      })

      expect(focus).toHaveBeenCalledTimes(1)
    } finally {
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: originalNavigator,
      })
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: originalWindow,
        writable: true,
      })
      restorePlatform.restore()
    }
  })

  test('a native open keeps the caret where the platform puts it', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      const onOpenSearch = jest.fn()
      const focus = focusField()
      const { rerender } = await renderWithProviders(buildItem(false, onOpenSearch))
      focus.mockClear()

      await act(async () => {
        mockOpenSearchFromButton?.()
      })

      await act(async () => {
        rerender(buildItem(true, onOpenSearch))
      })

      expect(focus).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
    }
  })
})
