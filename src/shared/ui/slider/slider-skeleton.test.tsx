import { screen } from '@testing-library/react-native'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { Slider } from './slider'

let mockIsTvPlatform = false

jest.mock('../../lib/tv/isTVPlatform', () => ({
  isTVPlatform: () => mockIsTvPlatform,
}))

const skeletonScrolls = () =>
  screen.root?.queryAll(
    (node): node is never =>
      node.props.horizontal === true && node.props.scrollEnabled !== undefined,
  ) ?? []

describe('<Slider.Skeleton>', () => {
  afterEach(() => {
    mockIsTvPlatform = false
  })

  test('keeps skeleton tiles out of the TV focus order', async () => {
    mockIsTvPlatform = true
    await renderWithProviders(<Slider.Skeleton />)

    const tiles = screen.getAllByTestId('slider-item')

    expect(tiles.length).toBeGreaterThan(0)
    for (const tile of tiles) expect(tile.props.focusable).toBe(false)
  })

  test('disables the decorative rows on TV so the ScrollView cannot take focus', async () => {
    mockIsTvPlatform = true
    await renderWithProviders(<Slider.Skeleton />)

    const scrolls = skeletonScrolls()

    expect(scrolls.length).toBeGreaterThan(0)
    for (const scroll of scrolls) expect(scroll.props.scrollEnabled).toBe(false)
  })

  test('keeps the rows scrollable outside TV', async () => {
    await renderWithProviders(<Slider.Skeleton />)

    const scrolls = skeletonScrolls()

    expect(scrolls.length).toBeGreaterThan(0)
    for (const scroll of scrolls) expect(scroll.props.scrollEnabled).not.toBe(false)
  })
})
