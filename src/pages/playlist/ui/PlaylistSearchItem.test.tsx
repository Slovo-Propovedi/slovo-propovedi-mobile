import { StyleSheet } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { renderWithProviders } from 'shared/mocks'
import { SLIDER_REST_INSET } from 'shared/ui'
import { INDENTS } from 'shared/ui/theme'
import { SEARCH_PILL_HEIGHT } from '../lib/searchPillStretch'
import { PlaylistSearchItem } from './PlaylistSearchItem'

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn(),
}))

const shared = (value: number) => ({ value }) as unknown as SharedValue<number>
// Fractions the device actually reports for a MIUI status bar + native header.
const HEADER_HEIGHT = 90.1818
const TOP_GAP = INDENTS.low
const FULL_HEIGHT = HEADER_HEIGHT + TOP_GAP + SEARCH_PILL_HEIGHT

const renderItem = (
  overrides: {
    isPinned?: boolean
    isVisible?: boolean
    revealHeight?: number
    scrollY?: number
  } = {},
) =>
  renderWithProviders(
    <PlaylistSearchItem
      headerHeight={HEADER_HEIGHT}
      isPinned={overrides.isPinned ?? false}
      isVisible={overrides.isVisible ?? false}
      scrollY={shared(overrides.scrollY ?? 0)}
      revealHeight={shared(overrides.revealHeight ?? 0)}
    />,
  )

const getHostStyle = async (overrides: Parameters<typeof renderItem>[0]) => {
  const { container } = await renderItem(overrides)
  const hosts = container.queryAll(
    node => node.props.pointerEvents !== undefined && node.props['aria-hidden'] !== undefined,
  )
  if (hosts.length !== 1) throw new Error(`expected one pill host, got ${hosts.length}`)

  return StyleSheet.flatten(hosts[0].props.style)
}

const getClipStyle = async (overrides: Parameters<typeof renderItem>[0]) => {
  const { container } = await renderItem(overrides)
  const clips = container.queryAll(node => {
    const style = StyleSheet.flatten(node.props.style)

    return (
      style?.position === 'absolute' &&
      style?.overflow === 'hidden' &&
      style?.top === HEADER_HEIGHT + TOP_GAP
    )
  })
  if (clips.length !== 1) throw new Error(`expected one pill clip, got ${clips.length}`)

  return StyleSheet.flatten(clips[0].props.style)
}

describe('<PlaylistSearchItem>', () => {
  test('collapsed and retracted at rest: zero net footprint, no touches', async () => {
    const { container } = await renderItem()

    const hosts = container.queryAll(node => node.props['aria-hidden'] === true)

    expect(hosts).toHaveLength(1)
    expect(hosts[0].props.pointerEvents).toBe('none')
    const style = StyleSheet.flatten(hosts[0].props.style)
    expect(style.height + style.marginBottom).toBe(0)
  })

  test('renders the growing pill at the animated reveal height, still visual-only', async () => {
    const host = await getHostStyle({ revealHeight: SEARCH_PILL_HEIGHT / 2 })
    const clip = await getClipStyle({ revealHeight: SEARCH_PILL_HEIGHT / 2 })

    expect(clip.height).toBe(SEARCH_PILL_HEIGHT / 2)
    expect(host.height + host.marginBottom).toBe(0)
  })

  test('the pill shape fills the animated height instead of staying full-size', async () => {
    const { container } = await renderItem({ revealHeight: SEARCH_PILL_HEIGHT / 2 })

    const shapes = container.queryAll(
      node => StyleSheet.flatten(node.props.style)?.height === '100%',
    )
    expect(shapes).toHaveLength(1)
  })

  test('revealed host lets taps through its empty band, the field stays tappable', async () => {
    const { container } = await renderItem({ isVisible: true, revealHeight: SEARCH_PILL_HEIGHT })

    const hosts = container.queryAll(node => node.props['aria-hidden'] === false)

    expect(hosts).toHaveLength(1)
    expect(hosts[0].props.pointerEvents).toBe('box-none')
  })

  test('revealed host always reserves the full header-gap-pill height', async () => {
    const style = await getHostStyle({ isVisible: true, revealHeight: SEARCH_PILL_HEIGHT })

    expect(style.height).toBe(FULL_HEIGHT)
  })

  test('the pill contributes no flow height: the cover never shifts', async () => {
    // The host keeps its full height but compensates it with an equal negative
    // bottom margin, so the hero starts on the same line in every reveal state.
    for (const revealHeight of [0, SEARCH_PILL_HEIGHT / 2, SEARCH_PILL_HEIGHT]) {
      const hidden = await getHostStyle({ revealHeight })
      const revealed = await getHostStyle({ isVisible: true, revealHeight })

      expect(hidden.height + (hidden.marginBottom ?? 0)).toBe(0)
      expect(revealed.height + revealed.marginBottom).toBe(0)
    }
  })

  test('the revealed pill paints above the cover', async () => {
    const style = await getHostStyle({ isVisible: true, revealHeight: SEARCH_PILL_HEIGHT })

    expect(style.zIndex).toBe(2)
  })

  test('the pill grows down from its final anchor below the islands', async () => {
    const partial = await getClipStyle({ revealHeight: SEARCH_PILL_HEIGHT / 2 })
    const full = await getClipStyle({ isVisible: true, revealHeight: SEARCH_PILL_HEIGHT })

    expect(partial.top).toBe(HEADER_HEIGHT + TOP_GAP)
    expect(full.top).toBe(HEADER_HEIGHT + TOP_GAP)
    expect(full.height).toBe(SEARCH_PILL_HEIGHT)
  })

  test('spans the content gutters', async () => {
    const style = await getHostStyle({ isVisible: true, revealHeight: SEARCH_PILL_HEIGHT })

    expect(style.marginHorizontal).toBe(SLIDER_REST_INSET)
  })

  test('pins by compensating the list scroll offset while the query is active', async () => {
    const pinned = await getHostStyle({ isPinned: true, isVisible: true, scrollY: 120 })
    const unpinned = await getHostStyle({ isPinned: false, isVisible: true, scrollY: 120 })

    expect(pinned.transform).toEqual([{ translateY: 120 }])
    expect(unpinned.transform).toEqual([{ translateY: 0 }])
  })
})
