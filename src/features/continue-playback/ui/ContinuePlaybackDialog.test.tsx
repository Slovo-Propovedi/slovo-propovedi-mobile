import { fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { renderWithProviders } from 'shared/mocks'
import { MODAL_MIN_WIDTH } from 'shared/ui/modal.styles'
import { ContinuePlaybackDialog } from './ContinuePlaybackDialog'

const TITLE = 'Где продолжить прослушивание?'
const CLOSE_LABEL = 'Закрыть'
const PLAYLIST: PlaylistData = { artwork: null, id: 'playlist-1', sermons: [], title: 'Плейлист' }

describe('<ContinuePlaybackDialog>', () => {
  test('renders the title and the candidate playlist', async () => {
    await renderWithProviders(
      <ContinuePlaybackDialog
        visible
        onPick={jest.fn()}
        onSkip={jest.fn()}
        candidates={[PLAYLIST]}
      />,
    )

    expect(screen.getByText(TITLE)).toBeTruthy()
    expect(screen.getByText(PLAYLIST.title)).toBeTruthy()
  })

  test('renders a close X that closes the same way as Escape/backdrop', async () => {
    const onSkip = jest.fn()
    await renderWithProviders(
      <ContinuePlaybackDialog visible onSkip={onSkip} onPick={jest.fn()} candidates={[PLAYLIST]} />,
    )

    await fireEvent.press(screen.getByLabelText(CLOSE_LABEL))

    expect(onSkip).toHaveBeenCalledTimes(1)
  })

  test('keeps a readable minimum width instead of stretching to the modal shell', async () => {
    await renderWithProviders(
      <ContinuePlaybackDialog
        visible
        onPick={jest.fn()}
        onSkip={jest.fn()}
        candidates={[PLAYLIST]}
      />,
    )

    const container = StyleSheet.flatten(screen.getByText(TITLE).parent?.parent?.props.style)

    expect(container.minWidth).toBe(MODAL_MIN_WIDTH)
    expect(container.width).toBeUndefined()
  })
})
