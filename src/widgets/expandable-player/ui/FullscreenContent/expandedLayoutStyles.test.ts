import { StyleSheet } from 'react-native'
import { expandedLayoutStyles } from './expandedLayoutStyles'

describe('fullscreen artwork square', () => {
  test('takes 62% of the width but never more than the desktop cap', () => {
    const style = StyleSheet.flatten(expandedLayoutStyles.fullscreenArtwork)

    expect(style?.width).toBe('62%')
    expect(style?.maxWidth).toBe(480)
    expect(style?.aspectRatio).toBe(1)
  })
})
