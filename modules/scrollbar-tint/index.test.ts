import { setVerticalScrollThumbColor } from './index'

const mockNativeSetThumbColor = jest.fn()

beforeEach(() => {
  mockNativeSetThumbColor.mockReset()
  delete globalThis.expo.modules.ScrollbarTint
})

test('forwards the view tag and signed ARGB color to the native module', () => {
  globalThis.expo.modules.ScrollbarTint = { setVerticalScrollThumbColor: mockNativeSetThumbColor }

  setVerticalScrollThumbColor(12, -1)

  expect(mockNativeSetThumbColor).toHaveBeenCalledWith(12, -1)
})

test('is a no-op when the native module is absent (old binary or OTA update)', () => {
  expect(() => setVerticalScrollThumbColor(12, -1)).not.toThrow()
})

test('is a no-op when the native module predates the thumb function', () => {
  globalThis.expo.modules.ScrollbarTint = {}

  expect(() => setVerticalScrollThumbColor(12, null)).not.toThrow()
})

test('swallows native bridge failures from a detached view', () => {
  globalThis.expo.modules.ScrollbarTint = {
    setVerticalScrollThumbColor: () => {
      throw new Error('view is detached')
    },
  }

  expect(() => setVerticalScrollThumbColor(12, -1)).not.toThrow()
})
