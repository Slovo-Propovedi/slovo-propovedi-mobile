import { type SharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { LightTheme } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { FullscreenMainArea } from './FullscreenMainArea'
import { MorphArtworkLayer } from './MorphArtworkLayer'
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
jest.mock('./MorphArtworkLayer', () => ({ MorphArtworkLayer: jest.fn(() => null) }))
jest.mock('./PlaylistInlineView', () => {
  const { useEffect } = jest.requireActual('react')

  return {
    PlaylistInlineView: jest.fn(
      ({ onCompactRowHeightChange }: { onCompactRowHeightChange?: (height: number) => void }) => {
        useEffect(() => {
          onCompactRowHeightChange?.(80)
        }, [onCompactRowHeightChange])

        return null
      },
    ),
  }
})

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const PLAYLIST: PlaylistData = {
  artwork: null,
  cover: { bottomColor: null, primaryColor: '#445566' },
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

interface AreaOptions {
  handlers?: FullscreenHandlers
  isMorphing?: boolean
  scrollY?: SharedValue<number>
  showCover?: boolean
}

const renderArea = ({
  handlers = HANDLERS,
  isMorphing = false,
  scrollY = SHARED(0),
  showCover = true,
}: AreaOptions = {}) =>
  renderWithProviders(
    <FullscreenMainArea
      audio={AUDIO}
      blurhash={null}
      scrollY={scrollY}
      handlers={handlers}
      playlist={PLAYLIST}
      travelY={SHARED(0)}
      showCover={showCover}
      isMorphing={isMorphing}
      morphProgress={SHARED(1)}
      styles={createStyles(LightTheme)}
      insets={{ left: 0, right: 0, top: 0 }}
    />,
  )

const lastLayerProps = () => jest.mocked(MorphArtworkLayer).mock.calls.at(-1)?.[0]

describe('<FullscreenMainArea> cover derivation', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('honours the threaded showCover instead of recomputing it', async () => {
    await renderArea({ showCover: false })

    expect(PlayerMiddleArea).not.toHaveBeenCalled()
    expect(PlaylistInlineView).not.toHaveBeenCalled()
  })

  test('renders the cover when showCover is set', async () => {
    await renderArea()

    expect(PlayerMiddleArea).toHaveBeenCalledTimes(1)
  })
})

describe('<FullscreenMainArea> persistent artwork layer', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('keeps the layer mounted at the cover rest', async () => {
    await renderArea()

    expect(MorphArtworkLayer).toHaveBeenCalled()
  })

  test('keeps the layer mounted at the list rest', async () => {
    await renderArea({ handlers: { ...HANDLERS, showPlaylist: true }, showCover: false })

    expect(MorphArtworkLayer).toHaveBeenCalled()
  })

  test('keeps the layer mounted during the morph flight', async () => {
    await renderArea({
      handlers: { ...HANDLERS, showPlaylist: true },
      isMorphing: true,
      showCover: true,
    })

    expect(MorphArtworkLayer).toHaveBeenCalled()
  })

  test('stays hidden under the details overlay', async () => {
    await renderArea({ handlers: { ...HANDLERS, showDetails: true } })

    expect(MorphArtworkLayer).not.toHaveBeenCalled()
  })

  test('passes the cover palette as the layer background', async () => {
    await renderArea()

    expect(lastLayerProps()).toEqual(
      expect.objectContaining({ backgroundColor: PLAYLIST.cover?.primaryColor }),
    )
  })

  test('feeds the compact-row scroll offset into the layer in list mode', async () => {
    await renderArea({
      handlers: { ...HANDLERS, showPlaylist: true },
      scrollY: SHARED(40),
      showCover: false,
    })

    expect(lastLayerProps()?.compactStyle).toEqual({ transform: [{ translateY: -40 }] })
    // The layer is clipped at the same panel edge the queue content uses.
    expect(lastLayerProps()?.clipTop).toBeGreaterThan(0)
  })

  test('leaves the compact offset out of cover mode', async () => {
    await renderArea()

    expect(lastLayerProps()?.compactStyle).toBeUndefined()
    expect(lastLayerProps()?.clipTop).toBeUndefined()
  })
})
