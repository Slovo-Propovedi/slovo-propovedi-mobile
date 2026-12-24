import { render } from '@testing-library/react-native'
import { type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { PlayerEdgeFades } from './PlayerEdgeFades'
import { playlistInlineViewportOffset } from './PlaylistInlineView.styles'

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

const INSETS = { left: 12, right: 0, top: 24 }

const findGradientBy = (prop: 'bottom' | 'top') =>
  mockGradients.find(gradient => StyleSheet.flatten(gradient.style)?.[prop] === 0)

describe('<PlayerEdgeFades>', () => {
  beforeEach(() => {
    mockGradients.length = 0
  })

  test('ends the top gradient exactly at the inline queue viewport top', async () => {
    await render(<PlayerEdgeFades insets={INSETS} />)

    expect(StyleSheet.flatten(findGradientBy('top')?.style)).toEqual(
      expect.objectContaining({
        height: playlistInlineViewportOffset(INSETS).top,
        top: 0,
      }),
    )
  })

  test('keeps the bottom fade anchored to the bottom edge', async () => {
    await render(<PlayerEdgeFades insets={INSETS} />)

    expect(StyleSheet.flatten(findGradientBy('bottom')?.style)).toEqual(
      expect.objectContaining({ bottom: 0, height: 300 }),
    )
  })
})
