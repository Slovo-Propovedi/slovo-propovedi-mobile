import { StyleSheet } from 'react-native'
import { type SharedValue } from 'react-native-reanimated'
import { renderWithProviders } from 'shared/mocks'
import { INDENTS } from 'shared/ui/theme'
import { SEARCH_PILL_HEIGHT } from '../lib/searchPillStretch'
import { PlaylistSearchItem } from './PlaylistSearchItem'

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn(),
}))

const shared = (value: number) => ({ value }) as unknown as SharedValue<number>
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

describe('<PlaylistSearchItem>', () => {
  test('collapsed and retracted at rest: zero footprint, no touches', async () => {
    const { container } = await renderItem()

    const hosts = container.queryAll(node => node.props['aria-hidden'] === true)

    expect(hosts).toHaveLength(1)
    expect(hosts[0].props.pointerEvents).toBe('none')
    expect(StyleSheet.flatten(hosts[0].props.style)).toMatchObject({ height: 0, paddingTop: 0 })
  })

  test('full reveal grows the flow by the pill plus its gap', async () => {
    const style = await getHostStyle({ exposed: SEARCH_PILL_HEIGHT, isVisible: true })

    expect(style.height).toBe(SEARCH_PILL_HEIGHT + TOP_GAP)
    expect(style.paddingTop).toBe(TOP_GAP)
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
