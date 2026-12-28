import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithProviders } from 'shared/mocks'
import { PlaylistPreachersSlider } from './PlaylistPreachersSlider'

const PREACHER_NAME = 'Вовк Андрей Александрович'

const PREACHERS = [
  { id: 'preacher-1', name: PREACHER_NAME },
  { id: 'preacher-2', name: 'Иванов Иван Иванович' },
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

    expect(onPressPreacher).toHaveBeenCalledWith({ preacher: 'preacher-1' })
  })

  test('invokes onPressPreacher with the artist name for a preacher without an id', async () => {
    const onPressPreacher = jest.fn()
    await renderWithProviders(
      <PlaylistPreachersSlider
        textColor='#ffffff'
        onPressPreacher={onPressPreacher}
        preachers={[{ name: PREACHER_NAME }]}
      />,
    )

    fireEvent.press(screen.getByText('Вовк А.А'))

    expect(onPressPreacher).toHaveBeenCalledWith({ artist: PREACHER_NAME })
  })
})
