import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { isPlayerExpandedAtom } from 'entities/player'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { createKeyDownEvent } from 'shared/lib/testing/createKeyEvent'
import { installFakeDom } from 'shared/lib/testing/installFakeDom'
import { getSharedTestCtx, renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { playerFocusRequestAtom } from '../../model/playerFocusRequest'
import { queuePagerPageAtom, queuePagerProgressSv } from '../../model/queuePagerState'
import { showDetailsAtom } from '../../model/showDetailsAtom'
import { showMenuAtom } from '../../model/showMenuAtom'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { useCollapseCascade } from './useCollapseCascade'
import { useFullscreenContentHandlers } from './useFullscreenContentHandlers'
import { usePlayerKeyboardSeek } from './usePlayerKeyboardSeek'

jest.mock('entities/player', () => {
  const { atom } = jest.requireActual('@reatom/framework')

  return { isPlayerExpandedAtom: atom(false, 'mockIsPlayerExpandedAtom') }
})

const renderHandlers = async ({
  handleCollapse,
  isKeyboardFocus,
  onClose,
}: {
  handleCollapse: (onClose: () => void) => void
  isKeyboardFocus: boolean
  onClose: () => void
}) => {
  const ctx = createCtx()
  const result = await renderHookWithProviders(
    () => useFullscreenContentHandlers(handleCollapse, onClose, jest.fn(), jest.fn(), jest.fn()),
    { ctx },
  )
  await act(async () => {
    isKeyboardFocusAtom(result.ctx, isKeyboardFocus)
  })

  return result
}

test('the playlist toggle returns the pager to the queue before closing the queue', async () => {
  const ctx = createCtx()
  const setShowPlaylist = jest.fn()
  queuePagerPageAtom(ctx, 'history')
  queuePagerProgressSv.value = 1
  const { result } = await renderHookWithProviders(
    () => useFullscreenContentHandlers(jest.fn(), jest.fn(), jest.fn(), setShowPlaylist, jest.fn()),
    { ctx },
  )

  await act(async () => {
    result.current.handleBackToCover()
  })

  expect(ctx.get(queuePagerPageAtom)).toBe('queue')
  expect(queuePagerProgressSv.value).toBe(0)
  expect(setShowPlaylist).toHaveBeenCalledWith(false)
  queuePagerProgressSv.value = 0
})

describe('useFullscreenContentHandlers collapse focus request', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
    jest.restoreAllMocks()
  })

  test('requests the pill expand-chevron focus when a keyboard collapse closes the player', async () => {
    const onClose = jest.fn()
    const handleCollapse = jest.fn((close: () => void) => close())
    const { ctx, result } = await renderHandlers({
      handleCollapse,
      isKeyboardFocus: true,
      onClose,
    })

    await act(async () => {
      result.current.handleCollapsePress()
    })

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(ctx.get(playerFocusRequestAtom)).toBe('expand')
  })

  test('does not autofocus when a pointer collapse closes the player', async () => {
    const onClose = jest.fn()
    const handleCollapse = jest.fn((close: () => void) => close())
    const { ctx, result } = await renderHandlers({
      handleCollapse,
      isKeyboardFocus: false,
      onClose,
    })

    await act(async () => {
      result.current.handleCollapsePress()
    })

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(ctx.get(playerFocusRequestAtom)).toBeNull()
  })

  test('does not request focus when the cascade only closes an inner layer', async () => {
    const onClose = jest.fn()
    const handleCollapse = jest.fn()
    const { ctx, result } = await renderHandlers({
      handleCollapse,
      isKeyboardFocus: true,
      onClose,
    })

    await act(async () => {
      result.current.handleCollapsePress()
    })

    expect(onClose).not.toHaveBeenCalled()
    expect(ctx.get(playerFocusRequestAtom)).toBeNull()
  })
})

describe('fullscreen Escape cascade', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>
  let dom: ReturnType<typeof installFakeDom>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    dom = installFakeDom()
    isKeyboardFocusAtom(getSharedTestCtx(), false)
  })

  afterEach(() => {
    dom.restore()
    restorePlatform.restore()
    jest.restoreAllMocks()
  })

  const renderEscape = async () => {
    const ctx = getSharedTestCtx()
    const onClose = jest.fn()
    isKeyboardFocusAtom(ctx, true)
    playerFocusRequestAtom(ctx, null)
    isPlayerExpandedAtom(ctx, true)
    showDetailsAtom(ctx, false)
    showMenuAtom(ctx, false)
    showPlaylistAtom(ctx, false)
    const rendered = await renderHookWithProviders(
      () => {
        const { handleCollapse } = useCollapseCascade()
        const handlers = useFullscreenContentHandlers(
          handleCollapse,
          onClose,
          jest.fn(),
          jest.fn(),
          jest.fn(),
        )
        usePlayerKeyboardSeek({
          collapsePlayer: handlers.handleCollapsePress,
          startSeek: jest.fn(),
          stopSeek: jest.fn(),
          tapSeek: jest.fn(),
          togglePlay: jest.fn(),
        })

        return handlers
      },
      { ctx },
    )

    return { ...rendered, onClose }
  }

  const pressEscape = async () => {
    await act(async () => {
      dom.dispatchKeyDown(createKeyDownEvent('Escape'))
    })
  }

  test('plain player Escape closes it', async () => {
    const { ctx, onClose } = await renderEscape()

    await pressEscape()

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(ctx.get(playerFocusRequestAtom)).toBe('expand')
  })

  test('closes the open sermon menu first without the collapse focus request, then closes the player', async () => {
    const { ctx, onClose } = await renderEscape()
    await act(async () => {
      showMenuAtom(ctx, true)
    })

    await pressEscape()

    expect(ctx.get(showMenuAtom)).toBe(false)
    expect(onClose).not.toHaveBeenCalled()
    expect(ctx.get(playerFocusRequestAtom)).toBeNull()

    await pressEscape()

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(ctx.get(playerFocusRequestAtom)).toBe('expand')
  })

  test('closes the details overlay first, then the player, without bringing the queue back', async () => {
    const { ctx, onClose } = await renderEscape()
    await act(async () => {
      showDetailsAtom(ctx, true)
    })

    await pressEscape()

    expect(ctx.get(showDetailsAtom)).toBe(false)
    expect(ctx.get(showPlaylistAtom)).toBe(false)
    expect(onClose).not.toHaveBeenCalled()
    expect(ctx.get(playerFocusRequestAtom)).toBeNull()

    await pressEscape()

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(ctx.get(showPlaylistAtom)).toBe(false)
    expect(ctx.get(playerFocusRequestAtom)).toBe('expand')
  })

  test('closes the open queue on the first Escape and the player on the second', async () => {
    const { ctx, onClose } = await renderEscape()
    await act(async () => {
      showPlaylistAtom(ctx, true)
    })

    await pressEscape()

    expect(ctx.get(showPlaylistAtom)).toBe(false)
    expect(onClose).not.toHaveBeenCalled()
    expect(ctx.get(playerFocusRequestAtom)).toBeNull()

    await pressEscape()

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(ctx.get(playerFocusRequestAtom)).toBe('expand')
  })

  test('closes the menu, then the queue, then the player in layer order', async () => {
    const { ctx, onClose } = await renderEscape()
    await act(async () => {
      showMenuAtom(ctx, true)
      showPlaylistAtom(ctx, true)
    })

    await pressEscape()

    expect(ctx.get(showMenuAtom)).toBe(false)
    expect(ctx.get(showPlaylistAtom)).toBe(true)
    expect(onClose).not.toHaveBeenCalled()

    await pressEscape()

    expect(ctx.get(showPlaylistAtom)).toBe(false)
    expect(onClose).not.toHaveBeenCalled()

    await pressEscape()

    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
