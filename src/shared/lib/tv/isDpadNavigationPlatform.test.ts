import { Platform } from 'react-native'
import { isDpadNavigationPlatform } from './isDpadNavigationPlatform'

const replaceOS = (os: typeof Platform.OS) => jest.replaceProperty(Platform, 'OS', os)

describe('isDpadNavigationPlatform', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('is true on Android phones and tablets, not only Android TV', () => {
    replaceOS('android')

    expect(isDpadNavigationPlatform()).toBe(true)
  })

  test.each(['ios', 'web'] as const)('is false on %s', os => {
    replaceOS(os)

    expect(isDpadNavigationPlatform()).toBe(false)
  })
})
