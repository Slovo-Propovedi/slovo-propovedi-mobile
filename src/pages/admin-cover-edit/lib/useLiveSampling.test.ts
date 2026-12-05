import { act } from '@testing-library/react-native'
import { makeMutable } from 'react-native-reanimated'
import { renderHookWithProviders } from 'shared/mocks'
import { useLiveSampling } from './useLiveSampling'

// 2×1 source: left pixel red, right pixel blue.
const buffer = {
  data: Uint8Array.from([255, 0, 0, 255, 0, 0, 255, 255]),
  height: 1,
  sourceHeight: 1,
  sourceLeft: 0,
  sourceTop: 0,
  sourceWidth: 2,
  width: 2,
}

// 4×1 source: red, green, blue, yellow.
const wideBuffer = {
  data: Uint8Array.from([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 0, 255]),
  height: 1,
  sourceHeight: 1,
  sourceLeft: 0,
  sourceTop: 0,
  sourceWidth: 4,
  width: 4,
}

const renderLiveSampling = async ({
  containerHeight = 1,
  containerWidth = 2,
  samplingBuffer = buffer,
}: {
  containerHeight?: number
  containerWidth?: number
  samplingBuffer?: typeof buffer
} = {}) => {
  const color = makeMutable('#000000')
  const onColorChange = jest.fn()
  const sample = jest.fn().mockResolvedValue('#abcdef')
  const { result } = await renderHookWithProviders(() =>
    useLiveSampling({
      buffer: samplingBuffer,
      color,
      containerHeight,
      containerWidth,
      onColorChange,
      sample,
    }),
  )

  return { color, onColorChange, result, sample }
}

describe('useLiveSampling', () => {
  test('reports the live buffer color and refines it on release', async () => {
    const { color, onColorChange, result, sample } = await renderLiveSampling()

    result.current.move(1.5, 0.5)
    expect(onColorChange).toHaveBeenLastCalledWith('#0000ff')

    await act(async () => {
      await result.current.finish()
    })

    expect(sample).toHaveBeenCalledWith({ x: 1, y: 0 })
    expect(color.value).toBe('#abcdef')
    expect(onColorChange).toHaveBeenLastCalledWith('#abcdef')
  })

  test('maps a zoomed touch back through the display scale', async () => {
    const { onColorChange, result } = await renderLiveSampling({
      containerWidth: 4,
      samplingBuffer: wideBuffer,
    })

    result.current.move(3.5, 0.5, 2)

    // At 2× the touch at 3.5 sits over the untransformed pixel at 2 (blue).
    expect(onColorChange).toHaveBeenLastCalledWith('#0000ff')
  })

  test('samples the old letterbox once zoom makes the image cover the screen', async () => {
    const square = {
      data: Uint8Array.from([255, 0, 0, 255]),
      height: 1,
      sourceHeight: 1,
      sourceLeft: 0,
      sourceTop: 0,
      sourceWidth: 1,
      width: 1,
    }
    // 1×1 source on a 200×100 screen rests in a 100×100 contain rect centred at
    // x 50..150, so x=10 sits on the letterbox at 1× but over the image at 2×.
    const { onColorChange, result } = await renderLiveSampling({
      containerHeight: 100,
      containerWidth: 200,
      samplingBuffer: square,
    })

    result.current.move(10, 50)
    expect(onColorChange).not.toHaveBeenCalled()

    result.current.move(10, 50, 2)
    expect(onColorChange).toHaveBeenLastCalledWith('#ff0000')
  })

  test('offsets a strip pixel into source coordinates before the precise crop', async () => {
    const strip = { ...buffer, sourceHeight: 1, sourceTop: 9 }
    const { result, sample } = await renderLiveSampling({
      containerHeight: 2,
      containerWidth: 2,
      samplingBuffer: strip,
    })

    result.current.move(1.5, 1)
    await act(async () => {
      await result.current.finish()
    })

    expect(sample).toHaveBeenCalledWith({ x: 1, y: 9 })
  })
})
