import { render } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue, useSharedValue } from 'react-native-reanimated'
import { getListRowFade } from '../../lib/getListRowFade'
import { PlaylistInlineRow } from './PlaylistInlineRow'
import {
  PLAYLIST_INLINE_FADE_ZONE,
  PLAYLIST_INLINE_ROW_GUTTER,
  PLAYLIST_INLINE_ROW_STRIDE,
} from './PlaylistInlineView.styles'

const mockSheetRowProps: Array<{ rowGutter?: number }> = []

jest.mock('../PlaylistBottomSheet/PlaylistSheetRow', () => {
  const { createElement } = jest.requireActual('react')
  const { Text: MockText } = jest.requireActual('react-native')

  return {
    PlaylistSheetRow: (props: { rowGutter?: number; title: string }) => {
      mockSheetRowProps.push(props)

      return createElement(MockText, null, props.title)
    },
  }
})

const VIEWPORT = 600
// Rows 0..7 sit fully above the fade zone at zero scroll; row 8 straddles it.
const FADING_INDEX = 8
const ROW_OFFSET = PLAYLIST_INLINE_ROW_STRIDE * FADING_INDEX

// Scroll offsets that place row 8's bottom at known points of the fade band.
const SCROLL_INSIDE = 200
const SCROLL_HALF = 106
const SCROLL_EDGE = 66

interface FadeShared {
  scrollY: SharedValue<number>
  viewportHeight: SharedValue<number>
}

type FadeWorklet = () => { opacity: number }

const worklets: FadeWorklet[] = []
const sharedRef: { current: FadeShared | null } = { current: null }

// Reads through a call so TS does not narrow the property to the reset value
// assigned just above (the harness writes it from inside the render callback).
const readShared = (): FadeShared | null => sharedRef.current

const Harness = ({
  onShared,
  viewport,
}: {
  onShared: (shared: FadeShared) => void
  viewport: number
}) => {
  const scrollY = useSharedValue(0)
  const viewportHeight = useSharedValue(viewport)
  onShared({ scrollY, viewportHeight })

  return (
    <PlaylistInlineRow
      isAudioPlaying
      cacheTrigger={0}
      cover={undefined}
      scrollY={scrollY}
      onPress={jest.fn()}
      index={FADING_INDEX}
      currentAudioId='sermon-1'
      viewportHeight={viewportHeight}
      item={{
        id: 'sermon-1',
        sermon: {
          artist: 'Author',
          artwork: null,
          audioUrl: 'https://example.com/sermon.mp3',
          id: 'sermon-1',
          title: 'Sermon',
        },
        title: 'Sermon',
      }}
    />
  )
}

const renderRow = async (viewport = VIEWPORT) => {
  worklets.length = 0
  sharedRef.current = null

  await render(
    <Harness
      viewport={viewport}
      onShared={shared => {
        sharedRef.current = shared
      }}
    />,
  )

  const shared = readShared()
  const fadeWorklet = worklets[0]
  if (!shared) throw new Error('shared values were not exposed')
  if (!fadeWorklet) throw new Error('row fade worklet was not registered')

  return { fadeWorklet, shared }
}

describe('<PlaylistInlineRow> fade', () => {
  beforeEach(() => {
    mockSheetRowProps.length = 0
    jest
      .spyOn(Reanimated, 'useAnimatedStyle')
      .mockImplementation(((worklet: FadeWorklet) =>
        worklets.push(worklet)) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('keeps a row fully opaque while its bottom is above the fade zone', async () => {
    const { fadeWorklet, shared } = await renderRow()

    shared.scrollY.value = SCROLL_INSIDE

    expect(fadeWorklet().opacity).toBe(1)
  })

  test('fades a row to half alpha as its bottom crosses the zone midpoint', async () => {
    const { fadeWorklet, shared } = await renderRow()

    shared.scrollY.value = SCROLL_HALF

    expect(fadeWorklet().opacity).toBeCloseTo(0.5, 5)
  })

  test('hides the row once its bottom reaches or passes the list edge', async () => {
    const { fadeWorklet, shared } = await renderRow()

    shared.scrollY.value = SCROLL_EDGE
    expect(fadeWorklet().opacity).toBe(0)

    shared.scrollY.value = 0
    expect(fadeWorklet().opacity).toBe(0)
  })

  test('reads the live scroll value on every frame', async () => {
    const { fadeWorklet, shared } = await renderRow()

    shared.scrollY.value = SCROLL_INSIDE
    expect(fadeWorklet().opacity).toBe(1)

    shared.scrollY.value = SCROLL_HALF
    expect(fadeWorklet().opacity).toBeCloseTo(0.5, 5)
  })

  test('matches the pure fade geometry of the row offset and viewport', async () => {
    const { fadeWorklet, shared } = await renderRow()

    shared.scrollY.value = SCROLL_HALF

    expect(fadeWorklet().opacity).toBeCloseTo(
      getListRowFade(
        ROW_OFFSET,
        SCROLL_HALF,
        VIEWPORT,
        PLAYLIST_INLINE_FADE_ZONE,
        PLAYLIST_INLINE_ROW_STRIDE,
      ),
      5,
    )
  })

  test('stays opaque before the list viewport is measured', async () => {
    const { fadeWorklet, shared } = await renderRow(0)

    shared.scrollY.value = SCROLL_HALF

    expect(fadeWorklet().opacity).toBe(1)
  })
})

describe('<PlaylistInlineRow> gutter', () => {
  beforeEach(() => {
    mockSheetRowProps.length = 0
    jest
      .spyOn(Reanimated, 'useAnimatedStyle')
      .mockImplementation(((worklet: FadeWorklet) =>
        worklets.push(worklet)) as unknown as typeof Reanimated.useAnimatedStyle)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('cancels the default row margin so the cover lands on the shared gutter', async () => {
    await renderRow()

    expect(mockSheetRowProps[0]?.rowGutter).toBe(PLAYLIST_INLINE_ROW_GUTTER)
  })
})
