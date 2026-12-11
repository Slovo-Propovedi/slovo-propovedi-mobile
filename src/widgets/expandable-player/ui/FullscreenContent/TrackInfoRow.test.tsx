import { render } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { type PlaylistData } from 'entities/playlist'
import { type AudioPlayerData } from 'entities/sermon'
import { COLORS, LightTheme, PLAYER_SUBTITLE_ALPHA, withAlpha } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { TrackInfoRow } from './TrackInfoRow'

jest.mock('shared/ui', () => {
  const { Text: MockText } = jest.requireActual('react-native')

  return { MovingText: ({ text }: { text: string }) => <MockText>{text}</MockText> }
})

jest.mock('./PlayerFavoriteButtons', () => ({ PlayerFavoriteButtons: () => null }))

interface ExitStyle {
  opacity: number
  transform: Array<{ translateY: number }>
}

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
  sermons: [],
  title: 'Плейлист',
}

const TRAVEL_Y = 200

const worklets: Array<() => ExitStyle> = []

interface TrackInfoState {
  progress: SharedValue<number>
  travelY: SharedValue<number>
}

const stateRef: { current: null | TrackInfoState } = { current: null }

const readState = (): null | TrackInfoState => stateRef.current

const Harness = ({ onReady }: { onReady: (state: TrackInfoState) => void }) => {
  const progress = useSharedValue(0)
  const travelY = useSharedValue(TRAVEL_Y)

  onReady({ progress, travelY })

  return (
    <TrackInfoRow
      audio={AUDIO}
      travelY={travelY}
      playlist={PLAYLIST}
      progress={progress}
      styles={createStyles(LightTheme)}
    />
  )
}

const renderRow = async () => {
  worklets.length = 0
  stateRef.current = null

  const result = await render(
    <Harness
      onReady={state => {
        stateRef.current = state
      }}
    />,
  )
  const state = readState()
  const worklet = worklets[0]

  if (!state || !worklet) throw new Error('track info state was not exposed')

  return { progress: state.progress, result, travelY: state.travelY, worklet }
}

describe('<TrackInfoRow>', () => {
  beforeEach(() => {
    jest
      .spyOn(Reanimated, 'useAnimatedStyle')
      .mockImplementation(((worklet: () => ExitStyle) =>
        worklets.push(worklet)) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('renders the track title and the subtitle', async () => {
    const { result } = await renderRow()

    expect(result.getByText(AUDIO.title)).toBeTruthy()
    expect(result.getByText(PLAYLIST.title)).toBeTruthy()
  })

  test('paints the subtitle translucent white instead of the muted gray', async () => {
    const { result } = await renderRow()
    const subtitle = result.getByText(PLAYLIST.title)

    expect(StyleSheet.flatten(subtitle.props.style)?.color).toBe(
      withAlpha(COLORS.white, PLAYER_SUBTITLE_ALPHA),
    )
  })

  test('stays opaque and in place while the artwork is large', async () => {
    const { worklet } = await renderRow()

    expect(worklet()).toEqual({ opacity: 1, transform: [{ translateY: 0 }] })
  })

  test('travels up with the artwork and fades out over the exit window', async () => {
    const { progress, worklet } = await renderRow()

    progress.value = 0.35
    expect(worklet()).toEqual({ opacity: 1, transform: [{ translateY: -TRAVEL_Y / 2 }] })

    progress.value = 0.7
    expect(worklet()).toEqual({ opacity: 0, transform: [{ translateY: -TRAVEL_Y }] })
  })
})
