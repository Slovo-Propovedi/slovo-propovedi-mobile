import { render } from '@testing-library/react-native'
import { Text } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { useCollapseHideStyles } from './useOpacityStyles'

const COVER_HIDE_Q = 0.2
const HEADER_HIDE_Q = 0.6
// Collapse depth window over which each group fades once its threshold is crossed.
const FADE_Q = 0.1

type StyleWorklet = () => { opacity: number }

const worklets: StyleWorklet[] = []
const progressRef: { current: null | SharedValue<number> } = { current: null }

const Harness = ({ onProgress }: { onProgress: (progress: SharedValue<number>) => void }) => {
  const progress = useSharedValue(1)
  onProgress(progress)
  useCollapseHideStyles(progress, {
    coverHideQ: COVER_HIDE_Q,
    headerHideQ: HEADER_HIDE_Q,
  })

  return <Text>harness</Text>
}

const renderWorklets = async () => {
  worklets.length = 0
  progressRef.current = null

  await render(
    <Harness
      onProgress={progress => {
        progressRef.current = progress
      }}
    />,
  )

  const progress = progressRef.current
  if (!progress) throw new Error('progress was not exposed')
  if (worklets.length < 2) throw new Error('both group styles were not registered')

  // The hook registers the cover style first and the header style second.
  return { coverWorklet: worklets[0], headerWorklet: worklets[1], progress }
}

// Progress is the inverse of collapse depth: `progress = 1 - q`.
const opacityAtQ = (worklet: StyleWorklet, progress: SharedValue<number>, q: number) => {
  progress.value = 1 - q

  return worklet().opacity
}

describe('useCollapseHideStyles', () => {
  beforeEach(() => {
    jest
      .spyOn(Reanimated, 'useAnimatedStyle')
      .mockImplementation(((worklet: StyleWorklet) =>
        worklets.push(worklet)) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('keeps both groups opaque at fullscreen', async () => {
    const { coverWorklet, headerWorklet, progress } = await renderWorklets()

    expect(opacityAtQ(coverWorklet, progress, 0)).toBe(1)
    expect(opacityAtQ(headerWorklet, progress, 0)).toBe(1)
  })

  test('fades the cover over 0.1 of collapse depth once its threshold is crossed', async () => {
    const { coverWorklet, progress } = await renderWorklets()

    expect(opacityAtQ(coverWorklet, progress, COVER_HIDE_Q)).toBe(1)
    expect(opacityAtQ(coverWorklet, progress, COVER_HIDE_Q + FADE_Q / 2)).toBeCloseTo(0.5, 5)
    expect(opacityAtQ(coverWorklet, progress, COVER_HIDE_Q + FADE_Q)).toBe(0)
  })

  test('hides the cover while the header is still visible', async () => {
    const { coverWorklet, headerWorklet, progress } = await renderWorklets()

    expect(opacityAtQ(coverWorklet, progress, COVER_HIDE_Q + FADE_Q)).toBe(0)
    expect(opacityAtQ(headerWorklet, progress, COVER_HIDE_Q + FADE_Q)).toBe(1)
  })

  test('hides the header over 0.1 of collapse depth once its threshold is crossed', async () => {
    const { headerWorklet, progress } = await renderWorklets()

    expect(opacityAtQ(headerWorklet, progress, HEADER_HIDE_Q)).toBe(1)
    expect(opacityAtQ(headerWorklet, progress, HEADER_HIDE_Q + FADE_Q / 2)).toBeCloseTo(0.5, 5)
    expect(opacityAtQ(headerWorklet, progress, HEADER_HIDE_Q + FADE_Q)).toBe(0)
  })

  test('clamps both groups hidden at fully collapsed', async () => {
    const { coverWorklet, headerWorklet, progress } = await renderWorklets()

    expect(opacityAtQ(coverWorklet, progress, 1)).toBe(0)
    expect(opacityAtQ(headerWorklet, progress, 1)).toBe(0)
  })
})
