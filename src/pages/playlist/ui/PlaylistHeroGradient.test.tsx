import { render } from '@testing-library/react-native'
import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { withAlpha } from 'shared/ui/theme'
import {
  HERO_GRADIENT_END,
  HERO_GRADIENT_LOCATIONS,
  HERO_GRADIENT_OVERLAP,
  HERO_GRADIENT_START,
} from '../lib/heroGradient'
import { PlaylistHeroGradient } from './PlaylistHeroGradient'

interface GradientPoint {
  x: number
  y: number
}

const mockGradientProps: {
  colors: string[]
  end?: GradientPoint
  locations?: readonly number[]
  pointerEvents?: string
  start?: GradientPoint
  style?: StyleProp<ViewStyle>
}[] = []

jest.mock('expo-linear-gradient', () => {
  const { View } = jest.requireActual('react-native')
  return {
    LinearGradient: (props: {
      colors: string[]
      end?: GradientPoint
      locations?: readonly number[]
      pointerEvents?: string
      start?: GradientPoint
    }) => {
      mockGradientProps.push(props)

      return <View />
    },
  }
})

const BOTTOM_COLOR = '#123456'

describe('<PlaylistHeroGradient>', () => {
  beforeEach(() => {
    mockGradientProps.length = 0
  })

  test('paints exactly one gradient layer, with no stacked crossfade copy', async () => {
    await render(<PlaylistHeroGradient bottomColor={BOTTOM_COLOR} />)

    expect(mockGradientProps).toHaveLength(1)
  })

  test('fades the page color from transparency at the top to solid at the bottom', async () => {
    await render(<PlaylistHeroGradient bottomColor={BOTTOM_COLOR} />)

    expect(mockGradientProps[0].colors).toEqual([
      withAlpha(BOTTOM_COLOR, 0),
      BOTTOM_COLOR,
      BOTTOM_COLOR,
    ])
    expect(mockGradientProps[0].locations).toEqual(HERO_GRADIENT_LOCATIONS)
  })

  test('orients the ramp top to bottom explicitly', async () => {
    await render(<PlaylistHeroGradient bottomColor={BOTTOM_COLOR} />)

    expect(mockGradientProps[0].start).toEqual(HERO_GRADIENT_START)
    expect(mockGradientProps[0].end).toEqual(HERO_GRADIENT_END)
  })

  test('extends the solid bottom stop below the controls row to hide the joint', async () => {
    await render(<PlaylistHeroGradient bottomColor={BOTTOM_COLOR} />)

    const gradientStyle = StyleSheet.flatten(mockGradientProps[0].style)

    expect(gradientStyle?.bottom).toBe(-HERO_GRADIENT_OVERLAP)
  })

  test('never lets the gradient intercept touches', async () => {
    await render(<PlaylistHeroGradient bottomColor={BOTTOM_COLOR} />)

    expect(mockGradientProps[0].pointerEvents).toBe('none')
  })
})
