import { act, render } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { HERO_GRADIENT_OVERLAP } from '../lib/heroGradient'
import { PlaylistHeroGradient } from './PlaylistHeroGradient'

const mockGradientProps: {
  colors: string[]
  locations?: readonly number[]
  pointerEvents?: string
  style?: StyleProp<ViewStyle>
}[] = []
const mockVeilProps: { pointerEvents?: string; style?: StyleProp<ViewStyle> }[] = []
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
  const AnimatedView = (props: {
    children?: ReactNode
    pointerEvents?: string
    style?: StyleProp<ViewStyle>
  }) => {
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
const NEXT_COLOR = '#abcdef'

const hexToRgba = (color: string, alpha: number) => {
  const [red, green, blue] = [1, 3, 5].map(index => parseInt(color.slice(index, index + 2), 16))

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`
}
const resolvedStops = (color: string) => [hexToRgba(color, 0), hexToRgba(color, 0.8), color]
const GRADIENT_LOCATIONS = [0, 0.4, 1]

describe('<PlaylistHeroGradient>', () => {
  beforeEach(() => {
    mockGradientProps.length = 0
    mockVeilProps.length = 0
    mockInitialOpacities.length = 0
    mockTimings.length = 0
  })

  test('paints the resolved gradient on both layers on mount', async () => {
    await render(<PlaylistHeroGradient backgroundColor={RESOLVED_COLOR} />)

    const [base, incoming] = mockGradientProps.map(({ colors }) => colors)

    expect(base).toEqual(resolvedStops(RESOLVED_COLOR))
    expect(incoming).toEqual(resolvedStops(RESOLVED_COLOR))
    expect(mockGradientProps[0].locations).toEqual(GRADIENT_LOCATIONS)
    expect(mockGradientProps[1].locations).toEqual(GRADIENT_LOCATIONS)
  })

  test('starts the incoming layer settled, with no fade-in on mount', async () => {
    await render(<PlaylistHeroGradient backgroundColor={RESOLVED_COLOR} />)

    expect(mockInitialOpacities).toEqual([1])
    expect(mockTimings).toEqual([])
  })

  test('keeps the previous gradient under the incoming one on a color change', async () => {
    const { rerender } = await render(<PlaylistHeroGradient backgroundColor={RESOLVED_COLOR} />)
    mockGradientProps.length = 0

    await act(async () => {
      await rerender(<PlaylistHeroGradient backgroundColor={NEXT_COLOR} />)
    })

    const [base, incoming] = mockGradientProps.map(({ colors }) => colors)

    expect(base).toEqual(resolvedStops(RESOLVED_COLOR))
    expect(incoming).toEqual(resolvedStops(NEXT_COLOR))
    expect(mockTimings).toEqual([{ duration: 200, toValue: 1 }])
  })

  test('extends both gradient layers below the controls row to hide the joint', async () => {
    await render(<PlaylistHeroGradient backgroundColor={RESOLVED_COLOR} />)

    const gradientStyle = StyleSheet.flatten(mockGradientProps[0].style)
    const incomingStyle = StyleSheet.flatten(mockVeilProps[0].style)

    expect(gradientStyle?.bottom).toBe(-HERO_GRADIENT_OVERLAP)
    expect(incomingStyle?.bottom).toBe(-HERO_GRADIENT_OVERLAP)
  })

  test('never lets the gradient intercept touches', async () => {
    await render(<PlaylistHeroGradient backgroundColor={RESOLVED_COLOR} />)

    expect(mockGradientProps[0].pointerEvents).toBe('none')
    expect(mockVeilProps[0].pointerEvents).toBe('none')
  })
})
