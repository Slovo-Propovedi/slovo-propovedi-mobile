import { render } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { makeMutable, type SharedValue, useSharedValue } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { LightTheme } from 'shared/ui/theme'
import { type ExpandFlightGeometry, ExpandFlightProvider } from '../../model/expandFlightContext'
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

const makeGeometry = (): ExpandFlightGeometry => ({
  barProgress: makeMutable(0),
  contentWidthShared: makeMutable(400),
  fontScaleShared: makeMutable(1),
  forceWide: false,
  fullScreenHeightShared: makeMutable(800),
  leftInsetShared: makeMutable(0),
  nonTouch: false,
  rightInsetShared: makeMutable(0),
  screenWidthShared: makeMutable(400),
  tabBarHeightShared: makeMutable(98),
  topInsetShared: makeMutable(0),
  wideBottomInsetShared: makeMutable(20),
})

const worklets: Array<() => Record<string, unknown>> = []

interface TrackInfoState {
  progress: SharedValue<number>
  travelY: SharedValue<number>
}

const stateRef: { current: null | TrackInfoState } = { current: null }
const readState = (): null | TrackInfoState => stateRef.current

const Harness = ({
  onReady,
  reducedMotion = false,
}: {
  onReady: (state: TrackInfoState) => void
  reducedMotion?: boolean
}) => {
  const progress = useSharedValue(0)
  const travelY = useSharedValue(TRAVEL_Y)

  onReady({ progress, travelY })

  return (
    <ExpandFlightProvider value={makeGeometry()}>
      <ExpandStagingContext.Provider value={{ isSettled: false, progress, reducedMotion }}>
        <TrackInfoRow
          audio={AUDIO}
          travelY={travelY}
          progress={progress}
          styles={createStyles(LightTheme)}
        />
      </ExpandStagingContext.Provider>
    </ExpandFlightProvider>
  )
}

const renderRow = async (reducedMotion = false) => {
  worklets.length = 0
  stateRef.current = null

  const result = await render(
    <Harness
      reducedMotion={reducedMotion}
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

  test('slides the favorites cluster out from behind the title block and reveals it only after clearing', async () => {
    const { progress } = await renderRow()
    const favoritesWorklet = worklets[worklets.length - 1]

    expect(favoritesWorklet()).toMatchObject({ opacity: 0 })
    expect(favoritesWorklet().transform).toBeDefined()
    progress.value = 0.9
    expect(favoritesWorklet()).toMatchObject({ opacity: 0 })
    progress.value = 1
    expect(favoritesWorklet()).toEqual({ opacity: 1, transform: [{ translateX: 0 }] })
  })

  test('reduced motion exposes the favorites cluster at its final pose immediately', async () => {
    await renderRow(true)
    const favoritesWorklet = worklets[worklets.length - 1]

    expect(favoritesWorklet()).toEqual({ opacity: 1, transform: [{ translateX: 0 }] })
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
