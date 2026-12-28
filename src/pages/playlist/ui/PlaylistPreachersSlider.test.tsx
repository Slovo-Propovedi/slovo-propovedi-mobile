import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { PlaylistPreachersSlider } from './PlaylistPreachersSlider'

const PREACHER_NAME = 'Вовк Андрей Александрович'
const AVATAR_URI = 'https://example.com/avatar.png'
const PREACHER_ID = 'preacher-1'

const PREACHERS = [
  { avatar: null, id: PREACHER_ID, name: PREACHER_NAME },
  { avatar: null, id: 'preacher-2', name: 'Иванов Иван Иванович' },
]

describe('<PlaylistPreachersSlider>', () => {
  test('invokes onPressPreacher with the pressed preacher id', async () => {
    const onPressPreacher = jest.fn()
    await renderWithProviders(
      <PlaylistPreachersSlider
        textColor='#ffffff'
        preachers={PREACHERS}
        onPressPreacher={onPressPreacher}
      />,
    )

    fireEvent.press(screen.getByText('Вовк А.А'))

    expect(onPressPreacher).toHaveBeenCalledWith({
      identity: { avatar: null, id: PREACHER_ID, name: PREACHER_NAME },
      preacher: PREACHER_ID,
    })
  })

  test('invokes onPressPreacher with the artist name for a preacher without an id', async () => {
    const onPressPreacher = jest.fn()
    await renderWithProviders(
      <PlaylistPreachersSlider
        textColor='#ffffff'
        onPressPreacher={onPressPreacher}
        preachers={[{ avatar: null, name: PREACHER_NAME }]}
      />,
    )

    fireEvent.press(screen.getByText('Вовк А.А'))

    expect(onPressPreacher).toHaveBeenCalledWith({ artist: PREACHER_NAME })
  })

  test('renders the preacher avatar image instead of the initials tile', async () => {
    const { container } = await renderWithProviders(
      <PlaylistPreachersSlider
        textColor='#ffffff'
        preachers={[{ avatar: AVATAR_URI, id: PREACHER_ID, name: PREACHER_NAME }]}
      />,
    )

    expect(container.queryAll(node => node.props?.source?.uri === AVATAR_URI)).toHaveLength(1)
    expect(screen.queryByText('АА')).toBeNull()
  })

  test('falls back to initials when the preacher has no avatar', async () => {
    await renderWithProviders(
      <PlaylistPreachersSlider
        textColor='#ffffff'
        preachers={[{ avatar: null, id: PREACHER_ID, name: PREACHER_NAME }]}
      />,
    )

    expect(screen.getByText('АА')).toBeTruthy()
  })
})
