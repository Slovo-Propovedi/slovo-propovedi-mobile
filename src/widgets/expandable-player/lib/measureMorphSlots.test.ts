import { type ViewInstance } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { type MorphRect } from './getMorphPoses'
import { measureMorphSlots } from './measureMorphSlots'

const makeShared = (rect: MorphRect) => ({ value: rect }) as unknown as SharedValue<MorphRect>

const makeNode = (rect: { height: number; width: number; x: number; y: number }) =>
  ({
    measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) =>
      callback(rect.x, rect.y, rect.width, rect.height),
  }) as unknown as ViewInstance

describe('measureMorphSlots', () => {
  test('rejects a transient zero-height middle area before it corrupts the slots', () => {
    const coverRect = makeShared({ left: 0, size: 0, top: 0 })
    const listRect = makeShared({ left: 0, size: 0, top: 0 })
    const travelY = { value: 0 }

    measureMorphSlots({
      containerRef: { current: makeNode({ height: 0, width: 350, x: 0, y: 0 }) },
      coverRect,
      coverRef: { current: makeNode({ height: 217, width: 217, x: 66, y: -108 }) },
      listRect,
      listRef: { current: null },
      originRef: { current: { x: 0, y: 0 } },
      travelY: travelY as unknown as SharedValue<number>,
    })

    expect(coverRect.value).toEqual({ left: 0, size: 0, top: 0 })
  })
})
