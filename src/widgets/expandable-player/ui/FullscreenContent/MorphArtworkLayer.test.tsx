import { render } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { type MorphRect } from '../../lib/getMorphPoses'
import { MorphArtworkLayer } from './MorphArtworkLayer'
import { type MorphFallbackSlots } from './morphFallbackSlots'

jest.mock('shared/ui', () => ({ CoverImage: () => null }))

interface ArtworkStyle {
  height: number
  left: number
  top: number
  width: number
}

const COVER: MorphRect = { left: 40, size: 320, top: 140 }
const LIST: MorphRect = { left: 16, size: 64, top: 80 }
const FALLBACK: MorphFallbackSlots = {
  cover: { left: 0, size: 200, top: 100 },
  list: { left: 16, size: 64, top: 64 },
}

const AUDIO: AudioPlayerData = {
  artist: 'Автор',
  artwork: null,
  audioUrl: 'https://example.com/audio.mp3',
  id: 'sermon-1',
  title: 'Тестовая проповедь',
}

const worklets: Array<() => ArtworkStyle> = []

interface MorphLayerState {
  cover: SharedValue<MorphRect>
  list: SharedValue<MorphRect>
  progress: SharedValue<number>
}

const stateRef: { current: MorphLayerState | null } = { current: null }

const readState = (): MorphLayerState | null => stateRef.current

const Harness = ({ onReady }: { onReady: (state: MorphLayerState) => void }) => {
  const progress = useSharedValue(0)
  const cover = useSharedValue<MorphRect>(COVER)
  const list = useSharedValue<MorphRect>(LIST)

  onReady({ cover, list, progress })

  return (
    <MorphArtworkLayer
      audio={AUDIO}
      blurhash={null}
      listRect={list}
      coverRect={cover}
      fallback={FALLBACK}
      progress={progress}
    />
  )
}

const renderLayer = async () => {
  worklets.length = 0
  stateRef.current = null

  await render(
    <Harness
      onReady={state => {
        stateRef.current = state
      }}
    />,
  )

  const state = readState()
  const worklet = worklets[0]

  if (!state || !worklet) throw new Error('morph layer state was not exposed')

  return { cover: state.cover, list: state.list, progress: state.progress, worklet }
}

describe('<MorphArtworkLayer>', () => {
  beforeEach(() => {
    jest
      .spyOn(Reanimated, 'useAnimatedStyle')
      .mockImplementation(((worklet: () => ArtworkStyle) =>
        worklets.push(worklet)) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('draws the cover square on the cover slot at the start of the morph', async () => {
    const { worklet } = await renderLayer()

    expect(worklet()).toEqual({ height: 320, left: 40, top: 140, width: 320 })
  })

  test('shrinks and travels to the compact slot with the shared progress', async () => {
    const { progress, worklet } = await renderLayer()

    progress.value = 0.35

    expect(worklet()).toEqual({ height: 192, left: 28, top: 110, width: 192 })
  })

  test('rests on the compact slot at the end of the morph', async () => {
    const { progress, worklet } = await renderLayer()

    progress.value = 1

    expect(worklet()).toEqual({ height: 64, left: 16, top: 80, width: 64 })
  })

  test('falls back to the static slots until both placeholders are measured', async () => {
    const { cover, list, worklet } = await renderLayer()

    cover.value = { left: 0, size: 0, top: 0 }
    list.value = { left: 0, size: 0, top: 0 }

    expect(worklet()).toEqual({ height: 200, left: 0, top: 100, width: 200 })
  })
})
