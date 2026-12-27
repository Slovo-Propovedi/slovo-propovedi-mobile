import {
  getContainerLocalPoseX,
  getContainerLocalPoseY,
  getContainerLocalScale,
} from './getContainerLocalPose'
import { getContainerTransformStyle } from './getContainerTransformStyle'

const CHANNELS = {
  barProgress: { value: 0 },
  contentWidthShared: { value: 400 },
  forceWide: false,
  fullScreenHeightShared: { value: 800 },
  screenWidthShared: { value: 400 },
  tabBarHeightShared: { value: 98 },
  topInsetShared: { value: 0 },
  wideBottomInsetShared: { value: 20 },
}
const PROGRESS_STEPS = [0, 0.25, 0.5, 0.75, 1]
const FRAME_LEFT = 120
const FRAME_TOP = 300
const SCREEN_X = 260
const SCREEN_Y = 410

const transformAt = (progress: number) => {
  const [{ translateX }, { translateY }, { scaleX }, { scaleY }] = getContainerTransformStyle(
    progress,
    CHANNELS,
  )
  return { scaleX, scaleY, translateX, translateY }
}

describe('container-local pose conversion', () => {
  test.each(PROGRESS_STEPS)('round-trips a screen X pose at p=%p', progress => {
    const { scaleX, translateX } = transformAt(progress)
    const poseX = getContainerLocalPoseX(SCREEN_X, translateX, scaleX, FRAME_LEFT)

    expect(translateX + scaleX * (FRAME_LEFT + poseX)).toBeCloseTo(SCREEN_X, 10)
  })

  test.each(PROGRESS_STEPS)('round-trips a screen Y pose at p=%p', progress => {
    const { scaleY, translateY } = transformAt(progress)
    const poseY = getContainerLocalPoseY(SCREEN_Y, translateY, scaleY, FRAME_TOP)

    expect(translateY + scaleY * (FRAME_TOP + poseY)).toBeCloseTo(SCREEN_Y, 10)
  })

  test('cover tuckY/pillShift screen offset round-trips through the Y helper', () => {
    const { scaleY, translateY } = transformAt(0.5)
    const screenTuckY = 96
    const frameTop = 120
    const poseY = getContainerLocalPoseY(translateY + screenTuckY, translateY, scaleY, frameTop)

    expect(translateY + scaleY * (frameTop + poseY) - translateY).toBeCloseTo(screenTuckY, 10)
  })

  test('title compensation matches the fullscreen slot offset on both axes', () => {
    const { scaleX, scaleY, translateX, translateY } = transformAt(0.5)
    const poseX = getContainerLocalPoseX(SCREEN_X, translateX, scaleX, FRAME_LEFT)
    const poseY = getContainerLocalPoseY(SCREEN_Y, translateY, scaleY, FRAME_TOP)

    expect(poseX).toBe((SCREEN_X - translateX) / scaleX - FRAME_LEFT)
    expect(poseY).toBe((SCREEN_Y - translateY) / scaleY - FRAME_TOP)
    expect(translateX + scaleX * (FRAME_LEFT + poseX)).toBeCloseTo(SCREEN_X, 10)
    expect(translateY + scaleY * (FRAME_TOP + poseY)).toBeCloseTo(SCREEN_Y, 10)
  })

  test('divides local scale by the axis scale so the visual scale is preserved', () => {
    const { scaleX, scaleY } = transformAt(0.5)
    const visualScale = 0.6
    const localScaleX = getContainerLocalScale(visualScale, scaleX)
    const localScaleY = getContainerLocalScale(visualScale, scaleY)

    expect(localScaleX * scaleX).toBeCloseTo(visualScale, 10)
    expect(localScaleY * scaleY).toBeCloseTo(visualScale, 10)
    expect(scaleX).not.toBeCloseTo(scaleY)
    expect(localScaleX).not.toBeCloseTo(localScaleY)
  })
})
