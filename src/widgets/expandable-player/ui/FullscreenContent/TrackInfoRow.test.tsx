import { render } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { LightTheme } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { ExpandStagingContext } from './expandStagingContext'
import { TrackInfoRow } from './TrackInfoRow'

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const TRAVEL_Y = 200
const FAVORITES_LABEL = 'favorite-buttons'

jest.mock('./PlayerFavoriteButtons', () => {
  const { Text } = jest.requireActual('react-native')

  return { PlayerFavoriteButtons: () => <Text>{FAVORITES_LABEL}</Text> }
})

const worklets: Array<() => Record<string, unknown>> = []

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
    <ExpandStagingContext.Provider value={{ isSettled: false, progress, reducedMotion: false }}>
      <TrackInfoRow
        audio={AUDIO}
        travelY={travelY}
        progress={progress}
        styles={createStyles(LightTheme)}
      />
    </ExpandStagingContext.Provider>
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
  const exitWorklet = worklets[0]

  if (!state || !exitWorklet) throw new Error('track info state was not exposed')

  return { exitWorklet, progress: state.progress, result, travelY: state.travelY }
}

describe('<TrackInfoRow>', () => {
  beforeEach(() => {
    jest
      .spyOn(Reanimated, 'useAnimatedStyle')
      .mockImplementation(((worklet: () => Record<string, unknown>) =>
        worklets.push(worklet)) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('leaves title/subtitle ownership to the persistent title block', async () => {
    const { result } = await renderRow()

    expect(result.queryByText(AUDIO.title)).toBeNull()
    expect(result.getByText(FAVORITES_LABEL)).toBeTruthy()
  })

  test('keeps the favorites cluster fade-only over the late secondary window', async () => {
    const { progress } = await renderRow()
    const secondaryWorklet = worklets[worklets.length - 1]

    expect(secondaryWorklet()).toEqual({ opacity: 0 })
    progress.value = 0.85
    expect(secondaryWorklet()).toEqual({ opacity: 0 })
    progress.value = 0.925
    expect(secondaryWorklet().opacity).toBeCloseTo(0.5, 10)
    progress.value = 1
    expect(secondaryWorklet()).toEqual({ opacity: 1 })
    expect(secondaryWorklet()).not.toHaveProperty('transform')
  })

  test('stays opaque and in place while the artwork is large', async () => {
    const { exitWorklet } = await renderRow()

    expect(exitWorklet()).toEqual({ opacity: 1, transform: [{ translateY: 0 }] })
  })

  test('travels up with the artwork and fades out over the exit window', async () => {
    const { exitWorklet, progress } = await renderRow()

    progress.value = 0.35
    expect(exitWorklet()).toEqual({ opacity: 1, transform: [{ translateY: -TRAVEL_Y / 2 }] })

    progress.value = 0.7
    expect(exitWorklet()).toEqual({ opacity: 0, transform: [{ translateY: -TRAVEL_Y }] })
  })
})
