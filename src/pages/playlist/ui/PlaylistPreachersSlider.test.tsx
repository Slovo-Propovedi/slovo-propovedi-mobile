import { fireEvent, screen } from '@testing-library/react-native'
import { type SermonData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks'
import { PlaylistPreachersSlider } from './PlaylistPreachersSlider'

const buildSermon = (artist: string, id: string): SermonData => ({
  artist,
  artwork: null,
  id,
  title: `Проповедь ${id}`,
})

const SERMONS = [
  buildSermon('Вовк Андрей Александрович', 'sermon-1'),
  buildSermon('Иванов Иван Иванович', 'sermon-2'),
]

describe('<PlaylistPreachersSlider>', () => {
  test('invokes onPressPreacher with the pressed preacher artist', async () => {
    const onPressPreacher = jest.fn()
    await renderWithProviders(
      <PlaylistPreachersSlider
        sermons={SERMONS}
        textColor='#ffffff'
        onPressPreacher={onPressPreacher}
      />,
    )

    fireEvent.press(screen.getByText('Вовк А.А'))

    expect(onPressPreacher).toHaveBeenCalledWith('Вовк Андрей Александрович')
  })
})
