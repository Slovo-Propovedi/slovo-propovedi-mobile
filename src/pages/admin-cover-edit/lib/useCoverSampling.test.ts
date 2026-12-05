import { act } from '@testing-library/react-native'
import { renderHookWithProviders } from 'shared/mocks'
import { type SamplingBuffer } from './samplingBuffer'
import { samplingModeFor, useCoverSampling } from './useCoverSampling'

const buffer: SamplingBuffer = {
  data: Uint8Array.from([255, 0, 0, 255]),
  height: 1,
  sourceHeight: 1,
  sourceLeft: 0,
  sourceTop: 0,
  sourceWidth: 1,
  width: 1,
}

const renderSampling = async (prepare = jest.fn().mockResolvedValue(buffer)) => {
  const setColor = jest.fn()
  const { result } = await renderHookWithProviders(() => useCoverSampling({ prepare, setColor }))

  return { prepare, result, setColor }
}

describe('samplingModeFor', () => {
  test('samples the bottom color from the strip and the primary from the whole image', () => {
    expect(samplingModeFor('bottomColor')).toBe('strip')
    expect(samplingModeFor('primaryColor')).toBe('full')
  })
})

describe('useCoverSampling', () => {
  test('prepares the bottom strip for the bottom color row', async () => {
    const { prepare, result } = await renderSampling()

    await act(async () => {
      await result.current.toggle('bottomColor')
    })

    expect(prepare).toHaveBeenCalledWith('strip')
    expect(result.current.session?.field).toBe('bottomColor')
    expect(result.current.session?.mode).toBe('strip')
  })

  test('prepares the full image for the primary color row', async () => {
    const { prepare, result } = await renderSampling()

    await act(async () => {
      await result.current.toggle('primaryColor')
    })

    expect(prepare).toHaveBeenCalledWith('full')
    expect(result.current.session?.mode).toBe('full')
  })

  test('confirms the sampled color into the active row', async () => {
    const { result, setColor } = await renderSampling()

    await act(async () => {
      await result.current.toggle('bottomColor')
    })
    await act(async () => {
      result.current.confirm('#abcdef')
    })

    expect(setColor).toHaveBeenCalledWith('bottomColor', '#abcdef')
    expect(result.current.session).toBeNull()
  })

  test('marks only the row being prepared as busy', async () => {
    let resolvePrepare: (buffer: SamplingBuffer) => void = () => {}
    const prepare = jest.fn(
      () =>
        new Promise<SamplingBuffer>(resolve => {
          resolvePrepare = resolve
        }),
    )
    const { result } = await renderSampling(prepare)

    await act(async () => {
      void result.current.toggle('primaryColor')
    })

    expect(result.current.preparingField).toBe('primaryColor')

    await act(async () => {
      resolvePrepare(buffer)
      await Promise.resolve()
    })

    expect(result.current.preparingField).toBeNull()
    expect(result.current.session?.field).toBe('primaryColor')
  })
})
