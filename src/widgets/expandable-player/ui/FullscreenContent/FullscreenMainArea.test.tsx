import { fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet, type ViewStyle } from 'react-native'
import { type AnimatedStyle, type SharedValue } from 'react-native-reanimated'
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

let mockWindowHeight = 800
let mockWindowWidth = 400

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ fontScale: 1, height: mockWindowHeight, width: mockWindowWidth }),
}))

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  useBarBottomPadding: () => 20,
}))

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
jest.mock('./PlaylistInlineView', () => ({ PlaylistInlineView: jest.fn(() => null) }))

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
  coverStyle?: AnimatedStyle<ViewStyle>
  handlers?: FullscreenHandlers
  isMorphing?: boolean
  scrollY?: SharedValue<number>
  showCover?: boolean
}

const renderArea = ({
  coverStyle,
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
      progress={SHARED(1)}
      showCover={showCover}
      coverStyle={coverStyle}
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

describe('<FullscreenMainArea> first-frame morph geometry', () => {
  const findMainArea = () =>
    screen.root?.queryAll(
      node =>
        typeof node.props.onLayout === 'function' &&
        StyleSheet.flatten(node.props.style)?.flex === 1,
    )[0]

  beforeEach(() => {
    jest.clearAllMocks()
    mockWindowHeight = 800
    mockWindowWidth = 400
  })

  test('seeds the fallback cover from the fullscreen window before any layout', async () => {
    await renderArea({ handlers: { ...HANDLERS, showPlaylist: true }, isMorphing: true })

    expect(lastLayerProps()?.fallback.cover).toEqual({ left: 76, size: 248, top: 133 })
  })

  test('ignores a transient zero-height layout of the expanding sheet', async () => {
    await renderArea({ handlers: { ...HANDLERS, showPlaylist: true }, isMorphing: true })
    const mainArea = findMainArea()
    if (!mainArea) throw new Error('main area was not rendered')

    fireEvent(mainArea, 'layout', {
      nativeEvent: { layout: { height: 0, width: 350, x: 0, y: 0 } },
    })

    // The incoming sheet lays out in the mini pill's box: its middle area is
    // transiently zero-high and must not turn the cover fallback into a square
    // centered around the screen top.
    expect(lastLayerProps()?.fallback.cover).toEqual({ left: 76, size: 248, top: 133 })
  })
})

describe('<FullscreenMainArea> persistent artwork layer', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('leaves the cover rest to the persistent cover layer (no second instance)', async () => {
    await renderArea()

    expect(MorphArtworkLayer).not.toHaveBeenCalled()
  })

  test('leaves the list rest artwork to the inline queue content', async () => {
    await renderArea({ handlers: { ...HANDLERS, showPlaylist: true }, showCover: false })

    expect(MorphArtworkLayer).not.toHaveBeenCalled()
  })

  test('mounts the layer for the queue morph flight', async () => {
    await renderArea({
      handlers: { ...HANDLERS, showPlaylist: true },
      isMorphing: true,
      showCover: true,
    })

    expect(MorphArtworkLayer).toHaveBeenCalled()
  })

  test('stays hidden under the details overlay', async () => {
    await renderArea({ handlers: { ...HANDLERS, showDetails: true }, isMorphing: true })

    expect(MorphArtworkLayer).not.toHaveBeenCalled()
  })

  test('passes the cover palette as the layer background', async () => {
    await renderArea({ handlers: { ...HANDLERS, showPlaylist: true }, isMorphing: true })

    expect(lastLayerProps()).toEqual(
      expect.objectContaining({ backgroundColor: PLAYLIST.cover?.primaryColor }),
    )
  })

  test('clips the flight at the panel edge and follows the frozen scroll fade', async () => {
    const scrollY = SHARED(40)

    await renderArea({
      handlers: { ...HANDLERS, showPlaylist: true },
      isMorphing: true,
      scrollY,
      showCover: true,
    })

    expect(lastLayerProps()?.clipTop).toBeGreaterThan(0)
    expect(lastLayerProps()?.clipped).toBe(true)
    expect(lastLayerProps()?.scrollY).toBe(scrollY)
  })

  test('keeps the clip edge anchored while the queue morph closes', async () => {
    await renderArea({
      handlers: { ...HANDLERS, showPlaylist: false },
      isMorphing: true,
      showCover: true,
    })

    expect(lastLayerProps()?.clipTop).toBeGreaterThan(0)
    expect(lastLayerProps()?.clipped).toBe(true)
  })

  test('passes the start anchor as resting progress for the opening flight', async () => {
    await renderArea({
      handlers: { ...HANDLERS, showPlaylist: true },
      isMorphing: true,
      showCover: true,
    })

    expect(lastLayerProps()).toEqual(expect.objectContaining({ restingProgress: 0 }))
  })

  test('does not gate the morph flight on the collapse cover ramp', async () => {
    const coverStyle = { opacity: 0 } as unknown as AnimatedStyle<ViewStyle>

    await renderArea({
      coverStyle,
      handlers: { ...HANDLERS, showPlaylist: true },
      isMorphing: true,
      showCover: true,
    })

    expect(lastLayerProps()?.coverStyle).toBeUndefined()
  })

  test('passes the list anchor as resting progress for the closing flight', async () => {
    await renderArea({
      handlers: { ...HANDLERS, showPlaylist: false },
      isMorphing: true,
      showCover: true,
    })

    expect(lastLayerProps()).toEqual(expect.objectContaining({ restingProgress: 1 }))
  })
})

describe('<FullscreenMainArea> playlist pose gating', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('marks a collapsing queue aria-hidden so it leaves the cycle and its chip does not render', async () => {
    const { container } = await renderArea({
      handlers: { ...HANDLERS, showPlaylist: false },
      isMorphing: true,
      showCover: true,
    })

    expect(PlaylistInlineView).toHaveBeenCalled()
    expect(container.queryAll(node => node.props['aria-hidden'] === true).length).toBeGreaterThan(0)
  })

  test('keeps the shown queue surface out of the hidden pose', async () => {
    const { container } = await renderArea({
      handlers: { ...HANDLERS, showPlaylist: true },
      showCover: false,
    })

    expect(PlaylistInlineView).toHaveBeenCalled()
    expect(container.queryAll(node => node.props['aria-hidden'] === true)).toHaveLength(0)
  })
})
