import { act, render, screen } from '@testing-library/react-native'
import { StyleSheet, type ViewStyle } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { type AnimatedStyle, type SharedValue, useSharedValue } from 'react-native-reanimated'
import { type AudioPlayerData } from 'entities/sermon'
import { getMorphArtworkFrame, type MorphRect } from '../../lib/getMorphPoses'
import { ExpandStagingContext } from './expandStagingContext'
import { MorphArtworkLayer } from './MorphArtworkLayer'
import { type MorphFallbackSlots } from './morphFallbackSlots'

const mockCoverImageProps: Array<Record<string, unknown>> = []

jest.mock('shared/ui', () => ({
  CoverImage: (props: Record<string, unknown>) => {
    mockCoverImageProps.push(props)

    return null
  },
}))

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
const COVER_PRIMARY = '#445566'
const COVER_FADE_OPACITY = 0.7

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
  scrollY: SharedValue<number>
}

const stateRef: { current: MorphLayerState | null } = { current: null }

const readState = (): MorphLayerState | null => stateRef.current

const Harness = ({
  backgroundColor,
  clipped,
  clipTop,
  coverStyle,
  onReady,
  restingProgress = 0,
  stagingProgress,
}: {
  backgroundColor?: string
  clipped?: boolean
  clipTop?: number
  coverStyle?: AnimatedStyle<ViewStyle>
  onReady: (state: MorphLayerState) => void
  restingProgress?: number
  stagingProgress?: SharedValue<number>
}) => {
  const progress = useSharedValue(0)
  const cover = useSharedValue<MorphRect>(COVER)
  const list = useSharedValue<MorphRect>(LIST)
  const scrollY = useSharedValue(0)

  onReady({ cover, list, progress, scrollY })

  const layer = (
    <MorphArtworkLayer
      audio={AUDIO}
      blurhash={null}
      listRect={list}
      scrollY={scrollY}
      clipTop={clipTop}
      clipped={clipped}
      coverRect={cover}
      fallback={FALLBACK}
      progress={progress}
      coverStyle={coverStyle}
      restingProgress={restingProgress}
      backgroundColor={backgroundColor}
    />
  )

  return stagingProgress ? (
    <ExpandStagingContext.Provider
      value={{
        artworkStart: { scale: 0.25, translateX: -140, translateY: -200 },
        isSettled: false,
        progress: stagingProgress,
        reducedMotion: false,
      }}
    >
      {layer}
    </ExpandStagingContext.Provider>
  ) : (
    layer
  )
}

const renderLayer = async (
  props: {
    backgroundColor?: string
    clipped?: boolean
    clipTop?: number
    coverStyle?: AnimatedStyle<ViewStyle>
    restingProgress?: number
    stagingProgress?: SharedValue<number>
  } = {},
) => {
  worklets.length = 0
  stateRef.current = null
  mockCoverImageProps.length = 0

  await render(
    <Harness
      {...props}
      onReady={state => {
        stateRef.current = state
      }}
    />,
  )

  const state = readState()
  const worklet = worklets[0]

  if (!state || !worklet) throw new Error('morph layer state was not exposed')

  return { ...state, worklet }
}

beforeEach(() => {
  jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((worklet: () => ArtworkStyle) => {
    worklets.push(worklet)

    return {}
  }) as unknown as typeof Reanimated.useAnimatedStyle)
})

afterEach(() => {
  jest.restoreAllMocks()
})

describe('<MorphArtworkLayer>', () => {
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

  test('clips the artwork under the panel edge in list mode', async () => {
    const { worklet } = await renderLayer({ clipped: true, clipTop: 64 })

    // Geometry is re-based onto the clip window so the square keeps its place.
    expect(worklet()).toEqual({ height: 320, left: 40, top: 76, width: 320 })

    const layer = screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.borderRadius !== undefined,
    )[0]
    const clipStyle = StyleSheet.flatten(layer?.parent?.props.style)

    expect(clipStyle).toEqual(expect.objectContaining({ overflow: 'hidden', top: 64 }))
  })

  test('scales and translates the artwork from the mini slot into the cover slot on expand', async () => {
    const stagingProgress = { value: 0 } as unknown as SharedValue<number>
    const { worklet } = await renderLayer({ stagingProgress })

    expect(worklet()).toEqual({
      height: 320,
      left: 40,
      top: 140,
      transform: [{ translateX: -140 }, { translateY: -200 }, { scale: 0.25 }],
      width: 320,
    } as unknown as ArtworkStyle)

    stagingProgress.value = 1

    const landed = worklet() as unknown as {
      height: number
      left: number
      top: number
      transform: Array<Record<string, number>>
      width: number
    }

    expect(landed.height).toBe(320)
    expect(landed.left).toBe(40)
    expect(landed.top).toBe(140)
    expect(landed.width).toBe(320)
    expect(landed.transform).toEqual([{ translateX: 0 }, { translateY: 0 }, { scale: 1 }])
  })

  test('keeps the wrapper anchored on the clip edge so toggling the clip never shifts the frame', async () => {
    const findLayer = () =>
      screen.root?.queryAll(
        node => StyleSheet.flatten(node.props.style)?.borderRadius !== undefined,
      )[0]
    const view = await render(<Harness clipped clipTop={64} onReady={() => undefined} />)
    const layer = findLayer()

    expect(StyleSheet.flatten(layer?.parent?.props.style)).toEqual(
      expect.objectContaining({ overflow: 'hidden', top: 64 }),
    )

    await view.rerender(<Harness clipTop={64} onReady={() => undefined} />)

    const wrapperStyle = StyleSheet.flatten(findLayer()?.parent?.props.style)

    expect(findLayer()).toBe(layer)
    expect(wrapperStyle).toEqual(expect.objectContaining({ overflow: 'visible', top: 64 }))
  })

  test('rides the frozen list offset only while the list side is the morph target', async () => {
    const { progress, scrollY, worklet } = await renderLayer({ clipped: true, clipTop: 64 })

    // Close-from-scrolled: the list stayed at 40px when the morph started, so the
    // artwork starts on the scrolled compact slot, then converges to the cover.
    scrollY.value = 40
    progress.value = 1
    expect(worklet()).toEqual({ height: 64, left: 16, top: -24, width: 64 })

    progress.value = 0
    expect(worklet()).toEqual({ height: 320, left: 40, top: 76, width: 320 })
  })
})

describe('<MorphArtworkLayer> mount stability', () => {
  const findLayer = () =>
    screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.borderRadius !== undefined,
    )[0]
  const noop = () => undefined

  test('keeps the same artwork view when the panel clip turns on and off', async () => {
    const view = await render(<Harness clipTop={64} onReady={noop} />)
    const first = findLayer()

    expect(first).toBeTruthy()

    await view.rerender(<Harness onReady={noop} />)
    const second = findLayer()

    expect(second).toBe(first)
  })

  test('keeps an open wrapper in cover mode so the tree shape never switches', async () => {
    await renderLayer()

    const layer = findLayer()
    const wrapperStyle = StyleSheet.flatten(layer?.parent?.props.style)

    expect(wrapperStyle).toEqual(expect.objectContaining({ overflow: 'visible', top: 0 }))
  })

  test('stays transparent until its cover displays when mounted at the list anchor', async () => {
    await renderLayer({ clipped: true, clipTop: 64, restingProgress: 1 })

    const wrapperStyle = () => StyleSheet.flatten(findLayer()?.parent?.props.style)

    expect(wrapperStyle()?.opacity).toBe(0)

    const onDisplay = mockCoverImageProps.at(-1)?.onDisplay as (() => void) | undefined

    await act(async () => {
      onDisplay?.()
    })

    expect(wrapperStyle()?.opacity).not.toBe(0)
  })

  test('stays transparent until its cover settles with a load error', async () => {
    await renderLayer({ clipped: true, clipTop: 64, restingProgress: 1 })

    const wrapperStyle = () => StyleSheet.flatten(findLayer()?.parent?.props.style)

    expect(wrapperStyle()?.opacity).toBe(0)

    const onError = mockCoverImageProps.at(-1)?.onError as (() => void) | undefined

    await act(async () => {
      onError?.()
    })

    expect(wrapperStyle()?.opacity).not.toBe(0)
  })

  test('shows its cover immediately when mounted at the cover rest', async () => {
    await renderLayer()

    expect(StyleSheet.flatten(findLayer()?.parent?.props.style)?.opacity).not.toBe(0)
  })

  test('commits the resting frame as a static style so a native relayout keeps the square', async () => {
    await renderLayer()

    const committed = StyleSheet.flatten(findLayer()?.props.style)

    expect(committed).toEqual(
      expect.objectContaining(getMorphArtworkFrame(FALLBACK.cover, FALLBACK.list, 0, 0, 0)),
    )
  })

  test('commits the list rest frame from the resting progress, not the live shared value', async () => {
    await renderLayer({ clipTop: 64, restingProgress: 1 })

    const committed = StyleSheet.flatten(findLayer()?.props.style)

    expect(committed).toEqual(
      expect.objectContaining(getMorphArtworkFrame(FALLBACK.cover, FALLBACK.list, 1, 64, 0)),
    )
  })

  test('never reads a shared value during render', async () => {
    const reads: string[] = []
    const guarded = <T,>(name: string, initial: T): SharedValue<T> => {
      let current = initial

      return {
        get value() {
          reads.push(name)

          return current
        },
        set value(next: T) {
          current = next
        },
      } as unknown as SharedValue<T>
    }

    await render(
      <MorphArtworkLayer
        clipTop={64}
        audio={AUDIO}
        blurhash={null}
        fallback={FALLBACK}
        restingProgress={1}
        scrollY={guarded('scrollY', 0)}
        progress={guarded('progress', 0)}
        listRect={guarded('listRect', LIST)}
        coverRect={guarded('coverRect', COVER)}
      />,
    )

    expect(reads).toEqual([])
  })
})

describe('<MorphArtworkLayer> first-commit paint', () => {
  test('decodes the blurhash at the square aspect on the first commit', async () => {
    await renderLayer()

    expect(mockCoverImageProps.at(-1)).toEqual(
      expect.objectContaining({
        allowDownscaling: false,
        aspectRatio: 1,
        eager: true,
        transition: 0,
      }),
    )
  })

  test('paints the cover palette instead of the theme skeleton background', async () => {
    await renderLayer({ backgroundColor: COVER_PRIMARY })

    const style = StyleSheet.flatten(mockCoverImageProps.at(-1)?.style as ViewStyle)

    expect(style?.backgroundColor).toBe(COVER_PRIMARY)
  })
})

describe('<MorphArtworkLayer> opacity composition', () => {
  test('stacks the collapse fade on the artwork root', async () => {
    const coverStyle = { opacity: COVER_FADE_OPACITY } as unknown as AnimatedStyle<ViewStyle>

    await renderLayer({ coverStyle })

    const layer = screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.borderRadius !== undefined,
    )[0]
    const layerStyle = layer?.props.style

    expect(Array.isArray(layerStyle) && layerStyle.includes(coverStyle)).toBe(true)
  })
})
