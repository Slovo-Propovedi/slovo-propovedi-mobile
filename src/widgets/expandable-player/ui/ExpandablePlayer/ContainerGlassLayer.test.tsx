import { type GestureType } from 'react-native-gesture-handler'
import { type SharedValue } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { LightTheme } from 'shared/ui/theme'
import { useGlassFlightOpacity } from '../../model/useGlassFlightOpacity'
import { ContainerGlassLayer } from './ContainerGlassLayer'
import { createStyles } from './styles'

jest.mock('./BlurGlassLayer', () => ({ BlurGlassLayer: () => null }))
jest.mock('./FlightGlassLayer', () => ({ FlightGlassLayer: () => null }))
jest.mock('../../model/useGlassFlightOpacity', () => ({
  useGlassFlightOpacity: jest.fn(() => ({ blurOpacityStyle: {}, flightOpacityStyle: {} })),
}))

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  artworkBlurhash: 'LKO2?wKcjK',
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const baseProps = {
  audio: AUDIO,
  closeFullscreen: jest.fn(),
  containerStyle: {},
  currentTheme: LightTheme,
  expanded: false,
  flightGlassStyle: {},
  fullScreenHeight: 800,
  fullStyle: {},
  panGesture: {} as GestureType,
  playlist: null,
  progress: { value: 0 } as unknown as SharedValue<number>,
  restingGlassStyle: {},
  restingTransformStyle: {},
  screenWidth: 400,
  settledExpandedSv: { value: false } as unknown as SharedValue<boolean>,
  sheetVisibilityStyle: {},
  styles: createStyles(LightTheme),
  tabBarHeight: 98,
}

describe('<ContainerGlassLayer> rest-committed mirror', () => {
  test('defaults the committed resting layout to collapsed when the prop is omitted', async () => {
    await renderWithProviders(<ContainerGlassLayer {...baseProps} />)

    const lastCall = jest.mocked(useGlassFlightOpacity).mock.calls.at(-1)
    const restCommittedExpandedSv = lastCall?.[2]

    expect(restCommittedExpandedSv?.value).toBe(false)
  })
})
