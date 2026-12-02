import { createCtx } from '@reatom/framework'
import { fireEvent, waitFor } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { SEARCH_PILL_HEIGHT } from '../lib/searchPillStretch'
import { playlistSearchQueryAtom } from '../model'
import { PlaylistSearchPill } from './PlaylistSearchPill'

const PLACEHOLDER = 'Поиск'
const SEARCH_LABEL = 'Поиск в плейлисте'
const CLEAR_LABEL = 'Очистить'
const MIC_LABEL = 'Голосовой ввод'
const SEARCH_ICON = 'search'

const mockIconNames = jest.fn()

// The feature barrel re-exports playback hooks; the native audio module cannot
// load outside a device.
jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn(),
}))

jest.mock('@expo/vector-icons', () => {
  const { Text } = jest.requireActual('react-native')

  return {
    Ionicons: ({ name }: { name: string }) => {
      mockIconNames(name)
      return <Text>{name}</Text>
    },
  }
})

describe('<PlaylistSearchPill>', () => {
  beforeEach(() => {
    mockIconNames.mockClear()
  })

  test('renders the glass field with the magnifier and the «Поиск» placeholder', async () => {
    const { container, getByLabelText, getByPlaceholderText } = await renderWithProviders(
      <PlaylistSearchPill isVisible />,
    )

    expect(getByPlaceholderText(PLACEHOLDER)).toBeTruthy()
    expect(getByLabelText(SEARCH_LABEL)).toBeTruthy()
    expect(getByLabelText(MIC_LABEL)).toBeTruthy()
    expect(mockIconNames).toHaveBeenCalledWith(SEARCH_ICON)

    const fields = container.queryAll(
      node => StyleSheet.flatten(node.props.style)?.height === SEARCH_PILL_HEIGHT,
    )
    expect(fields).toHaveLength(1)
  })

  test('typing writes the page-local query and the clear chip empties it', async () => {
    const ctx = createCtx()
    const { getByLabelText, getByPlaceholderText, queryByLabelText } = await renderWithProviders(
      <PlaylistSearchPill isVisible />,
      { ctx },
    )

    fireEvent.changeText(getByPlaceholderText(PLACEHOLDER), 'пётр')

    expect(ctx.get(playlistSearchQueryAtom)).toBe('пётр')
    await waitFor(() => expect(getByLabelText(CLEAR_LABEL)).toBeTruthy())
    expect(queryByLabelText(MIC_LABEL)).toBeNull()

    fireEvent.press(getByLabelText(CLEAR_LABEL))

    expect(ctx.get(playlistSearchQueryAtom)).toBe('')
    await waitFor(() => expect(getByLabelText(MIC_LABEL)).toBeTruthy())
  })
})
