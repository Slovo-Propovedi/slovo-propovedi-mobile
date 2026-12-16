import { screen } from '@testing-library/react-native'
import { type PlaylistData } from 'entities/playlist'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { PlaylistSheetMenu } from './PlaylistSheetMenu'

const capturedProps: Array<{ iconColor?: unknown; menuDpadFocus?: unknown }> = []

jest.mock('../lib/usePlaylistCacheStatus', () => ({
  usePlaylistCacheStatus: () => ({ allCached: false, cachedCount: 0, totalCount: 1 }),
}))

jest.mock('./PlaylistHeaderMenu', () => {
  const { Text } = jest.requireActual('react-native')

  return {
    PlaylistHeaderMenu: (props: { iconColor?: unknown; menuDpadFocus?: unknown }) => {
      capturedProps.push(props)

      return <Text>header-menu</Text>
    },
  }
})

const PLAYLIST: PlaylistData = {
  artwork: null,
  id: 'playlist-1',
  sermons: [],
  title: 'Плейлист',
}
const TINT = '#abcdef'

describe('<PlaylistSheetMenu>', () => {
  beforeEach(() => {
    capturedProps.length = 0
  })

  test('forwards the player-supplied icon tint to the header menu', async () => {
    await renderWithProviders(<PlaylistSheetMenu iconColor={TINT} playlist={PLAYLIST} />)

    expect(screen.getByText('header-menu')).toBeTruthy()
    expect(capturedProps[0]?.iconColor).toBe(TINT)
  })

  test('forwards the sheet menu focus target to the header menu', async () => {
    const menuDpadFocus = { nextFocusDown: 77, nextFocusUp: 66 }

    await renderWithProviders(
      <PlaylistSheetMenu iconColor={TINT} playlist={PLAYLIST} dpadFocus={menuDpadFocus} />,
    )

    expect(capturedProps[0]?.menuDpadFocus).toEqual(menuDpadFocus)
  })
})
