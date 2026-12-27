import { renderHook } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { Platform } from 'react-native'
import { makeMutable } from 'react-native-reanimated'
import { ExpandStagingContext, useExpandFocusInert } from './expandStagingContext'

const progress = makeMutable(0)

const wrapperFor = (isSettled: boolean) => {
  const Wrapper = ({ children }: { children?: ReactNode }) => (
    <ExpandStagingContext.Provider value={{ isSettled, progress, reducedMotion: false }}>
      {children}
    </ExpandStagingContext.Provider>
  )
  return Wrapper
}

describe('useExpandFocusInert', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('is inert on web while the flight is not settled', async () => {
    const restore = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const { result } = await renderHook(() => useExpandFocusInert(), {
        wrapper: wrapperFor(false),
      })

      expect(result.current).toEqual({ inert: true })
    } finally {
      restore.restore()
    }
  })

  test('suppresses D-pad focus (including descendants) while not settled', async () => {
    const restore = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      const { result } = await renderHook(() => useExpandFocusInert(), {
        wrapper: wrapperFor(false),
      })

      expect(result.current).toEqual({ focusable: false, tvFocusable: false })
    } finally {
      restore.restore()
    }
  })

  test('releases focus suppression once the flight settles', async () => {
    const restore = jest.replaceProperty(Platform, 'OS', 'android')
    try {
      const { result } = await renderHook(() => useExpandFocusInert(), {
        wrapper: wrapperFor(true),
      })

      expect(result.current).toEqual({})
    } finally {
      restore.restore()
    }
  })

  test('returns no props outside a staging scope', async () => {
    const { result } = await renderHook(() => useExpandFocusInert())

    expect(result.current).toEqual({})
  })
})
