import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { renderHookWithProviders } from '../../mocks/renderWithProviders'
import { ctx } from '../reatom-ctx'
import { MENU_KEY_PRIORITY, useTVMenuKey } from './useTVMenuKey'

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
const mockHighPress = jest.fn()
const mockFallbackPress = jest.fn()

const renderMenuKey = (enabled: boolean) =>
  renderHookWithProviders(
    (props: { enabled: boolean }) => useTVMenuKey(props.enabled, mockOnPress),
    { ctx, initialProps: { enabled } },
  )

const renderMenuHierarchy = (props: { fallbackEnabled: boolean; rowEnabled: boolean }) =>
  renderHookWithProviders(
    (current: { fallbackEnabled: boolean; rowEnabled: boolean }) => {
      useTVMenuKey(current.rowEnabled, mockHighPress)
      useTVMenuKey(current.fallbackEnabled, mockFallbackPress, { priority: -1 })
    },
    { ctx, initialProps: props },
  )

const fireTVEvent = async (event: TVRemoteEventLike) => {
  const handlers = new Set(mockUseTVEventHandler.mock.calls.map(call => call[0]))

  if (handlers.size === 0) throw new Error('useTVEventHandler was not called')

  await act(async () => {
    for (const handler of handlers) handler(event)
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

  test('runs only the higher-priority handler when a row and a fallback are both enabled', async () => {
    await renderMenuHierarchy({ fallbackEnabled: true, rowEnabled: true })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'menu' })

    expect(mockHighPress).toHaveBeenCalledTimes(1)
    expect(mockFallbackPress).not.toHaveBeenCalled()
  })

  test('falls back to the lower-priority page handler when no row owns the MENU key', async () => {
    const { rerender } = await renderMenuHierarchy({ fallbackEnabled: true, rowEnabled: false })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'menu' })

    expect(mockFallbackPress).toHaveBeenCalledTimes(1)
    expect(mockHighPress).not.toHaveBeenCalled()

    await act(async () => {
      rerender({ fallbackEnabled: true, rowEnabled: true })
    })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'menu' })

    expect(mockHighPress).toHaveBeenCalledTimes(1)
    expect(mockFallbackPress).toHaveBeenCalledTimes(1)
  })

  test('an equally ranked claim armed later wins over an older stale one', async () => {
    const first = jest.fn()
    const second = jest.fn()
    const { rerender } = await renderHookWithProviders(
      (current: { secondEnabled: boolean }) => {
        useTVMenuKey(true, first, { priority: -1 })
        useTVMenuKey(current.secondEnabled, second, { priority: -1 })
      },
      { ctx, initialProps: { secondEnabled: false } },
    )

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'menu' })
    expect(first).toHaveBeenCalledTimes(1)

    await act(async () => {
      rerender({ secondEnabled: true })
    })
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'menu' })

    expect(second).toHaveBeenCalledTimes(1)
    expect(first).toHaveBeenCalledTimes(1)
  })
})

describe('useTVMenuKey layer hierarchy', () => {
  const queueRow = jest.fn()
  const pageRow = jest.fn()
  const playerFallback = jest.fn()
  const pageFallback = jest.fn()

  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'android')
    jest.clearAllMocks()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  const renderLayers = (claims: {
    pageFallback: boolean
    pageRow: boolean
    playerFallback: boolean
    queueRow: boolean
  }) =>
    renderHookWithProviders(() => {
      useTVMenuKey(claims.queueRow, queueRow, { priority: MENU_KEY_PRIORITY.queueRow })
      useTVMenuKey(claims.playerFallback, playerFallback, {
        priority: MENU_KEY_PRIORITY.playerFallback,
      })
      useTVMenuKey(claims.pageRow, pageRow, { priority: MENU_KEY_PRIORITY.pageRow })
      useTVMenuKey(claims.pageFallback, pageFallback, {
        priority: MENU_KEY_PRIORITY.pageFallback,
      })
    })

  const fireMenu = async () => {
    const handlers = new Set(mockUseTVEventHandler.mock.calls.map(call => call[0]))

    await act(async () => {
      for (const handler of handlers) handler({ eventKeyAction: ACTION_UP, eventType: 'menu' })
    })
  }

  test('(a) sheet open with a queue row focused opens that row menu over the page row behind', async () => {
    await renderLayers({
      pageFallback: true,
      pageRow: true,
      playerFallback: false,
      queueRow: true,
    })

    await fireMenu()

    expect(queueRow).toHaveBeenCalledTimes(1)
    expect(pageRow).not.toHaveBeenCalled()
    expect(playerFallback).not.toHaveBeenCalled()
  })

  test('(b) sheet open without a focused row opens the playing-sermon menu over a page row behind', async () => {
    await renderLayers({
      pageFallback: true,
      pageRow: true,
      playerFallback: true,
      queueRow: false,
    })

    await fireMenu()

    expect(playerFallback).toHaveBeenCalledTimes(1)
    expect(pageRow).not.toHaveBeenCalled()
    expect(pageFallback).not.toHaveBeenCalled()
  })

  test('(c) playlist page row focused opens the row menu over the page fallback', async () => {
    await renderLayers({
      pageFallback: true,
      pageRow: true,
      playerFallback: false,
      queueRow: false,
    })

    await fireMenu()

    expect(pageRow).toHaveBeenCalledTimes(1)
    expect(pageFallback).not.toHaveBeenCalled()
  })

  test('(d) playlist page without a focused row opens the page menu', async () => {
    await renderLayers({
      pageFallback: true,
      pageRow: false,
      playerFallback: false,
      queueRow: false,
    })

    await fireMenu()

    expect(pageFallback).toHaveBeenCalledTimes(1)
  })

  test('(e) search results page row focused opens its row menu and without focus nothing runs', async () => {
    const searchRow = jest.fn()
    const { rerender } = await renderHookWithProviders(
      (current: { enabled: boolean }) => {
        useTVMenuKey(current.enabled, searchRow, { priority: MENU_KEY_PRIORITY.pageRow })
      },
      { initialProps: { enabled: false } },
    )

    await fireMenu()
    expect(searchRow).not.toHaveBeenCalled()

    await act(async () => {
      rerender({ enabled: true })
    })
    await fireMenu()

    expect(searchRow).toHaveBeenCalledTimes(1)
  })
})
