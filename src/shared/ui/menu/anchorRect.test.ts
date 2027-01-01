import { measureAnchorRect } from './anchorRect'

describe('measureAnchorRect', () => {
  test('reports the measured viewport rect', () => {
    const onMeasured = jest.fn()
    const ref = {
      current: {
        measureInWindow: (
          callback: (x: number, y: number, width: number, height: number) => void,
        ) => callback(10, 20, 30, 40),
      },
    }

    measureAnchorRect(ref, onMeasured)

    expect(onMeasured).toHaveBeenCalledWith({ height: 40, width: 30, x: 10, y: 20 })
  })

  test('reports nothing while the ref is empty', () => {
    const onMeasured = jest.fn()

    measureAnchorRect({ current: null }, onMeasured)

    expect(onMeasured).not.toHaveBeenCalled()
  })
})
