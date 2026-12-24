import { render } from '@testing-library/react-native'
import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { PlayerTopGradient } from './PlayerTopGradient'

interface GradientProps {
  colors: string[]
  style?: StyleProp<ViewStyle>
}

const mockGradients: GradientProps[] = []

jest.mock('expo-linear-gradient', () => {
  const { View } = jest.requireActual('react-native')

  return {
    LinearGradient: (props: GradientProps) => {
      mockGradients.push(props)

      return <View />
    },
  }
})

const HEIGHT = 96

describe('<PlayerTopGradient>', () => {
  beforeEach(() => {
    mockGradients.length = 0
  })

  test('spans exactly the given height from the window top', async () => {
    await render(<PlayerTopGradient height={HEIGHT} />)

    expect(StyleSheet.flatten(mockGradients[0]?.style)).toEqual(
      expect.objectContaining({
        height: HEIGHT,
        left: 0,
        position: 'absolute',
        right: 0,
        top: 0,
      }),
    )
  })

  test('fades the readability scrim from 0.7 at the top edge to transparent', async () => {
    await render(<PlayerTopGradient height={HEIGHT} />)

    expect(mockGradients[0]?.colors).toEqual(['rgba(0,0,0,0.7)', 'rgba(0,0,0,0)'])
  })
})
