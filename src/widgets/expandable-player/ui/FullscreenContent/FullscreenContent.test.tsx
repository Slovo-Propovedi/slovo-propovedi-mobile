import { render } from '@testing-library/react-native'
import { type SharedValue } from 'react-native-reanimated'
import { LightTheme } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { FullscreenContent } from './FullscreenContent'
import { HeaderOverlay } from './HeaderOverlay'
import { PlayerControlsSection } from './PlayerControlsSection'
import { PlayerMiddleArea } from './PlayerMiddleArea'

jest.mock('shared/ui/layout', () => ({
  useBarBottomPadding: () => 20,
  useIsWideLayout: () => false,
  useOrientationInsets: () => ({ left: 24, right: 36, top: 4 }),
}))

jest.mock('./HeaderOverlay', () => ({ HeaderOverlay: jest.fn(() => null) }))
jest.mock('./PlayerMiddleArea', () => ({ PlayerMiddleArea: jest.fn(() => null) }))
jest.mock('./PlayerControlsSection', () => ({ PlayerControlsSection: jest.fn(() => null) }))
jest.mock('./PlayerEdgeFades', () => ({ PlayerEdgeFades: () => null }))
jest.mock('./FullscreenSheets', () => ({ FullscreenSheets: () => null }))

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
    playlistSheetRef: { current: null },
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
    visualState: { status: 'idle' },
  }),
}))

jest.mock('./useFullscreenContentHandlers', () => ({
  useFullscreenContentHandlers: () => ({
    handleClosePlaylist: jest.fn(),
    handleCloseSoundSettings: jest.fn(),
    handleCollapsePress: jest.fn(),
  }),
}))

jest.mock('./usePlayerKeyboardSeek', () => ({ usePlayerKeyboardSeek: jest.fn() }))

jest.mock('../../lib/getNextSermonInfo', () => ({
  getNextSermonInfo: () => ({ hasNext: false, title: undefined }),
}))

const INSETS = { left: 24, right: 36, top: 4 }
const PROGRESS = { value: 1 } as unknown as SharedValue<number>

const renderContent = () =>
  render(
    <FullscreenContent
      fullStyle={{}}
      progress={PROGRESS}
      onClose={jest.fn()}
      styles={createStyles(LightTheme)}
    />,
  )

describe('<FullscreenContent> lateral safe-area insets', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('threads the applied lateral insets into the header chrome', async () => {
    await renderContent()

    const headerProps = jest.mocked(HeaderOverlay).mock.calls[0]?.[0]

    expect(headerProps).toEqual(
      expect.objectContaining({
        insets: expect.objectContaining({
          left: INSETS.left,
          right: INSETS.right,
          top: INSETS.top,
        }),
      }),
    )
  })

  test('threads the applied lateral insets into the middle and bottom content', async () => {
    await renderContent()

    const middleProps = jest.mocked(PlayerMiddleArea).mock.calls[0]?.[0]
    const controlsProps = jest.mocked(PlayerControlsSection).mock.calls[0]?.[0]

    expect(middleProps).toEqual(expect.objectContaining({ insets: INSETS }))
    expect(controlsProps).toEqual(expect.objectContaining({ insets: INSETS }))
  })

  test('threads the staged collapse styles into the header and cover groups', async () => {
    await renderContent()

    const headerProps = jest.mocked(HeaderOverlay).mock.calls[0]?.[0]
    const middleProps = jest.mocked(PlayerMiddleArea).mock.calls[0]?.[0]

    expect(headerProps?.style).toEqual(expect.any(Object))
    expect(middleProps?.artworkStyle).toEqual(expect.any(Object))
  })
})
