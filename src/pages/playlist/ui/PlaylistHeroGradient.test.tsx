import { render } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { COLORS } from 'shared/ui/theme'
import { BACKGROUND_FADE_MS } from '../lib/useBackgroundCrossfade'
import { PlaylistHeroGradient } from './PlaylistHeroGradient'

const mockGradientProps: {
  colors: string[]
  locations?: readonly number[]
  pointerEvents?: string
}[] = []
const mockVeilProps: { pointerEvents?: string }[] = []
const mockInitialOpacities: unknown[] = []
const mockTimings: { duration: number; toValue: unknown }[] = []

jest.mock('expo-linear-gradient', () => {
  const { View } = jest.requireActual('react-native')
  return {
    LinearGradient: (props: {
      colors: string[]
      locations?: readonly number[]
      pointerEvents?: string
    }) => {
      mockGradientProps.push(props)

      return <View />
    },
  }
})

jest.mock('react-native-reanimated', () => {
  const React = jest.requireActual('react')
  const { View } = jest.requireActual('react-native')
  const AnimatedView = (props: { children?: ReactNode; pointerEvents?: string }) => {
    mockVeilProps.push(props)

    return <View>{props.children}</View>
  }
  const createAnimatedComponent = (Component: unknown) => Component

  return {
    __esModule: true,
    createAnimatedComponent,
    default: { createAnimatedComponent, View: AnimatedView },
    useAnimatedStyle: (factory: () => unknown) => factory(),
    useSharedValue: (initial: unknown) => {
      const ref = React.useRef(null)
      if (ref.current === null) {
        mockInitialOpacities.push(initial)
        ref.current = { value: initial }
      }

      return ref.current
    },
    withTiming: (toValue: unknown, config: { duration: number }) => {
      mockTimings.push({ duration: config.duration, toValue })

      return toValue
    },
  }
})

const RESOLVED_COLOR = '#123456'
const RESOLVED_STOPS = ['rgba(18, 52, 86, 0)', 'rgba(18, 52, 86, 0.8)', RESOLVED_COLOR]
const PENDING_STOPS = ['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.8)', COLORS.black]
const GRADIENT_LOCATIONS = [0, 0.4, 1]

describe('<PlaylistHeroGradient>', () => {
  beforeEach(() => {
    mockGradientProps.length = 0
    mockVeilProps.length = 0
    mockInitialOpacities.length = 0
    mockTimings.length = 0
  })

  test('blends the artwork into the palette color, never over a dark base', async () => {
    await render(<PlaylistHeroGradient backgroundColor={RESOLVED_COLOR} />)

    const [bottom, veil] = mockGradientProps.map(({ colors }) => colors)

    expect(bottom).toEqual(RESOLVED_STOPS)
    expect(bottom).not.toContain(COLORS.black)
    expect(veil).toEqual(PENDING_STOPS)
    expect(mockGradientProps[0].locations).toEqual(GRADIENT_LOCATIONS)
    expect(mockGradientProps[1].locations).toEqual(GRADIENT_LOCATIONS)
  })

  test('keeps the dark pending layer as a veil that starts opaque and fades out', async () => {
    await render(<PlaylistHeroGradient backgroundColor={RESOLVED_COLOR} />)

    expect(mockInitialOpacities).toEqual([1])
    expect(mockTimings).toEqual([{ duration: BACKGROUND_FADE_MS, toValue: 0 }])
  })

  test('never lets the gradient intercept touches', async () => {
    await render(<PlaylistHeroGradient backgroundColor={RESOLVED_COLOR} />)

    expect(mockGradientProps[0].pointerEvents).toBe('none')
    expect(mockVeilProps[0].pointerEvents).toBe('none')
  })
})
