import { type GestureType } from 'react-native-gesture-handler'
import { type SharedValue } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { LightTheme } from 'shared/ui/theme'
import { useGlassFlightOpacity } from '../../model/useGlassFlightOpacity'
import { ContainerGlassLayer } from './ContainerGlassLayer'
import { createStyles } from './styles'

const mockBlurProps: Array<{ restingGlassStyle?: Record<string, unknown> }> = []
const mockFlightProps: Array<Record<string, unknown>> = []

jest.mock('./BlurGlassLayer', () => ({
  BlurGlassLayer: (props: { restingGlassStyle?: Record<string, unknown> }) => {
    mockBlurProps.push(props)

    return null
  },
}))
jest.mock('./FlightGlassLayer', () => ({
  FlightGlassLayer: (props: Record<string, unknown>) => {
    mockFlightProps.push(props)

    return null
  },
}))
jest.mock('../../model/useGlassFlightOpacity', () => ({
  useGlassFlightOpacity: jest.fn(() => ({
    blurOpacityStyle: {},
    flightOpacityStyle: {},
    glassFlightMix: { value: 0 },
  })),
}))

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  artworkBlurhash: 'LKO2?wKcjK',
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const COLLAPSED_GLASS_STYLE = { left: 12 }
const EXPANDED_GLASS_STYLE = { left: 0 }

const baseProps = {
  audio: AUDIO,
  closeFullscreen: jest.fn(),
  collapsedGlassStyle: COLLAPSED_GLASS_STYLE,
  containerStyle: {},
  currentTheme: LightTheme,
  expanded: false,
  expandedGlassStyle: EXPANDED_GLASS_STYLE,
  fullScreenHeight: 800,
  fullStyle: {},
  panGesture: {} as GestureType,
  playlist: null,
  progress: { value: 0 } as unknown as SharedValue<number>,
  restingTransformStyle: {},
  screenWidth: 400,
  settledExpandedSv: { value: false } as unknown as SharedValue<boolean>,
  sheetVisibilityStyle: {},
  styles: createStyles(LightTheme),
  tabBarHeight: 98,
}

describe('<ContainerGlassLayer> rest-committed mirror', () => {
  beforeEach(() => {
    mockBlurProps.length = 0
    mockFlightProps.length = 0
    jest.mocked(useGlassFlightOpacity).mockClear()
  })

  test('defaults the committed resting layout to collapsed when the prop is omitted', async () => {
    await renderWithProviders(<ContainerGlassLayer {...baseProps} />)

    const lastCall = jest.mocked(useGlassFlightOpacity).mock.calls.at(-1)
    const restCommittedExpandedSv = lastCall?.[2]

    expect(restCommittedExpandedSv?.value).toBe(false)
    expect(mockBlurProps.at(-1)?.restingGlassStyle).toBe(COLLAPSED_GLASS_STYLE)
  })

  test('switches the blur glass to the expanded resting style when the settled flag flips', async () => {
    const { rerender } = await renderWithProviders(
      <ContainerGlassLayer {...baseProps} isExpandedSettled={false} />,
    )
    expect(mockBlurProps.at(-1)?.restingGlassStyle).toBe(COLLAPSED_GLASS_STYLE)

    await rerender(<ContainerGlassLayer {...baseProps} isExpandedSettled />)

    expect(mockBlurProps.at(-1)?.restingGlassStyle).toBe(EXPANDED_GLASS_STYLE)
    const lastCall = jest.mocked(useGlassFlightOpacity).mock.calls.at(-1)
    expect(lastCall?.[2]?.value).toBe(true)
  })
})

describe('<ContainerGlassLayer> flight resting fallback', () => {
  beforeEach(() => {
    mockFlightProps.length = 0
  })

  test('passes the settled resting glass rect to the flight layer as the commit fallback', async () => {
    const { rerender } = await renderWithProviders(
      <ContainerGlassLayer {...baseProps} isExpandedSettled={false} />,
    )

    expect(mockFlightProps.at(-1)?.restingGlassStyle).toBe(COLLAPSED_GLASS_STYLE)

    await rerender(<ContainerGlassLayer {...baseProps} isExpandedSettled />)

    expect(mockFlightProps.at(-1)?.restingGlassStyle).toBe(EXPANDED_GLASS_STYLE)
  })
})
