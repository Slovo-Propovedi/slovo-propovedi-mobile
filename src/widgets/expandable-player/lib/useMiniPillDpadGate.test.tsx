import { act } from '@testing-library/react-native'
import { Platform, type ViewInstance } from 'react-native'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { useMiniPillDpadGate } from './useMiniPillDpadGate'

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

interface TVRemoteEventLike {
  eventKeyAction?: number
  eventType: string
}

type TVRemoteHandler = (event: TVRemoteEventLike) => void

let mockIsDpadPlatform = true
const mockRequestNativeFocus = jest.fn()

jest.mock('shared/lib/tv', () => {
  const actual = jest.requireActual('shared/lib/tv')

  return {
    ...actual,
    isDpadNavigationPlatform: () => mockIsDpadPlatform,
    requestNativeFocus: (node: unknown) => mockRequestNativeFocus(node),
  }
})

jest.mock('react-native/Libraries/Components/TV/useTVEventHandler', () => ({
  __esModule: true,
  default: jest.fn(),
}))

const mockUseTVEventHandler = (
  jest.requireMock('react-native/Libraries/Components/TV/useTVEventHandler') as {
    default: jest.Mock<void, [TVRemoteHandler]>
  }
).default

const mockFindNodeHandle = jest.fn<null | number, [unknown]>(() => null)

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => mockFindNodeHandle(node),
}))

const ACTION_DOWN = 0
const ACTION_UP = 1
const ELEMENT_COUNT = 3

const fireTVEvent = async (event: TVRemoteEventLike) => {
  const handler = mockUseTVEventHandler.mock.calls.at(-1)?.[0]

  if (!handler) throw new Error('useTVEventHandler was not called')

  await act(async () => {
    handler(event)
  })
}

const renderGate = (elementCount = ELEMENT_COUNT, isCovered = false) =>
  renderHookWithProviders(
    (props: { elementCount: number; isCovered: boolean }) =>
      useMiniPillDpadGate({ elementCount: props.elementCount, isCovered: props.isCovered }),
    { initialProps: { elementCount, isCovered } },
  )

interface TargetWithRef {
  ref?: unknown
}

const assignSlot = async (targets: (TargetWithRef | undefined)[], index: number, id: number) => {
  const target = targets[index]
  const ref = target?.ref

  if (typeof ref !== 'function') throw new Error(`slot ${index} has no ref`)

  await act(async () => {
    ref({ id } as unknown as ViewInstance)
  })
}

let mockNow = 1000

const pressDownKey = async () => {
  await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })
}

const focusHost = async (gate: ReturnType<typeof useMiniPillDpadGate>) => {
  await act(async () => {
    gate.hostTarget?.onFocus?.()
  })
}

const enterViaHost = async (gate: ReturnType<typeof useMiniPillDpadGate>) => {
  await focusHost(gate)
  // The Down that moved focus onto the host releases its key-up: consumed.
  await pressDownKey()
  await pressDownKey()
}

describe('useMiniPillDpadGate', () => {
  beforeEach(() => {
    mockIsDpadPlatform = true
    mockNow = 1000
    jest.spyOn(Date, 'now').mockImplementation(() => mockNow)
    jest.replaceProperty(Platform, 'OS', 'android')
    jest.clearAllMocks()
    mockFindNodeHandle.mockImplementation(node => {
      const id = (node as { id?: number } | null)?.id
      return typeof id === 'number' ? id : null
    })
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('stays inert off the D-pad platforms', async () => {
    mockIsDpadPlatform = false
    const { result } = await renderGate()

    expect(result.current.hostTarget).toBeUndefined()
    expect(result.current.getElementTarget(0)).toBeUndefined()
  })

  test('never calls findNodeHandle when the host ref attaches on web', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'web' })
    mockIsDpadPlatform = false
    mockFindNodeHandle.mockImplementation(() => {
      throw new Error('findNodeHandle is not supported on web.')
    })

    const { result } = await renderGate()

    await act(async () => {
      result.current.hostRef({ id: 999 } as unknown as ViewInstance)
    })

    expect(mockFindNodeHandle).not.toHaveBeenCalled()
  })

  test('keeps the pill host as the only entry target before entering', async () => {
    const { result } = await renderGate()

    expect(result.current.hostTarget).toMatchObject({
      focusable: true,
      hasTVPreferredFocus: false,
    })
    expect(result.current.getElementTarget(0)).toMatchObject({
      focusable: false,
      hasTVPreferredFocus: false,
    })
  })

  test('a compact non-touch gate roves play and expand in visual order', async () => {
    const { result } = await renderGate(2, false)
    await enterViaHost(result.current)

    const targets = [0, 1].map(index => result.current.getElementTarget(index))
    for (const [index, id] of [100, 101].entries()) await assignSlot(targets, index, id)

    const fresh = [0, 1].map(index => result.current.getElementTarget(index))
    expect(fresh[0]).toMatchObject({ nextFocusLeft: 101, nextFocusRight: 101 })
    expect(fresh[1]).toMatchObject({ nextFocusLeft: 100, nextFocusRight: 100 })
  })

  test('Down on the focused host enters the player and focuses the first control', async () => {
    const { result } = await renderGate()
    await focusHost(result.current)
    // The key-up of the press that landed focus is consumed once.
    await pressDownKey()
    expect(result.current.getElementTarget(0)).toMatchObject({ focusable: false })

    await pressDownKey()

    expect(result.current.hostTarget).toMatchObject({ focusable: true })
    expect(result.current.getElementTarget(0)).toMatchObject({
      focusable: true,
      hasTVPreferredFocus: true,
    })
    expect(result.current.getElementTarget(1)).toMatchObject({
      focusable: true,
      hasTVPreferredFocus: false,
    })
  })

  test('the landing key release stays consumed even when the key is held', async () => {
    const { result } = await renderGate()
    await focusHost(result.current)
    mockNow += 1000
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    expect(result.current.getElementTarget(0)).toMatchObject({ focusable: false })

    await pressDownKey()
    expect(result.current.getElementTarget(0)).toMatchObject({ focusable: true })
  })

  test('a longDown release of the landing key does not enter', async () => {
    const { result } = await renderGate()
    await focusHost(result.current)
    mockNow += 1000
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'longDown' })

    expect(result.current.getElementTarget(0)).toMatchObject({ focusable: false })

    await pressDownKey()
    expect(result.current.getElementTarget(0)).toMatchObject({ focusable: true })
  })

  test('a lone key-down event does not enter the player', async () => {
    const { result } = await renderGate()
    await focusHost(result.current)

    await fireTVEvent({ eventKeyAction: ACTION_DOWN, eventType: 'down' })

    expect(result.current.hostTarget).toMatchObject({ focusable: true })
    expect(result.current.getElementTarget(0)).toMatchObject({ focusable: false })
  })

  test('Down does not enter while the pill host is not focused', async () => {
    const { result } = await renderGate()

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    expect(result.current.getElementTarget(0)).toMatchObject({ focusable: false })
  })

  test('Up while entered exits back to the pill host', async () => {
    const { result } = await renderGate()
    await enterViaHost(result.current)

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })

    expect(result.current.hostTarget).toMatchObject({ focusable: true })
    expect(result.current.getElementTarget(0)).toMatchObject({ focusable: false })
  })

  test('a Down after exiting back to the host enters immediately', async () => {
    const { result } = await renderGate()
    await enterViaHost(result.current)
    // Native Up key-down lands focus on the host while still entered.
    await focusHost(result.current)
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })

    await pressDownKey()

    expect(result.current.getElementTarget(0)).toMatchObject({ focusable: true })
  })

  test('Up before entry is ignored', async () => {
    const { result } = await renderGate()

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })

    expect(result.current.hostTarget).toMatchObject({ focusable: true })
  })

  test('wires explicit Left/Right routes across mounted controls and wraps the ends', async () => {
    const { result } = await renderGate()
    await enterViaHost(result.current)

    const targets = [0, 1, 2].map(index => result.current.getElementTarget(index))
    for (const [index, id] of [100, 101, 102].entries()) await assignSlot(targets, index, id)

    const fresh = [0, 1, 2].map(index => result.current.getElementTarget(index))

    expect(fresh[0]).toMatchObject({ nextFocusLeft: 102, nextFocusRight: 101 })
    expect(fresh[1]).toMatchObject({ nextFocusLeft: 100, nextFocusRight: 102 })
    expect(fresh[2]).toMatchObject({ nextFocusLeft: 101, nextFocusRight: 100 })
  })

  test('falls back to the self tag when the wrapped opposite control is not mounted', async () => {
    const { result } = await renderGate()
    await enterViaHost(result.current)
    const entryTarget = result.current.getElementTarget(0)
    await assignSlot([entryTarget], 0, 100)

    expect(result.current.getElementTarget(0)).toMatchObject({
      nextFocusLeft: 100,
      nextFocusRight: 100,
    })
  })

  test('a focused control becomes the roved element and drops the entry request', async () => {
    const { result } = await renderGate()
    await enterViaHost(result.current)

    const stopPropagation = jest.fn()
    await act(async () => {
      result.current.getElementTarget(1)?.onFocus?.({ stopPropagation } as never)
    })

    expect(stopPropagation).toHaveBeenCalledTimes(1)
    expect(result.current.getElementTarget(0)?.hasTVPreferredFocus).toBe(false)
  })

  test('requests native focus for the entered control and restores it on exit', async () => {
    const { result } = await renderGate()
    const hostNode = { id: 999 } as unknown as ViewInstance
    await act(async () => {
      result.current.hostRef(hostNode)
    })
    const entryTarget = result.current.getElementTarget(0)
    await assignSlot([entryTarget], 0, 100)

    await enterViaHost(result.current)

    expect(mockRequestNativeFocus).toHaveBeenLastCalledWith(expect.objectContaining({ id: 100 }))

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })

    expect(mockRequestNativeFocus).toHaveBeenLastCalledWith(hostNode)
  })

  test('ignores focus bubbling to the host once the player is entered', async () => {
    const { result } = await renderGate()
    const hostNode = { id: 999 } as unknown as ViewInstance
    await act(async () => {
      result.current.hostRef(hostNode)
    })
    await enterViaHost(result.current)

    await act(async () => {
      result.current.hostTarget?.onFocus?.({ nativeEvent: { target: 123 } } as never)
    })

    // A bubbling child focus must not flip the roving state back to the pill.
    expect(result.current.getElementTarget(0)).toMatchObject({ focusable: true })
    expect(result.current.hostTarget).toMatchObject({ focusable: true })
  })

  test('marks covered targets non-focusable and clears the entry for the next collapse', async () => {
    const { rerender, result } = await renderGate()
    await enterViaHost(result.current)
    expect(result.current.getElementTarget(0)).toMatchObject({ focusable: true })
    const focusCalls = mockRequestNativeFocus.mock.calls.length

    await act(async () => {
      rerender({ elementCount: ELEMENT_COUNT, isCovered: true })
    })

    // The permanently mounted pill must leave the native focus chain under the
    // sheet, without stealing focus back to its covered host.
    expect(result.current.hostTarget).toEqual({ focusable: false })
    expect(result.current.getElementTarget(0)).toEqual({ focusable: false })
    expect(mockRequestNativeFocus).toHaveBeenCalledTimes(focusCalls)

    await act(async () => {
      rerender({ elementCount: ELEMENT_COUNT, isCovered: false })
    })

    // Uncovered again: the roving entry is cleared, so the host is the only
    // entry target exactly as on a fresh mount.
    expect(result.current.hostTarget).toMatchObject({ focusable: true })
    expect(result.current.getElementTarget(0)).toMatchObject({ focusable: false })
  })
})
