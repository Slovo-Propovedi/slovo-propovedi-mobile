import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { LightTheme } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { PlayerMiddleArea } from './PlayerMiddleArea'

jest.mock('shared/ui', () => ({
  CoverImage: jest.fn(() => null),
  createGlassStyles: jest.requireActual('shared/ui/glass/glass').createGlassStyles,
}))

// The details overlay is not under test and pulls the player entity graph
// (expo-audio) through its description component.
jest.mock('./DetailsOverlay', () => ({ DetailsOverlay: () => null }))

// Edge seek zones own their gesture setup; not part of this cover contract.
jest.mock('./PlayerEdgeSeekZones', () => ({ PlayerEdgeSeekZones: () => null }))

const { CoverImage } = jest.requireMock('shared/ui') as {
  CoverImage: jest.Mock
}

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: 'https://example.com/cover.jpg',
  artworkBlurhash: 'LKO2?wKcjK',
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const baseProps = {
  audio: AUDIO,
  insets: { left: 0, right: 0, top: 0 },
  onCloseDetails: jest.fn(),
  onTogglePlay: jest.fn(),
  showDetails: false,
  startSeek: jest.fn(),
  stopSeek: jest.fn(),
  styles: createStyles(LightTheme),
  tapSeek: jest.fn(),
}

describe('<PlayerMiddleArea> square cover', () => {
  beforeEach(() => {
    CoverImage.mockClear()
  })

  test('keeps the decoded bitmap across the size morph and paints the blurhash', async () => {
    await renderWithProviders(<PlayerMiddleArea {...baseProps} blurhash={AUDIO.artworkBlurhash} />)

    expect(CoverImage.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({
        allowDownscaling: false,
        blurhash: AUDIO.artworkBlurhash,
        eager: true,
        uri: AUDIO.artwork,
      }),
    )
  })
})
