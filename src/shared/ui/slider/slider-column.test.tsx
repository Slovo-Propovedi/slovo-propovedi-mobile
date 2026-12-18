import { Platform } from 'react-native'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { type SliderItemRefGetter } from './lib/sliderFocus.types'
import { SliderColumn } from './slider-column'
import { type SliderItemsElement, SliderItemSize } from './slider-item/slider-item.types'

// The tabIndex decision lives in SliderColumn; its pressable host consumes the
// prop on web, so the test records what each slide receives at the boundary.
const mockSliderItem = jest.fn()

jest.mock('./slider-item/slider-item', () => ({
  SliderItem: (props: { itemRef?: unknown; onSlideFocus?: () => void; tabIndex?: number }) => {
    mockSliderItem(props)

    return null
  },
}))

const column: SliderItemsElement<{ id: number }>[] = [
  { artwork: null, data: { id: 1 } },
  { artwork: null, data: { id: 2 } },
]

const renderColumn = (
  columnStartIndex: number,
  getItemRef?: SliderItemRefGetter,
  onFocusColumn?: (columnIndex: number) => void,
  columnIndex = 0,
) =>
  renderWithProviders(
    <SliderColumn
      column={column}
      cardWidth={100}
      cellWidth={100}
      getItemRef={getItemRef}
      columnIndex={columnIndex}
      onFocusColumn={onFocusColumn}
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

  test('keeps the slides out of the tab order — section headers are the tab stops', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')

    await renderColumn(0)

    expect(receivedTabIndexes()).toEqual([-1, -1])
  })

  test('keeps the slides of later columns out of the tab order', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')

    await renderColumn(2)

    expect(receivedTabIndexes()).toEqual([-1, -1])
  })

  test('threads the roving tab stop getter and the focus recorder when given', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    const getItemTabIndex = (index: number) => (index === 3 ? (0 as const) : (-1 as const))
    const onItemFocus = jest.fn()

    await renderWithProviders(
      <SliderColumn
        column={column}
        cardWidth={100}
        cellWidth={100}
        columnIndex={2}
        columnStartIndex={2}
        onItemFocus={onItemFocus}
        itemsSize={SliderItemSize.Small}
        getItemTabIndex={getItemTabIndex}
      />,
    )

    expect(receivedTabIndexes()).toEqual([-1, 0])
    const focusCallbacks = mockSliderItem.mock.calls.map(([props]) => props.onItemFocus)
    focusCallbacks[1]?.()
    expect(onItemFocus).toHaveBeenCalledWith(3)
  })

  test('leaves the native tab semantics untouched', async () => {
    await renderColumn(0)

    expect(receivedTabIndexes()).toEqual([undefined, undefined])
  })

  test('threads a per-slide registration callback by global index', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    const getItemRef = jest.fn<() => void, []>(() => jest.fn())

    await renderColumn(2, getItemRef)

    expect(getItemRef).toHaveBeenCalledWith(2)
    expect(getItemRef).toHaveBeenCalledWith(3)
    const receivedRefs = mockSliderItem.mock.calls.map(([props]) => props.itemRef)
    expect(receivedRefs.every(ref => typeof ref === 'function')).toBe(true)
  })
})

describe('<SliderColumn/> D-pad focus scroll', () => {
  beforeEach(() => {
    mockSliderItem.mockClear()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('binds every slide focus to its column index, not the item start', async () => {
    const onFocusColumn = jest.fn()

    await renderColumn(4, undefined, onFocusColumn, 2)

    const receivedFocus = mockSliderItem.mock.calls.map(([props]) => props.onSlideFocus)
    receivedFocus.forEach(onSlideFocus => onSlideFocus?.())

    expect(onFocusColumn).toHaveBeenCalledTimes(2)
    expect(onFocusColumn).toHaveBeenCalledWith(2)
  })

  test('leaves the slides without a focus scroll when the hook is off', async () => {
    await renderColumn(0)

    const receivedFocus = mockSliderItem.mock.calls.map(([props]) => props.onSlideFocus)

    expect(receivedFocus.every(onSlideFocus => onSlideFocus === undefined)).toBe(true)
  })

  test('binds each slide focus gate to its global ordinal', async () => {
    const handleFocus = jest.fn()
    const handleBlur = jest.fn()
    const getEntryRef = jest.fn<() => void, [number]>(() => jest.fn())
    const entryFocus = { getEntryRef, handleBlur, handleFocus, handleScroll: jest.fn() }
    const accept = jest.fn()

    await renderWithProviders(
      <SliderColumn
        column={column}
        cardWidth={100}
        cellWidth={100}
        columnIndex={2}
        columnStartIndex={4}
        entryFocus={entryFocus}
        itemsSize={SliderItemSize.Small}
      />,
    )

    expect(getEntryRef).toHaveBeenCalledWith(4)
    expect(getEntryRef).toHaveBeenCalledWith(5)

    const gates = mockSliderItem.mock.calls.map(([props]) => props.focusGate)
    expect(gates.every(gate => gate !== undefined)).toBe(true)

    gates[1]?.onFocus(accept)
    expect(handleFocus).toHaveBeenCalledWith(5, accept)

    gates[0]?.onBlur()
    expect(handleBlur).toHaveBeenCalledTimes(1)
  })
})
