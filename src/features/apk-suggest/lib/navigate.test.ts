import { navigateTo } from './navigate'

const originalWindowOpen = Object.getOwnPropertyDescriptor(window, 'open')
const originalLocation = Object.getOwnPropertyDescriptor(window, 'location')

const mockWindowOpen = () => {
  const open = jest.fn()
  Object.defineProperty(window, 'open', { configurable: true, value: open, writable: true })
  return open
}

const mockLocationAssign = () => {
  const assign = jest.fn()
  Object.defineProperty(window, 'location', { configurable: true, value: { assign } })
  return assign
}

describe('navigateTo', () => {
  afterEach(() => {
    if (originalWindowOpen) Object.defineProperty(window, 'open', originalWindowOpen)
    else Reflect.deleteProperty(window, 'open')
    if (originalLocation) Object.defineProperty(window, 'location', originalLocation)
    else Reflect.deleteProperty(window, 'location')
  })

  test('starts the APK download with a top-level navigation in the current tab', () => {
    const assign = mockLocationAssign()
    const open = mockWindowOpen()
    const apkUrl = 'https://slovo-propovedi.ru/apk/slovo-propovedi-v0.42.0.apk'

    navigateTo(apkUrl)

    expect(assign).toHaveBeenCalledWith(apkUrl)
    expect(open).not.toHaveBeenCalled()
  })
})
