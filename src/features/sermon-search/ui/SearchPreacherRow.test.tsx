import { fireEvent, screen } from '@testing-library/react-native'
import { type ReactElement } from 'react'
import { BRAND_PLACEHOLDER_BLURHASH } from 'shared/brand'
import { APP_ICON_URI } from 'shared/lib/app-icon'
import { renderWithProviders } from 'shared/mocks'
import { SearchPreacherRow } from './SearchPreacherRow'

let mockTrackProps: null | Record<string, unknown> = null

jest.mock('entities/track-list', () => {
  const { Pressable, Text } = jest.requireActual('react-native')

  return {
    TRACK_LIST_ITEM_SIZES: jest.requireActual('entities/track-list').TRACK_LIST_ITEM_SIZES,
    TracksListItem: (props: {
      onPress: () => void
      renderMenuButton?: (button: ReactElement) => ReactElement
      title: string
    }) => {
      mockTrackProps = props

      return (
        <Pressable onPress={props.onPress} accessibilityRole='button'>
          <Text>{props.title}</Text>
          {props.renderMenuButton === undefined ? (
            <Text>Меню трека</Text>
          ) : (
            props.renderMenuButton(<Text>MENU</Text>)
          )}
        </Pressable>
      )
    },
  }
})

const ARTIST = 'Иван Иванов'
const PREACHER_ID = 'preacher-uuid'
const AVATAR = 'https://example.com/avatar.png'
const TRACK_MENU_LABEL = 'Меню трека'

const renderRow = async (props: Partial<Parameters<typeof SearchPreacherRow>[0]> = {}) => {
  const onPress = props.onPress ?? jest.fn()
  const result = await renderWithProviders(
    <SearchPreacherRow artist={ARTIST} onPress={onPress} preacherId={PREACHER_ID} {...props} />,
  )

  return { ...result, onPress }
}

describe('<SearchPreacherRow>', () => {
  beforeEach(() => {
    mockTrackProps = null
  })

  test('renders the preacher as a track row with avatar and name', async () => {
    await renderRow({ avatar: AVATAR })

    expect(screen.getByRole('button', { name: ARTIST })).toBeTruthy()
    expect(mockTrackProps).toMatchObject({
      artwork: AVATAR,
      blurhash: undefined,
      isPlaying: false,
      title: ARTIST,
    })
    // An artist has no audio, so the row must not forward sermon/audio/menu data.
    expect(mockTrackProps).not.toHaveProperty('audioUrl')
    expect(mockTrackProps).not.toHaveProperty('menuActions')
    expect(mockTrackProps).not.toHaveProperty('sermon')
    // No dead ⋯ trigger: the row has nothing to act on.
    expect(screen.queryByText(TRACK_MENU_LABEL)).toBeNull()
  })

  test('shows the brand placeholder when the preacher has no avatar', async () => {
    await renderRow({ avatar: null })

    expect(mockTrackProps).toMatchObject({
      artwork: APP_ICON_URI,
      blurhash: BRAND_PLACEHOLDER_BLURHASH,
    })
  })

  test('opens the preacher page by uuid on press with the identity handoff', async () => {
    const { onPress } = await renderRow()

    fireEvent.press(screen.getByRole('button', { name: ARTIST }))

    expect(onPress).toHaveBeenCalledWith({
      identity: { avatar: null, id: PREACHER_ID, name: ARTIST },
      preacher: PREACHER_ID,
    })
  })

  test('includes the avatar in the handed-off preacher identity', async () => {
    const { onPress } = await renderRow({ avatar: AVATAR })

    fireEvent.press(screen.getByRole('button', { name: ARTIST }))

    expect(onPress).toHaveBeenCalledWith({
      identity: { avatar: AVATAR, id: PREACHER_ID, name: ARTIST },
      preacher: PREACHER_ID,
    })
  })

  test('always targets the preacher id and never falls back to the artist', async () => {
    const { onPress } = await renderRow({ preacherId: '' })

    fireEvent.press(screen.getByRole('button', { name: ARTIST }))

    expect(onPress).toHaveBeenCalledWith({
      identity: { avatar: null, id: '', name: ARTIST },
      preacher: '',
    })
  })

  test('forwards the row gutter to the track row', async () => {
    await renderRow({ rowGutter: 24 })

    expect(mockTrackProps).toMatchObject({ rowGutter: 24 })
  })

  test('forwards the list focus gate to the track row', async () => {
    const listFocus = { highlighted: false, tabIndex: -1 as const }
    await renderRow({ listFocus })

    expect(mockTrackProps?.listFocus).toBe(listFocus)
  })
})
