const STUB_URI = 'data:image/png;base64,stub'

jest.mock('../../lib/blurhash/blurhashPreview', () => ({
  blurhashPreviewSize: jest.fn((_aspectRatio: null | number) => ({ height: 32, width: 48 })),
  blurhashToDataUri: jest.fn(() => STUB_URI),
}))

import { renderHook } from '@testing-library/react-native'
import { blurhashToDataUri } from '../../lib/blurhash/blurhashPreview'
import { getBlurhashPlaceholder } from './blurhashPlaceholder'
import { useBlurhashPlaceholder } from './useBlurhashPlaceholder'

const mockedDecode = blurhashToDataUri as jest.MockedFunction<typeof blurhashToDataUri>

describe('useBlurhashPlaceholder', () => {
  beforeEach(() => {
    mockedDecode.mockClear()
  })

  test('decodes an uncached hash synchronously during the first render', async () => {
    const { result } = await renderHook(() => useBlurhashPlaceholder('hook:miss', true, 1))

    expect(result.current).toBe(STUB_URI)
    expect(mockedDecode).toHaveBeenCalledTimes(1)
  })

  test('returns the cached placeholder without decoding again', async () => {
    getBlurhashPlaceholder('hook:hit', 1)
    mockedDecode.mockClear()

    const { result } = await renderHook(() => useBlurhashPlaceholder('hook:hit', true, 1))

    expect(result.current).toBe(STUB_URI)
    expect(mockedDecode).not.toHaveBeenCalled()
  })

  test('skips decoding while disabled and decodes once enabled', async () => {
    const { rerender, result } = await renderHook(
      ({ enabled }: { enabled: boolean }) => useBlurhashPlaceholder('hook:disabled', enabled, 1),
      { initialProps: { enabled: false } },
    )

    expect(result.current).toBeNull()
    expect(mockedDecode).not.toHaveBeenCalled()

    await rerender({ enabled: true })

    expect(result.current).toBe(STUB_URI)
    expect(mockedDecode).toHaveBeenCalledTimes(1)
  })
})
