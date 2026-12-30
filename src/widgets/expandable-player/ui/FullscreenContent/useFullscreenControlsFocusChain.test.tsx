import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { useFocusTargetRegistration } from 'shared/lib/list-navigation'
import { getSharedTestCtx, renderHookWithProviders } from 'shared/mocks'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { useFullscreenControlsFocusChain } from './useFullscreenControlsFocusChain'

let mockIsTVPlatform = true
let mockIsWideLayout = false
const mockFindNodeHandle = jest.fn<null | number, [unknown]>(() => null)

jest.mock('shared/lib/tv', () => ({
  isTVPlatform: () => mockIsTVPlatform,
}))

jest.mock('shared/ui/layout', () => ({
  useIsWideLayout: () => mockIsWideLayout,
}))

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => mockFindNodeHandle(node),
}))

const SLOT_IDS = {
  addToPlaylist: 2,
  collapse: 12,
  duration: 4,
  favorite: 1,
  help: 11,
  menu: 10,
  next: 7,
  play: 6,
  playlist: 9,
  prev: 5,
  progressBar: 3,
  repeat: 8,
} as const

type Slot = keyof typeof SLOT_IDS

const attach = async (
  result: { current: ReturnType<typeof useFullscreenControlsFocusChain> },
  slot: Slot,
) => {
  const ref = result.current[slot]?.ref
  if (typeof ref !== 'function') throw new Error(`missing ref for ${slot}`)

  await act(async () => {
    ref({ testId: SLOT_IDS[slot] } as never)
  })
}

const links = (
  result: { current: ReturnType<typeof useFullscreenControlsFocusChain> },
  slot: Slot,
) => {
  const target = result.current[slot]

  return {
    down: target?.nextFocusDown,
    left: target?.nextFocusLeft,
    right: target?.nextFocusRight,
    up: target?.nextFocusUp,
  }
}

describe('useFullscreenControlsFocusChain', () => {
  beforeEach(() => {
    mockIsTVPlatform = true
    mockFindNodeHandle.mockReset()
    mockFindNodeHandle.mockImplementation(
      (node: unknown) => (node as { testId?: number } | null)?.testId ?? null,
    )
  })

  test('wires a strict vertical sequence from favorites through duration to actions', async () => {
    const { result } = await renderHookWithProviders(() => useFullscreenControlsFocusChain(true))
    for (const slot of Object.keys(SLOT_IDS) as Slot[]) await attach(result, slot)

    expect(links(result, 'favorite')).toMatchObject({ down: 3, right: 2, up: 12 })
    expect(links(result, 'addToPlaylist')).toMatchObject({ down: 3, left: 1, up: 11 })

    expect(links(result, 'collapse')).toMatchObject({ down: 1, left: 12, right: 11, up: 12 })
    expect(links(result, 'help')).toMatchObject({ down: 2, left: 12, right: 11, up: 11 })

    expect(links(result, 'progressBar')).toMatchObject({ down: 4, up: 1 })
    expect(links(result, 'duration')).toMatchObject({ down: 6, left: 4, right: 4, up: 3 })

    expect(links(result, 'prev')).toMatchObject({ down: 8, left: 5, right: 6, up: 4 })
    expect(links(result, 'play')).toMatchObject({ down: 9, left: 5, right: 7, up: 4 })
    expect(links(result, 'next')).toMatchObject({ down: 10, left: 6, right: 7, up: 4 })

    expect(links(result, 'repeat')).toMatchObject({ down: 8, left: 8, right: 9, up: 5 })
    expect(links(result, 'playlist')).toMatchObject({ down: 9, left: 8, right: 10, up: 6 })
    expect(links(result, 'menu')).toMatchObject({ down: 10, left: 9, right: 10, up: 7 })
  })

  test('stays inert while disabled', async () => {
    const { result } = await renderHookWithProviders(() => useFullscreenControlsFocusChain(false))

    expect(result.current.favorite).toBeUndefined()
    expect(result.current.play).toBeUndefined()
    expect(result.current.getNode('favorite')).toBeNull()
  })

  test('exposes a registered node to the owner for focus restore', async () => {
    const { result } = await renderHookWithProviders(() => useFullscreenControlsFocusChain(true))
    await attach(result, 'playlist')

    expect(result.current.getNode('playlist')).toMatchObject({ testId: 9 })
  })

  test('ignores nodes and skips findNodeHandle off TV', async () => {
    mockIsTVPlatform = false
    const { result } = await renderHookWithProviders(() => useFullscreenControlsFocusChain(true))

    await attach(result, 'playlist')

    expect(mockFindNodeHandle).not.toHaveBeenCalled()
    expect(result.current.getNode('playlist')).toBeNull()
  })
})

const PANEL_ENTRY_TAG = 55

const renderChainWithPanel = async () => {
  const { result } = await renderHookWithProviders(() => ({
    chain: useFullscreenControlsFocusChain(true),
    registerSheetList: useFocusTargetRegistration('sheetList'),
  }))
  for (const slot of Object.keys(SLOT_IDS) as Slot[]) {
    const ref = result.current.chain[slot]?.ref
    if (typeof ref !== 'function') throw new Error(`missing ref for ${slot}`)
    await act(async () => {
      ref({ testId: SLOT_IDS[slot] } as never)
    })
  }
  await act(async () => {
    result.current.registerSheetList({ testId: PANEL_ENTRY_TAG } as never)
  })

  return result
}

describe('useFullscreenControlsFocusChain on the wide queue panel', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    mockIsTVPlatform = true
    mockIsWideLayout = true
    showPlaylistAtom(getSharedTestCtx(), true)
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    mockFindNodeHandle.mockReset()
    mockFindNodeHandle.mockImplementation(
      (node: unknown) => (node as { testId?: number } | null)?.testId ?? null,
    )
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('routes the last actions stop Right/Down into the open queue panel', async () => {
    const result = await renderChainWithPanel()
    const chain = { current: result.current.chain }

    expect(links(chain, 'menu')).toMatchObject({
      down: PANEL_ENTRY_TAG,
      left: SLOT_IDS.playlist,
      right: PANEL_ENTRY_TAG,
      up: SLOT_IDS.next,
    })
    expect(links(chain, 'repeat')).toMatchObject({ right: SLOT_IDS.playlist })
    expect(links(chain, 'playlist')).toMatchObject({ right: SLOT_IDS.menu })
  })

  test('keeps the menu clamped while the queue panel is closed', async () => {
    showPlaylistAtom(getSharedTestCtx(), false)
    const result = await renderChainWithPanel()

    expect(links({ current: result.current.chain }, 'menu')).toMatchObject({
      down: SLOT_IDS.menu,
      right: SLOT_IDS.menu,
    })
  })

  test('keeps the narrow actions row clamped even with the queue open', async () => {
    mockIsWideLayout = false
    const result = await renderChainWithPanel()

    expect(links({ current: result.current.chain }, 'menu')).toMatchObject({
      down: SLOT_IDS.menu,
      right: SLOT_IDS.menu,
    })
  })
})
