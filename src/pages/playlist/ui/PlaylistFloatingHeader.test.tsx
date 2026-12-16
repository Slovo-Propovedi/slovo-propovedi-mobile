import { render } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { TAB_BAR_ISLAND_HEIGHT, WIDE_TOP_ROW_OFFSET } from 'shared/ui/layout'
import { NATIVE_HEADER_SIDE_INSET } from '../lib/islandInset'
import { PlaylistFloatingHeader } from './PlaylistFloatingHeader'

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

jest.mock('./PlaylistBackIsland', () => {
  const { Text } = jest.requireActual('react-native')

  return { PlaylistBackIsland: () => <Text>back</Text> }
})

jest.mock('./PlaylistActionsIsland', () => {
  const { Text } = jest.requireActual('react-native')

  return { PlaylistActionsIsland: () => <Text>actions</Text> }
})

const ORIGINAL_OS = Platform.OS
const isTvSpy = jest.spyOn(Platform, 'isTV', 'get')

const PLAYLIST: PlaylistData = {
  artwork: null,
  description: '',
  id: 'playlist-1',
  sermons: [],
  title: 'Плейлист',
}

const CACHE_STATUS = { allCached: false, cachedCount: 0, totalCount: 0 }
const TEST_ID = 'playlist-floating-header'

const renderHeader = () =>
  render(
    <PlaylistFloatingHeader
      isLight
      tracksData={[]}
      playlist={PLAYLIST}
      cacheStatus={CACHE_STATUS}
      onAddAllToPlaylist={jest.fn()}
      playlistTitle={PLAYLIST.title}
    />,
  )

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

describe('<PlaylistFloatingHeader>', () => {
  test('desktop web places the row on the shared wide top line', async () => {
    Platform.OS = 'web'

    const { getByTestId, getByText } = await renderHeader()
    const style = StyleSheet.flatten(getByTestId(TEST_ID).props.style)

    expect(getByText('back')).toBeTruthy()
    expect(getByText('actions')).toBeTruthy()
    expect(style).toMatchObject({
      height: TAB_BAR_ISLAND_HEIGHT,
      justifyContent: 'space-between',
      paddingHorizontal: 0,
      position: 'absolute',
      top: WIDE_TOP_ROW_OFFSET,
    })
  })

  test('Android TV places the row at the shared offset from the screen edge', async () => {
    Platform.OS = 'android'
    isTvSpy.mockReturnValue(true)
    mockWindowWidth = 960
    mockWindowHeight = 540

    const { getByTestId } = await renderHeader()
    const style = StyleSheet.flatten(getByTestId(TEST_ID).props.style)

    expect(style).toMatchObject({
      paddingHorizontal: NATIVE_HEADER_SIDE_INSET,
      top: WIDE_TOP_ROW_OFFSET,
    })
  })

  test('keeps the native header islands on a native wide tablet', async () => {
    Platform.OS = 'android'

    const { queryByTestId } = await renderHeader()

    expect(queryByTestId(TEST_ID)).toBeNull()
  })

  test('keeps the native header islands on compact mobile web', async () => {
    Platform.OS = 'web'
    mockWindowWidth = 390
    mockWindowHeight = 844

    const { queryByTestId } = await renderHeader()

    expect(queryByTestId(TEST_ID)).toBeNull()
  })
})
