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
    scrollY?: number
  } = {},
) =>
  renderWithProviders(
    <PlaylistSearchItem
      headerHeight={HEADER_HEIGHT}
      isPinned={overrides.isPinned ?? false}
      isVisible={overrides.isVisible ?? false}
      scrollY={shared(overrides.scrollY ?? 0)}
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
  test('collapsed and retracted at rest: zero footprint, no touches', async () => {
    const { container } = await renderItem()

    const hosts = container.queryAll(node => node.props['aria-hidden'] === true)

    expect(hosts).toHaveLength(1)
    expect(hosts[0].props.pointerEvents).toBe('none')
    expect(StyleSheet.flatten(hosts[0].props.style)).toMatchObject({ height: 0, marginBottom: 0 })
  })

  test('a pull below the reveal threshold cannot expose a sliver of the pill', async () => {
    // The clip is binary: a partial pull has no representation in the tree, so
    // the field is either clipped to exactly zero or shown at its full height.
    const host = await getHostStyle({ isVisible: false })
    const clip = await getClipStyle({ isVisible: false })

    expect(host.height).toBe(0)
    expect(clip.height).toBe(0)
  })

  test('revealed host lets taps through its empty band, the field stays tappable', async () => {
    const { container } = await renderItem({ isVisible: true })

    const hosts = container.queryAll(node => node.props['aria-hidden'] === false)

    expect(hosts).toHaveLength(1)
    expect(hosts[0].props.pointerEvents).toBe('box-none')
  })

  test('revealed host clears the native header, the gap and the pill in one step', async () => {
    const style = await getHostStyle({ isVisible: true })

    expect(style.height).toBe(FULL_HEIGHT)
  })

  test('the revealed pill contributes no flow height: the cover never shifts', async () => {
    // The host occupies its full height but compensates it with an equal
    // negative bottom margin, so the hero starts on the same line whether the
    // pill is hidden or revealed.
    const hidden = await getHostStyle({ isVisible: false })
    const revealed = await getHostStyle({ isVisible: true })

    expect(hidden.height + (hidden.marginBottom ?? 0)).toBe(0)
    expect(revealed.height + revealed.marginBottom).toBe(0)
  })

  test('the revealed pill paints above the cover', async () => {
    const style = await getHostStyle({ isVisible: true })

    expect(style.zIndex).toBe(2)
  })

  test('the field appears already fully open, anchored below the islands', async () => {
    const clip = await getClipStyle({ isVisible: true })

    expect(clip.top).toBe(HEADER_HEIGHT + TOP_GAP)
    expect(clip.height).toBe(SEARCH_PILL_HEIGHT)
  })

  test('spans the content gutters', async () => {
    const style = await getHostStyle({ isVisible: true })

    expect(style.marginHorizontal).toBe(SLIDER_REST_INSET)
  })

  test('pins by compensating the list scroll offset while the query is active', async () => {
    const pinned = await getHostStyle({ isPinned: true, isVisible: true, scrollY: 120 })
    const unpinned = await getHostStyle({ isPinned: false, isVisible: true, scrollY: 120 })

    expect(pinned.transform).toEqual([{ translateY: 120 }])
    expect(unpinned.transform).toEqual([{ translateY: 0 }])
  })
})
