import { screen } from '@testing-library/react-native'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { LightTheme } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { DetailsOverlay } from './DetailsOverlay'

jest.mock('expo-router', () => ({
  useNavigation: () => ({ addListener: jest.fn() }),
}))

jest.mock('./DescriptionWithTimecodes', () => ({ DescriptionWithTimecodes: () => null }))

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  description: 'Описание проповеди',
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const renderOverlay = () =>
  renderWithProviders(
    <DetailsOverlay
      audio={AUDIO}
      onClose={jest.fn()}
      styles={createStyles(LightTheme)}
      insets={{ left: 0, right: 0, top: 0 }}
    />,
  )

describe('<DetailsOverlay> invisible backdrop', () => {
  test('keeps the backdrop press surface out of D-pad and keyboard focus', async () => {
    await renderOverlay()

    const backdropSurface = screen.root?.queryAll(
      node => node.props.tabIndex === -1 && node.props.focusable !== undefined,
    )[0]

    expect(backdropSurface?.props.focusable).toBe(false)
  })
})
