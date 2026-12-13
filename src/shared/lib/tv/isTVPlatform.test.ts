import { Platform } from 'react-native'
import { isTVPlatform } from './isTVPlatform'

describe('isTVPlatform', () => {
  test('reflects Platform.isTV in the test environment', () => {
    expect(isTVPlatform()).toBe(Platform.isTV)
  })

  test('always returns a boolean', () => {
    expect(typeof isTVPlatform()).toBe('boolean')
  })
})
