import { renderHook } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import * as Reanimated from 'react-native-reanimated'
import { makeMutable } from 'react-native-reanimated'
import { getContainerTransformStyle } from '../../lib/getContainerTransformStyle'
import { type ExpandFlightGeometry, ExpandFlightProvider } from '../../model/expandFlightContext'
import { useExpandInverseScaleStyle } from './useExpandInverseScaleStyle'

type StyleWorklet = () => { transform: Array<Record<string, number>> }

const makeGeometry = (): ExpandFlightGeometry => ({
  barProgress: makeMutable(0),
  contentWidthShared: makeMutable(400),
  fontScaleShared: makeMutable(1),
  forceWide: false,
  fullScreenHeightShared: makeMutable(800),
  leftInsetShared: makeMutable(0),
  nonTouch: false,
  rightInsetShared: makeMutable(0),
  screenWidthShared: makeMutable(400),
  tabBarHeightShared: makeMutable(98),
  topInsetShared: makeMutable(0),
  wideBottomInsetShared: makeMutable(20),
})

const worklets: StyleWorklet[] = []

const wrapperFor = (geometry: ExpandFlightGeometry) => {
  const Wrapper = ({ children }: { children?: ReactNode }) => (
    <ExpandFlightProvider value={geometry}>{children}</ExpandFlightProvider>
  )
  return Wrapper
}

const renderInverseScale = async (progressValue: number, axes?: { x?: boolean; y?: boolean }) => {
  worklets.length = 0
  const geometry = makeGeometry()
  const progress = makeMutable(progressValue)

  await renderHook(() => useExpandInverseScaleStyle(progress, axes), {
    wrapper: wrapperFor(geometry),
  })
  const worklet = worklets.at(-1)
  if (!worklet) throw new Error('inverse scale worklet was not registered')

  return { geometry, progress, worklet }
}

describe('useExpandInverseScaleStyle', () => {
  beforeEach(() => {
    jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((worklet: StyleWorklet) => {
      worklets.push(worklet)
      return {}
    }) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('inverts both container axes per-frame on the transform model', async () => {
    const { geometry, worklet } = await renderInverseScale(0.5)
    const [, , { scaleX }, { scaleY }] = getContainerTransformStyle(0.5, geometry)
    const transform = worklet().transform ?? []

    expect(transform.find(entry => 'scaleX' in entry)?.scaleX).toBeCloseTo(1 / scaleX, 9)
    expect(transform.find(entry => 'scaleY' in entry)?.scaleY).toBeCloseTo(1 / scaleY, 9)
  })

  test('supports vertical-only compensation without an inverse-x entry', async () => {
    const { geometry, worklet } = await renderInverseScale(0.5, { x: false, y: true })
    const [, , , { scaleY }] = getContainerTransformStyle(0.5, geometry)
    const transform = worklet().transform ?? []

    expect(transform).toHaveLength(1)
    expect(transform[0].scaleY).toBeCloseTo(1 / scaleY, 9)
  })

  test('composes back to a unit scale with the container transform', async () => {
    const { geometry, progress, worklet } = await renderInverseScale(0.25)
    const [, , { scaleX }, { scaleY }] = getContainerTransformStyle(0.25, geometry)
    const transform = worklet().transform ?? []
    const inverseX = transform.find(entry => 'scaleX' in entry)?.scaleX ?? 1
    const inverseY = transform.find(entry => 'scaleY' in entry)?.scaleY ?? 1

    expect(scaleX * inverseX).toBeCloseTo(1, 9)
    expect(scaleY * inverseY).toBeCloseTo(1, 9)
    // Reading the live progress keeps the worklet driven by the shared value.
    progress.value = 1
    expect(worklet().transform).toEqual([{ scaleX: 1 }, { scaleY: 1 }])
  })
})
