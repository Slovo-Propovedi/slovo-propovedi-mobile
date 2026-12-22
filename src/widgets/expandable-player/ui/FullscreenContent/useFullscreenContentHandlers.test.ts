import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import { renderHookWithProviders } from 'shared/mocks/renderWithProviders'
import { playerFocusRequestAtom } from '../../model/playerFocusRequest'
import { useFullscreenContentHandlers } from './useFullscreenContentHandlers'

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
