import { act } from '@testing-library/react-native'
import { Platform, type ViewInstance } from 'react-native'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { MINI_PILL_LANDING_GUARD_MS } from './miniPillEntry'
import { useMiniPillDpadGate } from './useMiniPillDpadGate'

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

const renderGate = (elementCount = ELEMENT_COUNT, enabled = true) =>
  renderHookWithProviders(
    (props: { elementCount: number; enabled: boolean }) =>
      useMiniPillDpadGate({ elementCount: props.elementCount, enabled: props.enabled }),
    { initialProps: { elementCount, enabled } },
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

const enterViaHost = async (gate: ReturnType<typeof useMiniPillDpadGate>) => {
  await act(async () => {
    gate.hostTarget?.onFocus?.()
  })
  mockNow += MINI_PILL_LANDING_GUARD_MS
  await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })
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

  test('Down on the focused host enters the player and focuses the first control', async () => {
    const { result } = await renderGate()
    await act(async () => {
      result.current.hostTarget?.onFocus?.()
    })
    // Landing guard: the key-up of the tap that just landed focus must not enter.
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })
    expect(result.current.getElementTarget(0)).toMatchObject({ focusable: false })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })
    mockNow += MINI_PILL_LANDING_GUARD_MS
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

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

  test('a lone key-down event does not enter the player', async () => {
    const { result } = await renderGate()
    await act(async () => {
      result.current.hostTarget?.onFocus?.()
    })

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

  test('Up before entry is ignored', async () => {
    const { result } = await renderGate()

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })

    expect(result.current.hostTarget).toMatchObject({ focusable: true })
  })

  test('wires explicit Left/Right routes across mounted controls and clamps the ends', async () => {
    mockNow = 1000
    const { result } = await renderGate()
    await act(async () => {
      result.current.hostTarget?.onFocus?.()
    })
    mockNow += MINI_PILL_LANDING_GUARD_MS
    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    const targets = [0, 1, 2].map(index => result.current.getElementTarget(index))
    for (const [index, id] of [100, 101, 102].entries()) await assignSlot(targets, index, id)

    const fresh = [0, 1, 2].map(index => result.current.getElementTarget(index))

    expect(fresh[0]).toMatchObject({ nextFocusLeft: 100, nextFocusRight: 101 })
    expect(fresh[1]).toMatchObject({ nextFocusLeft: 100, nextFocusRight: 102 })
    expect(fresh[2]).toMatchObject({ nextFocusLeft: 101, nextFocusRight: 102 })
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
})
