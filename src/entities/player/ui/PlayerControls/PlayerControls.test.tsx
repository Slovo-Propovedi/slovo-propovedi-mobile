import { fireEvent, waitFor } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { COLORS } from 'shared/ui/theme'
import { playerService } from '../../lib/PlayerService'
import { currentAudioAtom } from '../../model'
import { PlayerControls } from './PlayerControls'
import { PlayerControlsSize } from './PlayerControls.types'

const PREVIEW_URL = 'https://test.com/preview1.mp3'
const TEST_ARTIST = 'Test Artist'
const PLAY_LABEL = 'Воспроизвести'
const PAUSE_LABEL = 'Пауза'
const NEXT_LABEL = 'Следующая проповедь'
const PREV_LABEL = 'Предыдущая проповедь'
const PREV_GLYPH = 'controller-fast-backward'
const NEXT_GLYPH = 'controller-fast-forward'
const PLAY_GLYPH = 'controller-play'

jest.mock('../../lib/PlayerService', () => ({
  playerService: {
    pause: jest.fn(),
    play: jest.fn(),
    replaceAudio: jest.fn(),
    resumeAfterPause: jest.fn(),
    seekTo: jest.fn(),
    setLockScreenMetadata: jest.fn(),
  },
}))

const mockEntypoSpy = jest.fn()

jest.mock('@expo/vector-icons', () => {
  const Actual = jest.requireActual('@expo/vector-icons')
  return {
    ...Actual,
    Entypo: (props: Record<string, unknown>) => {
      mockEntypoSpy(props)
      return <Actual.Entypo {...props} />
    },
  }
})

const mockUsePlayerState = jest.fn(() => ({
  currentAudio: null,
  duration: 0,
  isBuffering: false,
  isPlaying: false,
  position: 0,
  volume: 1,
}))

jest.mock('../../lib/usePlayerState', () => ({
  usePlayerState: () => mockUsePlayerState(),
}))

const currentPlaylist = {
  artwork: PREVIEW_URL,
  id: '1',
  sermons: [
    {
      artist: TEST_ARTIST,
      artwork: PREVIEW_URL,
      audioUrl: 'https://test.com/audio1.mp3',
      description: 'Description 1',
      id: '1',
      title: 'Title 1',
    },
    {
      artist: TEST_ARTIST,
      artwork: PREVIEW_URL,
      audioUrl: 'https://test.com/audio2.mp3',
      description: 'Description 2',
      id: '2',
      title: 'Title 2',
    },
    {
      artist: TEST_ARTIST,
      artwork: PREVIEW_URL,
      audioUrl: 'https://test.com/audio3.mp3',
      description: 'Description 3',
      id: '3',
      title: 'Title 3',
    },
  ],
  title: 'Playlist 1',
}

const getMockPlayerControlsProps = () => ({
  currentAudio: currentPlaylist.sermons[0],
  currentPlaylist,
  setCurrentAudio: jest.fn(),
})

let mockPlayerControlsProps = getMockPlayerControlsProps()

describe('<PlayerControls> D-pad focus slots', () => {
  test('forwards per-button native focus targets to the default trio', async () => {
    const focusSlots = {
      next: { focusable: false, nextFocusRight: 3 },
      play: { focusable: true, hasTVPreferredFocus: true },
      prev: { focusable: false },
    }
    const { getByRole } = await renderWithProviders(
      <PlayerControls {...mockPlayerControlsProps} focusSlots={focusSlots} />,
    )

    expect(getByRole('button', { name: PREV_LABEL }).props.focusable).toBe(false)
    expect(getByRole('button', { name: PLAY_LABEL }).props.focusable).toBe(true)
    expect(getByRole('button', { name: PLAY_LABEL }).props.hasTVPreferredFocus).toBe(true)
    expect(getByRole('button', { name: NEXT_LABEL }).props.focusable).toBe(false)
    expect(getByRole('button', { name: NEXT_LABEL }).props.nextFocusRight).toBe(3)
  })
})

describe('<PlayerControls>', () => {
  beforeEach(() => {
    mockPlayerControlsProps = getMockPlayerControlsProps()
    mockEntypoSpy.mockClear()
    mockUsePlayerState.mockReturnValue({
      currentAudio: null,
      duration: 0,
      isBuffering: false,
      isPlaying: false,
      position: 0,
      volume: 1,
    })
    jest.clearAllMocks()
  })

  test('PlayerControls renders correctly', async () => {
    const { getByTestId } = await renderWithProviders(
      <PlayerControls {...mockPlayerControlsProps} />,
    )
    const controlsContainer = getByTestId('controls-container')
    expect(controlsContainer).toBeTruthy()
  })

  test('shows play button when not buffering and not downloading', async () => {
    const { getByRole } = await renderWithProviders(<PlayerControls {...mockPlayerControlsProps} />)
    expect(getByRole('button', { name: PLAY_LABEL })).toBeTruthy()
    const iconNames = mockEntypoSpy.mock.calls.map(
      (call: [Record<string, unknown>]) => call[0].name,
    )
    expect(iconNames).toContain(PLAY_GLYPH)
  })

  test('keeps play/pause button visible while playing', async () => {
    mockUsePlayerState.mockReturnValue({
      currentAudio: null,
      duration: 0,
      isBuffering: false,
      isPlaying: true,
      position: 0,
      volume: 1,
    })
    mockEntypoSpy.mockClear()
    const { getByRole } = await renderWithProviders(<PlayerControls {...mockPlayerControlsProps} />)
    expect(getByRole('button', { name: PAUSE_LABEL })).toBeTruthy()
    const iconNames = mockEntypoSpy.mock.calls.map(
      (call: [Record<string, unknown>]) => call[0].name,
    )
    expect(iconNames).toContain('controller-paus')
    expect(iconNames).not.toContain('controller-play')
  })

  test('shows a tappable spinner instead of the transport button when buffering', async () => {
    mockUsePlayerState.mockReturnValue({
      currentAudio: null,
      duration: 0,
      isBuffering: true,
      isPlaying: false,
      position: 0,
      volume: 1,
    })
    const { getByRole, queryByRole } = await renderWithProviders(
      <PlayerControls {...mockPlayerControlsProps} />,
    )
    expect(getByRole('button', { name: PLAY_LABEL })).toBeTruthy()
    expect(queryByRole('button', { name: PAUSE_LABEL })).toBeNull()
    const iconNames = mockEntypoSpy.mock.calls.map(
      (call: [Record<string, unknown>]) => call[0].name,
    )
    expect(iconNames).not.toContain(PLAY_GLYPH)
  })

  test('pressing the buffering indicator resumes playback', async () => {
    mockUsePlayerState.mockReturnValue({
      currentAudio: null,
      duration: 0,
      isBuffering: true,
      isPlaying: false,
      position: 0,
      volume: 1,
    })
    const ctx = getSharedTestCtx()
    currentAudioAtom(ctx, currentPlaylist.sermons[0])
    const { getByRole } = await renderWithProviders(
      <PlayerControls {...mockPlayerControlsProps} />,
      { ctx },
    )

    fireEvent.press(getByRole('button', { name: PLAY_LABEL }))

    await waitFor(() =>
      expect(playerService.resumeAfterPause).toHaveBeenCalledWith(
        currentPlaylist.sermons[0].audioUrl,
      ),
    )
  })

  test('pressing the fullscreen buffering indicator resumes playback', async () => {
    mockUsePlayerState.mockReturnValue({
      currentAudio: null,
      duration: 0,
      isBuffering: true,
      isPlaying: false,
      position: 0,
      volume: 1,
    })
    const ctx = getSharedTestCtx()
    currentAudioAtom(ctx, currentPlaylist.sermons[0])
    const { getByRole } = await renderWithProviders(
      <PlayerControls {...mockPlayerControlsProps} variant='fullscreen' />,
      { ctx },
    )

    const spinnerButton = getByRole('button', { name: PLAY_LABEL })
    expect(StyleSheet.flatten(spinnerButton.props.style)).toMatchObject({
      height: '100%',
      width: '100%',
    })

    fireEvent.press(spinnerButton)

    await waitFor(() =>
      expect(playerService.resumeAfterPause).toHaveBeenCalledWith(
        currentPlaylist.sermons[0].audioUrl,
      ),
    )
  })

  test('fullscreen renders next button on last track (Issue #67)', async () => {
    mockPlayerControlsProps.currentAudio = currentPlaylist.sermons[2]
    const { getByRole } = await renderWithProviders(
      <PlayerControls {...mockPlayerControlsProps} variant='fullscreen' />,
    )
    expect(getByRole('button', { name: NEXT_LABEL })).toBeTruthy()
  })

  test('fullscreen renders prev button on first track (Issue #67)', async () => {
    mockPlayerControlsProps.currentAudio = currentPlaylist.sermons[0]
    const { getByRole } = await renderWithProviders(
      <PlayerControls {...mockPlayerControlsProps} variant='fullscreen' />,
    )
    expect(getByRole('button', { name: PREV_LABEL })).toBeTruthy()
  })

  test('default variant keeps next button enabled on last track (Issue #67)', async () => {
    mockPlayerControlsProps.currentAudio = currentPlaylist.sermons[2]
    const { getByRole } = await renderWithProviders(<PlayerControls {...mockPlayerControlsProps} />)
    expect(getByRole('button', { name: NEXT_LABEL }).props.disabled).toBeFalsy()
  })

  test('tap at playlist boundary is a no-op (Issue #67)', async () => {
    mockPlayerControlsProps.currentAudio = currentPlaylist.sermons[2]
    const { getByRole } = await renderWithProviders(<PlayerControls {...mockPlayerControlsProps} />)
    fireEvent.press(getByRole('button', { name: NEXT_LABEL }))
    expect(mockPlayerControlsProps.setCurrentAudio).not.toHaveBeenCalled()
  })

  test('colors the default transport icons with the provided color', async () => {
    mockEntypoSpy.mockClear()

    await renderWithProviders(<PlayerControls {...mockPlayerControlsProps} color='#fff' />)

    const colors = mockEntypoSpy.mock.calls.map(([props]) => StyleSheet.flatten(props.style).color)
    expect(colors.length).toBeGreaterThan(0)
    expect(colors.every(color => color === '#fff')).toBe(true)
  })

  test('keeps the black icon default when no color is provided', async () => {
    mockEntypoSpy.mockClear()

    await renderWithProviders(<PlayerControls {...mockPlayerControlsProps} />)

    const colors = mockEntypoSpy.mock.calls.map(([props]) => StyleSheet.flatten(props.style).color)
    expect(colors.every(color => color === COLORS.black)).toBe(true)
  })

  test('fullscreen transport stays white regardless of the color prop', async () => {
    mockEntypoSpy.mockClear()

    await renderWithProviders(
      <PlayerControls {...mockPlayerControlsProps} color='#f00' variant='fullscreen' />,
    )

    const colors = mockEntypoSpy.mock.calls.map(([props]) => StyleSheet.flatten(props.style).color)
    expect(colors.length).toBeGreaterThan(0)
    expect(colors.every(color => color === COLORS.white)).toBe(true)
  })

  const glyphSizes = (name: string) =>
    mockEntypoSpy.mock.calls
      .map(([props]) => props as { name?: string; size?: number })
      .filter(props => props.name === name)
      .map(props => props.size)

  test('default transport keeps prev/next at the base size and play at double', async () => {
    mockEntypoSpy.mockClear()

    await renderWithProviders(
      <PlayerControls {...mockPlayerControlsProps} size={PlayerControlsSize.Small} />,
    )

    expect(glyphSizes(PREV_GLYPH)).toEqual([PlayerControlsSize.Small])
    expect(glyphSizes(PLAY_GLYPH)).toEqual([PlayerControlsSize.Small * 2])
    expect(glyphSizes(NEXT_GLYPH)).toEqual([PlayerControlsSize.Small])
  })

  test('an intermediate prevNextSize places prev/next between base and play', async () => {
    const INTERMEDIATE = 28

    mockEntypoSpy.mockClear()

    await renderWithProviders(
      <PlayerControls
        {...mockPlayerControlsProps}
        prevNextSize={INTERMEDIATE}
        size={PlayerControlsSize.Small}
      />,
    )

    expect(glyphSizes(PREV_GLYPH)).toEqual([INTERMEDIATE])
    expect(glyphSizes(PLAY_GLYPH)).toEqual([PlayerControlsSize.Small * 2])
    expect(glyphSizes(NEXT_GLYPH)).toEqual([INTERMEDIATE])
  })

  test('fullscreen ignores prevNextSize and keeps its own sizes', async () => {
    mockEntypoSpy.mockClear()

    await renderWithProviders(
      <PlayerControls {...mockPlayerControlsProps} prevNextSize={40} variant='fullscreen' />,
    )

    // Fullscreen uses its own enlarged buttonSize and playButtonSize regardless of the prop.
    // Literal tripwire on purpose: a tier change must be a deliberate, reviewed diff here.
    expect(glyphSizes(PREV_GLYPH)).toEqual([30])
    expect(glyphSizes(PLAY_GLYPH)).toEqual([48])
    expect(glyphSizes(NEXT_GLYPH)).toEqual([30])
  })
})
