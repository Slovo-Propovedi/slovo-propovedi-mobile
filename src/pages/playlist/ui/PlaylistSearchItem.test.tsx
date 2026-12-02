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

const renderItem = (
  overrides: {
    exposed?: number
    isPinned?: boolean
    isVisible?: boolean
    scrollY?: number
  } = {},
) =>
  renderWithProviders(
    <PlaylistSearchItem
      headerHeight={HEADER_HEIGHT}
      isPinned={overrides.isPinned ?? false}
      exposed={shared(overrides.exposed ?? 0)}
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
    expect(StyleSheet.flatten(hosts[0].props.style)).toMatchObject({ height: 0 })
  })

  test('revealed host lets taps through its empty band, the field stays tappable', async () => {
    const { container } = await renderItem({ exposed: SEARCH_PILL_HEIGHT, isVisible: true })

    const hosts = container.queryAll(node => node.props['aria-hidden'] === false)

    expect(hosts).toHaveLength(1)
    expect(hosts[0].props.pointerEvents).toBe('box-none')
  })

  test('revealed host clears the native header, the gap and the pill', async () => {
    const style = await getHostStyle({ exposed: SEARCH_PILL_HEIGHT, isVisible: true })

    expect(style.height).toBe(HEADER_HEIGHT + TOP_GAP + SEARCH_PILL_HEIGHT)
  })

  test('field top is anchored below the islands at every exposure', async () => {
    const full = await getClipStyle({ exposed: SEARCH_PILL_HEIGHT, isVisible: true })
    const partial = await getClipStyle({ exposed: 20 })

    expect(full.top).toBe(HEADER_HEIGHT + TOP_GAP)
    expect(partial.top).toBe(HEADER_HEIGHT + TOP_GAP)
    expect(full.height).toBe(SEARCH_PILL_HEIGHT)
    expect(partial.height).toBe(20)
  })

  test('spans the content gutters', async () => {
    const style = await getHostStyle({ exposed: SEARCH_PILL_HEIGHT, isVisible: true })

    expect(style.marginHorizontal).toBe(SLIDER_REST_INSET)
  })

  test('pins by compensating the list scroll offset while the query is active', async () => {
    const pinned = await getHostStyle({ exposed: SEARCH_PILL_HEIGHT, isPinned: true, scrollY: 120 })
    const unpinned = await getHostStyle({
      exposed: SEARCH_PILL_HEIGHT,
      isPinned: false,
      scrollY: 120,
    })

    expect(pinned.transform).toEqual([{ translateY: 120 }])
    expect(unpinned.transform).toEqual([{ translateY: 0 }])
  })
})
