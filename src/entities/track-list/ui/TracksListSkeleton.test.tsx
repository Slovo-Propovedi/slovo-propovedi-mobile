import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { INDENTS } from 'shared/ui/theme'
import { TRACK_LIST_ITEM_SIZES } from './styles'
import { TracksListSkeleton } from './TracksListSkeleton'

jest.mock('./TracksListItemSkeleton', () => {
  const { View } = jest.requireActual('react-native')
  return {
    TracksListItemSkeleton: ({ rowGutter }: { rowGutter?: number }) => (
      <View
        testID='tracks-list-item-skeleton'
        style={
          // 12 = the row's inner padding folded into the full-bleed content inset.
          rowGutter === undefined ? undefined : { paddingHorizontal: rowGutter + 12 }
        }
      />
    ),
  }
})

const ROW_TEST_ID = 'tracks-list-item-skeleton'
const DIVIDER_HEIGHT = 1

describe('<TracksListSkeleton>', () => {
  test('renders six skeleton rows by default', async () => {
    const { getAllByTestId } = await renderWithProviders(<TracksListSkeleton />)

    expect(getAllByTestId(ROW_TEST_ID)).toHaveLength(6)
  })

  test('renders the requested number of rows', async () => {
    const { getAllByTestId } = await renderWithProviders(<TracksListSkeleton rowCount={3} />)

    expect(getAllByTestId(ROW_TEST_ID)).toHaveLength(3)
  })

  test('separates rows with the standard divider by default', async () => {
    const { container } = await renderWithProviders(<TracksListSkeleton rowCount={4} />)

    const dividers = container.queryAll(node => node.props.style?.height === DIVIDER_HEIGHT)

    expect(dividers).toHaveLength(3)
  })

  test('starts separators at the text column and runs them flush to the right edge', async () => {
    const { container } = await renderWithProviders(<TracksListSkeleton rowCount={2} />)

    const dividers = container.queryAll(node => node.props.style?.height === DIVIDER_HEIGHT)

    expect(dividers[0]).toHaveStyle({
      marginLeft: TRACK_LIST_ITEM_SIZES.textColumnLeftOffset,
      marginRight: 0,
    })
    // Row margin + row padding + cover + cover gap = 12 + 12 + 50 + 12.
    expect(TRACK_LIST_ITEM_SIZES.textColumnLeftOffset).toBe(
      INDENTS.middle * 3 + TRACK_LIST_ITEM_SIZES.albumArtSize,
    )
  })

  test('offsets rows and dividers to a wider row gutter', async () => {
    const { container, getAllByTestId } = await renderWithProviders(
      <TracksListSkeleton rowCount={2} rowGutter={24} />,
    )

    const dividers = container.queryAll(node => node.props.style?.height === DIVIDER_HEIGHT)

    // The wide gutter (24) shifts the text column from 86 to 98.
    expect(dividers[0]).toHaveStyle({ marginLeft: 98, marginRight: 0 })
    expect(getAllByTestId(ROW_TEST_ID)[0]).toHaveStyle({ paddingHorizontal: 24 + INDENTS.middle })
  })

  test('omits dividers when showDividers is false', async () => {
    const { container } = await renderWithProviders(
      <TracksListSkeleton rowCount={4} showDividers={false} />,
    )

    const dividers = container.queryAll(node => node.props.style?.height === DIVIDER_HEIGHT)

    expect(dividers).toHaveLength(0)
  })
})
