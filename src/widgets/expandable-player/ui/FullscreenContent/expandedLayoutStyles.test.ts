import { StyleSheet } from 'react-native'
import { expandedLayoutStyles, getFullscreenArtworkSize } from './expandedLayoutStyles'

describe('fullscreen artwork square', () => {
  test('takes 62% of the width but never more than the desktop cap', () => {
    const style = StyleSheet.flatten(expandedLayoutStyles.fullscreenArtwork)

    expect(style?.width).toBe('62%')
    expect(style?.maxWidth).toBe(480)
    expect(style?.aspectRatio).toBe(1)
  })

  test('derives the min-capped pixel size from the shared ratio', () => {
    expect(getFullscreenArtworkSize(400)).toBe(248)
    expect(getFullscreenArtworkSize(1000)).toBe(480)
  })
})

describe('fullscreen header stacking', () => {
  test('lifts the header chrome above the middle area so its buttons stay tappable', () => {
    const style = StyleSheet.flatten(expandedLayoutStyles.headerGroup)

    expect(style?.zIndex).toBeGreaterThan(0)
  })
})
