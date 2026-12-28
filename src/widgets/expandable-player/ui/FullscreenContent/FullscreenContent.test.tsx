import { render } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { LightTheme } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { FullscreenContent } from './FullscreenContent'
import { FullscreenSheets } from './FullscreenSheets'
import { HeaderOverlay } from './HeaderOverlay'
import { PlayerControlsSection } from './PlayerControlsSection'
import { PlayerMiddleArea } from './PlayerMiddleArea'
import { PlaylistInlineView } from './PlaylistInlineView'
import { usePlayerKeyboardSeek } from './usePlayerKeyboardSeek'

jest.mock('shared/ui/layout', () => ({
  ...jest.requireActual('shared/ui/layout'),
  useBarBottomPadding: () => 20,
  useIsWideLayout: () => false,
  useOrientationInsets: () => ({ left: 24, right: 36, top: 4 }),
}))

jest.mock('./HeaderOverlay', () => ({ HeaderOverlay: jest.fn(() => null) }))
jest.mock('./PlayerMiddleArea', () => ({ PlayerMiddleArea: jest.fn(() => null) }))
jest.mock('./PlayerControlsSection', () => ({ PlayerControlsSection: jest.fn(() => null) }))
jest.mock('./PlaylistInlineView', () => ({ PlaylistInlineView: jest.fn(() => null) }))
jest.mock('./FullscreenSheets', () => ({ FullscreenSheets: jest.fn(() => null) }))
jest.mock('./MorphArtworkLayer', () => ({ MorphArtworkLayer: () => null }))

// The queue-sheet ref is gone from the fullscreen layer; the handlers contract
// only carries the inline-list state now.
let mockShowPlaylist = false
let mockIsMorphing = false
const mockHandleCollapsePress = jest.fn()

jest.mock('./useFullscreenHandlers', () => ({
  useFullscreenHandlers: () => ({
    audio: {
      artist: 'Автор',
      artwork: null,
      audioUrl: 'https://example.com/audio.mp3',
      id: 'audio-1',
      title: 'Тестовая проповедь',
    },
    duration: 1000,
    handleCollapse: jest.fn(),
    handleOpenPlaylist: jest.fn(),
    handleToggleCache: jest.fn(),
    handleTogglePlay: jest.fn(),
    isCached: false,
    playlist: { artwork: null, id: 'playlist-1', sermons: [], title: 'Плейлист' },
    position: 0,
    seekTo: jest.fn(),
    setShowDetails: jest.fn(),
    setShowMenu: jest.fn(),
    setShowPlaylist: jest.fn(),
    setShowSoundSettings: jest.fn(),
    showDetails: false,
    showMenu: false,
    showPlaylist: mockShowPlaylist,
    showSoundSettings: false,
    startSeek: jest.fn(),
    stopSeek: jest.fn(),
    tapSeek: jest.fn(),
    visualState: { status: 'idle' },
  }),
}))

jest.mock('./useFullscreenContentHandlers', () => ({
  useFullscreenContentHandlers: () => ({
    handleBackToCover: jest.fn(),
    handleCloseSoundSettings: jest.fn(),
    handleCollapsePress: mockHandleCollapsePress,
    handleOpenDetails: jest.fn(),
    handleOpenSoundSettings: jest.fn(),
  }),
}))

jest.mock('./usePlayerKeyboardSeek', () => ({ usePlayerKeyboardSeek: jest.fn() }))

const PROGRESS = { value: 1 } as unknown as SharedValue<number>
const MORPH_PROGRESS = { value: 0 } as unknown as SharedValue<number>

const renderContent = () =>
  render(
    <FullscreenContent
      isExpanded
      fullStyle={{}}
      progress={PROGRESS}
      onClose={jest.fn()}
      isMorphing={mockIsMorphing}
      morphProgress={MORPH_PROGRESS}
      styles={createStyles(LightTheme)}
    />,
  )

describe('<FullscreenContent> lateral safe-area insets', () => {
  beforeEach(() => {
    mockShowPlaylist = false
    jest.clearAllMocks()
  })

  test('threads the applied lateral insets into the header chrome', async () => {
    await renderContent()

    const headerProps = jest.mocked(HeaderOverlay).mock.calls[0]?.[0]

    expect(headerProps).toEqual(
      expect.objectContaining({
        insets: expect.objectContaining({ left: 24, right: 36, top: 4 }),
      }),
    )
  })

  test('threads the applied lateral insets into the middle and bottom content', async () => {
    await renderContent()

    const middleProps = jest.mocked(PlayerMiddleArea).mock.calls[0]?.[0]
    const controlsProps = jest.mocked(PlayerControlsSection).mock.calls[0]?.[0]

    expect(middleProps).toEqual(
      expect.objectContaining({ insets: { left: 24, right: 36, top: 4 } }),
    )
    expect(controlsProps).toEqual(
      expect.objectContaining({ insets: { left: 24, right: 36, top: 4 } }),
    )
  })

  test('threads the staged collapse styles into the header and cover groups', async () => {
    await renderContent()

    const headerProps = jest.mocked(HeaderOverlay).mock.calls[0]?.[0]
    const middleProps = jest.mocked(PlayerMiddleArea).mock.calls[0]?.[0]

    expect(headerProps?.style).toEqual(expect.any(Object))
    expect(middleProps?.artworkStyle).toEqual(expect.any(Object))
  })

  test('threads the expand progress into every compensation layer', async () => {
    await renderContent()

    const headerProps = jest.mocked(HeaderOverlay).mock.calls[0]?.[0]
    const middleProps = jest.mocked(PlayerMiddleArea).mock.calls[0]?.[0]
    const controlsProps = jest.mocked(PlayerControlsSection).mock.calls[0]?.[0]

    expect(headerProps).toEqual(expect.objectContaining({ progress: PROGRESS }))
    expect(middleProps).toEqual(expect.objectContaining({ progress: PROGRESS }))
    expect(controlsProps).toEqual(expect.objectContaining({ progress: PROGRESS }))
  })
})

describe('<FullscreenContent> TV focus scope', () => {
  let isTvSpy: jest.SpyInstance

  beforeEach(() => {
    mockShowPlaylist = false
    jest.clearAllMocks()
    isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
  })

  afterEach(() => {
    isTvSpy.mockRestore()
  })

  test('wraps the player in a D-pad focus trap on TV', async () => {
    const { container } = await renderContent()

    const guides =
      container.queryAll(
        node =>
          node.props.trapFocusUp === true &&
          node.props.trapFocusDown === true &&
          node.props.trapFocusLeft === true &&
          node.props.trapFocusRight === true,
      ) ?? []

    expect(guides).toHaveLength(1)
  })

  test('renders the plain fragment off TV', async () => {
    isTvSpy.mockReturnValue(false)
    const { container } = await renderContent()

    const guides =
      container.queryAll(node => node.props.trapFocusUp === true && node.props.trapFocusDown) ?? []

    expect(guides).toHaveLength(0)
  })
})

describe('<FullscreenContent> list mode', () => {
  beforeEach(() => {
    mockIsMorphing = false
    jest.clearAllMocks()
  })

  test('renders both the cover and the inline queue while the morph is in flight', async () => {
    mockShowPlaylist = true
    mockIsMorphing = true

    await renderContent()

    expect(jest.mocked(PlayerMiddleArea)).toHaveBeenCalledTimes(1)
    expect(jest.mocked(PlaylistInlineView)).toHaveBeenCalledTimes(1)
    expect(jest.mocked(PlayerControlsSection).mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({ showTrackInfo: true }),
    )
  })

  test('renders the inline playlist view instead of the artwork when the queue is open', async () => {
    mockShowPlaylist = true

    await renderContent()

    expect(jest.mocked(PlaylistInlineView)).toHaveBeenCalledTimes(1)
    expect(jest.mocked(PlayerMiddleArea)).not.toHaveBeenCalled()
  })

  test('threads the web focus handoff refs to the queue and the playlist toggle', async () => {
    mockShowPlaylist = true

    await renderContent()

    const listProps = jest.mocked(PlaylistInlineView).mock.calls[0]?.[0]
    const controlsProps = jest.mocked(PlayerControlsSection).mock.calls[0]?.[0]

    expect(listProps?.sheetContainerRef).toEqual(expect.objectContaining({ current: null }))
    expect(controlsProps?.playlistToggleRef).toEqual(expect.objectContaining({ current: null }))
  })

  test('flags the controls as list mode', async () => {
    mockShowPlaylist = true

    await renderContent()

    expect(jest.mocked(PlayerControlsSection).mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({ listMode: true }),
    )
  })

  test('does not render the playlist bottom sheet in the fullscreen layer', async () => {
    mockShowPlaylist = true

    await renderContent()

    const sheetsProps = jest.mocked(FullscreenSheets).mock.calls[0]?.[0]

    expect(sheetsProps).toBeDefined()
    expect(sheetsProps).not.toHaveProperty('showPlaylist')
    expect(sheetsProps).not.toHaveProperty('playlist')
  })

  test('pre-mount tree renders header, middle and controls without the queue pager', async () => {
    mockShowPlaylist = false

    await render(
      <FullscreenContent
        fullStyle={{}}
        isExpanded={false}
        isMorphing={false}
        progress={PROGRESS}
        onClose={jest.fn()}
        isExpandedSettled={false}
        morphProgress={MORPH_PROGRESS}
        styles={createStyles(LightTheme)}
      />,
    )

    expect(jest.mocked(HeaderOverlay)).toHaveBeenCalledTimes(1)
    expect(jest.mocked(PlayerMiddleArea)).toHaveBeenCalledTimes(1)
    expect(jest.mocked(PlayerControlsSection)).toHaveBeenCalledTimes(1)
    expect(jest.mocked(FullscreenSheets)).toHaveBeenCalledTimes(1)
    expect(jest.mocked(PlaylistInlineView)).not.toHaveBeenCalled()
  })

  test('keeps the artwork outside list mode', async () => {
    mockShowPlaylist = false

    await renderContent()

    expect(jest.mocked(PlayerMiddleArea)).toHaveBeenCalledTimes(1)
    expect(jest.mocked(PlaylistInlineView)).not.toHaveBeenCalled()
    expect(jest.mocked(PlayerControlsSection).mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({ listMode: false }),
    )
  })

  test('does not thread the removed next-sermon props into the header', async () => {
    await renderContent()

    const headerProps = jest.mocked(HeaderOverlay).mock.calls[0]?.[0]

    expect(headerProps).not.toHaveProperty('hasNextSermon')
    expect(headerProps).not.toHaveProperty('nextSermonTitle')
    expect(headerProps).not.toHaveProperty('currentAudioId')
  })
})

describe('<FullscreenContent> collapse action', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('wires the same collapse handler to the chevron and to Escape', async () => {
    await renderContent()

    const headerProps = jest.mocked(HeaderOverlay).mock.calls[0]?.[0]
    const keyboardProps = jest.mocked(usePlayerKeyboardSeek).mock.calls[0]?.[0]

    expect(headerProps).toEqual(expect.objectContaining({ onCollapse: mockHandleCollapsePress }))
    expect(keyboardProps).toEqual(
      expect.objectContaining({ collapsePlayer: mockHandleCollapsePress }),
    )
  })
})
