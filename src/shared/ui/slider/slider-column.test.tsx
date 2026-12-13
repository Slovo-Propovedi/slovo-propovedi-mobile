import { Platform } from 'react-native'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { SliderColumn } from './slider-column'
import { type SliderItemsElement, SliderItemSize } from './slider-item/slider-item.types'

// The tabIndex decision lives in SliderColumn; its pressable host consumes the
// prop on web, so the test records what each slide receives at the boundary.
const mockSliderItem = jest.fn()

jest.mock('./slider-item/slider-item', () => ({
  SliderItem: (props: { tabIndex?: number }) => {
    mockSliderItem(props)

    return null
  },
}))

const column: SliderItemsElement<{ id: number }>[] = [
  { artwork: null, data: { id: 1 } },
  { artwork: null, data: { id: 2 } },
]

const renderColumn = (columnStartIndex: number) =>
  renderWithProviders(
    <SliderColumn
      column={column}
      cardWidth={100}
      cellWidth={100}
      itemsSize={SliderItemSize.Small}
      columnStartIndex={columnStartIndex}
    />,
  )

const receivedTabIndexes = () => mockSliderItem.mock.calls.map(([props]) => props.tabIndex)

describe('<SliderColumn/> web tab order', () => {
  beforeEach(() => {
    mockSliderItem.mockClear()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('keeps only the first slide in the tab order', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')

    await renderColumn(0)

    expect(receivedTabIndexes()).toEqual([0, -1])
  })

  test('keeps the slides of later columns out of the tab order', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')

    await renderColumn(2)

    expect(receivedTabIndexes()).toEqual([-1, -1])
  })

  test('leaves the native tab semantics untouched', async () => {
    await renderColumn(0)

    expect(receivedTabIndexes()).toEqual([undefined, undefined])
  })
})
