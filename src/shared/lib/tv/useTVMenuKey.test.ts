import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { renderHookWithProviders } from '../../mocks/renderWithProviders'
import { ctx } from '../reatom-ctx'
import { useTVMenuKey } from './useTVMenuKey'

interface TVRemoteEventLike {
  eventKeyAction?: number
  eventType: string
}

type TVRemoteHandler = (event: TVRemoteEventLike) => void

// The hook subscribes through `react-native`'s root export, which re-exports
// this module's default. Mocking the module keeps the real TVEventHandler (a
// native event emitter) out of the test and lets each test drive the handler.
jest.mock('react-native/Libraries/Components/TV/useTVEventHandler', () => ({
  __esModule: true,
  default: jest.fn(),
}))

const mockUseTVEventHandler = (
  jest.requireMock('react-native/Libraries/Components/TV/useTVEventHandler') as {
    default: jest.Mock<void, [TVRemoteHandler]>
  }
).default

// ReactAndroidHWInputDeviceHelper encodes a remote key as an Android KeyEvent
// action: ACTION_DOWN is 0, ACTION_UP is 1.
const ACTION_DOWN = 0
const ACTION_UP = 1

const mockOnPress = jest.fn()

const renderMenuKey = (enabled: boolean) =>
  renderHookWithProviders(
    (props: { enabled: boolean }) => useTVMenuKey(props.enabled, mockOnPress),
    { ctx, initialProps: { enabled } },
  )

const fireTVEvent = async (event: TVRemoteEventLike) => {
  const handler = mockUseTVEventHandler.mock.calls.at(-1)?.[0]

  if (!handler) throw new Error('useTVEventHandler was not called')

  await act(async () => {
    handler(event)
  })
}

describe('useTVMenuKey', () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'android')
    jest.clearAllMocks()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('opens on the remote MENU key release', async () => {
    await renderMenuKey(true)

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'menu' })

    expect(mockOnPress).toHaveBeenCalledTimes(1)
  })

  test('ignores the MENU key-down so one press opens once', async () => {
    await renderMenuKey(true)

    await fireTVEvent({ eventKeyAction: ACTION_DOWN, eventType: 'menu' })

    expect(mockOnPress).not.toHaveBeenCalled()
  })

  test('ignores every key other than MENU', async () => {
    await renderMenuKey(true)

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'select' })

    expect(mockOnPress).not.toHaveBeenCalled()
  })

  test('does nothing while the row is not focused', async () => {
    await renderMenuKey(false)

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'menu' })

    expect(mockOnPress).not.toHaveBeenCalled()
  })

  test('reacts when focus enters after mount', async () => {
    const { rerender } = await renderMenuKey(false)

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'menu' })
    expect(mockOnPress).not.toHaveBeenCalled()

    await act(async () => {
      rerender({ enabled: true })
    })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'menu' })

    expect(mockOnPress).toHaveBeenCalledTimes(1)
  })

  test('does nothing on non-Android platforms', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    await renderMenuKey(true)

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'menu' })

    expect(mockOnPress).not.toHaveBeenCalled()
  })
})
