import { Platform } from 'react-native'
import { focusMenuItem } from './focusMenuItem'

describe('focusMenuItem', () => {
  test('focuses the item and scrolls it to the nearest scroll edge on web', () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const node = { focus: jest.fn(), scrollIntoView: jest.fn() }

      expect(focusMenuItem(node)).toBe(true)
      expect(node.focus).toHaveBeenCalledTimes(1)
      expect(node.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
    } finally {
      restorePlatform.restore()
    }
  })

  test('focuses items without a scrollIntoView method without throwing on web', () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const node = { focus: jest.fn() }

      expect(focusMenuItem(node)).toBe(true)
      expect(node.focus).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
    }
  })

  test('does not scroll focused items into view off web', () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'ios')
    try {
      const node = { focus: jest.fn(), scrollIntoView: jest.fn() }

      expect(focusMenuItem(node)).toBe(true)
      expect(node.focus).toHaveBeenCalledTimes(1)
      expect(node.scrollIntoView).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
    }
  })

  test('ignores nodes without a callable focus method', () => {
    const node = { scrollIntoView: jest.fn() }

    expect(focusMenuItem(node)).toBe(false)
    expect(focusMenuItem(null)).toBe(false)
    expect(node.scrollIntoView).not.toHaveBeenCalled()
  })
})
