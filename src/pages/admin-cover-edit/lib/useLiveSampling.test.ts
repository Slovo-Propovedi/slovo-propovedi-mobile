import { act } from '@testing-library/react-native'
import { makeMutable } from 'react-native-reanimated'
import { renderHookWithProviders } from 'shared/mocks'
import { useLiveSampling } from './useLiveSampling'

// 2×1 source: left pixel red, right pixel blue.
const buffer = {
  data: Uint8Array.from([255, 0, 0, 255, 0, 0, 255, 255]),
  height: 1,
  sourceHeight: 1,
  sourceWidth: 2,
  width: 2,
}

describe('useLiveSampling', () => {
  test('reports the live buffer color and refines it on release', async () => {
    const color = makeMutable('#000000')
    const onColorChange = jest.fn()
    const sample = jest.fn().mockResolvedValue('#abcdef')
    const { result } = await renderHookWithProviders(() =>
      useLiveSampling({
        buffer,
        color,
        containerHeight: 1,
        containerWidth: 2,
        onColorChange,
        sample,
      }),
    )

    result.current.move(1.5, 0.5)
    expect(onColorChange).toHaveBeenLastCalledWith('#0000ff')

    await act(async () => {
      await result.current.finish()
    })

    expect(sample).toHaveBeenCalledWith({ x: 1, y: 0 })
    expect(color.value).toBe('#abcdef')
    expect(onColorChange).toHaveBeenLastCalledWith('#abcdef')
  })
})
