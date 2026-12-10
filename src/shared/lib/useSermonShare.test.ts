import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import * as Clipboard from 'expo-clipboard'
import { renderHookWithProviders } from '../mocks/renderWithProviders'
import { toastAtom } from '../model/toast'
import { useSermonShare } from './sermonShare'

const mockShareLink = jest.fn()
const mockSetStringAsync = jest.mocked(Clipboard.setStringAsync)

jest.mock('expo-clipboard', () => ({
  setStringAsync: jest.fn(),
}))

jest.mock('./shareLink', () => ({
  shareLink: (...args: unknown[]) => mockShareLink(...args),
}))

const SERMON = { id: 'sermon-1', title: 'Проповедь' }
const COPIED_MESSAGE = 'Ссылка скопирована'
const SHARE_ERROR_MESSAGE = 'Не удалось поделиться. Попробуйте ещё раз'
const TOAST_DURATION_MS = 2000

const renderShare = async () => {
  const ctx = createCtx()
  const { result } = await renderHookWithProviders(() => useSermonShare(SERMON), { ctx })
  return { ctx, result }
}

describe('useSermonShare', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  afterEach(() => {
    jest.useRealTimers()
    jest.restoreAllMocks()
  })

  test('exposes the sermon share URL', async () => {
    const { result } = await renderShare()

    expect(result.current.shareUrl).toMatch(
      new RegExp(`^https://[^/]+/listen\\?sermon=${SERMON.id}$`),
    )
  })

  test('sendShareLink shares the title and URL and shows the copied toast', async () => {
    mockShareLink.mockResolvedValue('copied')
    const { ctx, result } = await renderShare()
    const expectedUrl = result.current.shareUrl

    jest.useFakeTimers()
    await act(async () => {
      await result.current.sendShareLink()
    })

    expect(mockShareLink).toHaveBeenCalledWith({
      text: `${SERMON.title} — ${expectedUrl}`,
      url: expectedUrl,
    })
    expect(ctx.get(toastAtom)).toBe(COPIED_MESSAGE)

    await act(async () => {
      jest.advanceTimersByTime(TOAST_DURATION_MS)
    })

    expect(ctx.get(toastAtom)).toBeNull()
  })

  test.each(['shared', 'dismissed'])('sendShareLink shows no toast on "%s"', async outcome => {
    mockShareLink.mockResolvedValue(outcome)
    const { ctx, result } = await renderShare()

    await act(async () => {
      await result.current.sendShareLink()
    })

    expect(ctx.get(toastAtom)).toBeNull()
  })

  test('sendShareLink shows the share-error toast when sharing fails', async () => {
    mockShareLink.mockResolvedValue('error')
    const { ctx, result } = await renderShare()

    jest.useFakeTimers()
    await act(async () => {
      await result.current.sendShareLink()
    })

    expect(ctx.get(toastAtom)).toBe(SHARE_ERROR_MESSAGE)
  })

  test('copyShareLink copies the title and URL and shows the copied toast', async () => {
    mockSetStringAsync.mockResolvedValue(true)
    const { ctx, result } = await renderShare()
    const expectedUrl = result.current.shareUrl

    jest.useFakeTimers()
    await act(async () => {
      await result.current.copyShareLink()
    })

    expect(mockSetStringAsync).toHaveBeenCalledWith(`${SERMON.title} — ${expectedUrl}`)
    expect(ctx.get(toastAtom)).toBe(COPIED_MESSAGE)
  })

  test('copyShareLink shows the share-error toast when the clipboard fails', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined)
    mockSetStringAsync.mockRejectedValue(new Error('copy failed'))
    const { ctx, result } = await renderShare()

    jest.useFakeTimers()
    await act(async () => {
      await result.current.copyShareLink()
    })

    expect(ctx.get(toastAtom)).toBe(SHARE_ERROR_MESSAGE)
  })
})
