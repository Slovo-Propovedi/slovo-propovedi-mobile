import { type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { LightTheme } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { FullscreenMainArea } from './FullscreenMainArea'
import { PlayerMiddleArea } from './PlayerMiddleArea'
import { PlaylistInlineView } from './PlaylistInlineView'
import { type FullscreenHandlers } from './useFullscreenHandlers'

jest.mock('../../model/useMorphSlots', () => ({
  useMorphSlots: () => ({
    containerProps: { onLayout: jest.fn(), ref: { current: null } },
    coverRect: { value: { left: 0, size: 0, top: 0 } },
    coverSlotProps: { onLayout: jest.fn() },
    listRect: { value: { left: 0, size: 0, top: 0 } },
    listSlotProps: { onLayout: jest.fn() },
  }),
}))

jest.mock('./PlayerMiddleArea', () => ({ PlayerMiddleArea: jest.fn(() => null) }))
jest.mock('./PlaylistInlineView', () => ({ PlaylistInlineView: jest.fn(() => null) }))
jest.mock('./MorphArtworkLayer', () => ({ MorphArtworkLayer: () => null }))

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const PLAYLIST: PlaylistData = {
  artwork: null,
  id: 'playlist-1',
  sermons: [AUDIO],
  title: 'Плейлист',
}

const SHARED = (value: number) => ({ value }) as unknown as SharedValue<number>

const HANDLERS: FullscreenHandlers = {
  audio: AUDIO,
  duration: 1000,
  handleCollapse: jest.fn(),
  handleOpenPlaylist: jest.fn(),
  handleToggleCache: jest.fn(),
  handleTogglePlay: jest.fn(),
  isCached: false,
  isQueued: false,
  playlist: PLAYLIST,
  position: 0,
  seekTo: jest.fn(),
  setShowDetails: jest.fn(),
  setShowMenu: jest.fn(),
  setShowPlaylist: jest.fn(),
  setShowSoundSettings: jest.fn(),
  showDetails: false,
  showMenu: false,
  showPlaylist: false,
  showSoundSettings: false,
  startSeek: jest.fn(),
  stopSeek: jest.fn(),
  tapSeek: jest.fn(),
  visualState: 'cloud',
}

const renderArea = (showCover: boolean) =>
  renderWithProviders(
    <FullscreenMainArea
      audio={AUDIO}
      blurhash={null}
      isMorphing={false}
      handlers={HANDLERS}
      playlist={PLAYLIST}
      scrollY={SHARED(0)}
      travelY={SHARED(0)}
      showCover={showCover}
      morphProgress={SHARED(1)}
      styles={createStyles(LightTheme)}
      insets={{ left: 0, right: 0, top: 0 }}
    />,
  )

describe('<FullscreenMainArea> cover derivation', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('honours the threaded showCover instead of recomputing it', async () => {
    await renderArea(false)

    expect(PlayerMiddleArea).not.toHaveBeenCalled()
    expect(PlaylistInlineView).not.toHaveBeenCalled()
  })

  test('renders the cover when showCover is set', async () => {
    await renderArea(true)

    expect(PlayerMiddleArea).toHaveBeenCalledTimes(1)
  })
})
