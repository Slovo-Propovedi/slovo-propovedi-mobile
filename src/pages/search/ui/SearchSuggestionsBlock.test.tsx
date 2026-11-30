import { act, fireEvent, screen } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { distinctValuesAtom } from 'features/sermon-search/model-distinctValues'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { advanceMorphFrames } from 'shared/mocks/morphFrames'
import { SearchSuggestionsBlock } from './SearchSuggestionsBlock'

// The feature barrel pulls the playback hook (and expo-audio) into the graph;
// this block only reads the distinct-values atom, so keep the native module inert.
jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(),
  setAudioModeAsync: jest.fn(),
}))

jest.mock('expo-intent-launcher', () => ({
  ResultCode: { Success: 0 },
  startActivityAsync: jest.fn(),
}))

const SLOT_ID = 'search-suggestions-slot'
const MEASURE_ID = 'search-suggestions-measure'
const SUGGESTION = 'Иван Златоуст'
const SUGGESTION_HEIGHT = 120

const renderBlock = async (isVisible: boolean) => {
  const ctx = getSharedTestCtx()
  distinctValuesAtom(ctx, { artists: [SUGGESTION], books: [] })

  const buildElement = (visible: boolean) => (
    <SearchSuggestionsBlock query='иван' isVisible={visible} />
  )
  const result = await renderWithProviders(buildElement(isVisible), { ctx })

  return { ...result, buildElement }
}

const measureSlot = async () => {
  await fireEvent(screen.getByTestId(MEASURE_ID, { includeHiddenElements: true }), 'layout', {
    nativeEvent: { layout: { height: SUGGESTION_HEIGHT } },
  })
}

const getSlotHeight = () =>
  StyleSheet.flatten(screen.getByTestId(SLOT_ID, { includeHiddenElements: true }).props.style)
    ?.height

describe('<SearchSuggestionsBlock>', () => {
  test('keeps the collapsed content out of the accessibility tree', async () => {
    await renderBlock(false)
    await measureSlot()

    expect(getSlotHeight()).toBe(0)
    expect(screen.queryByText(SUGGESTION)).toBeNull()
  })

  test('expands to the measured content height when the field gains focus', async () => {
    const { buildElement, rerender } = await renderBlock(false)
    await measureSlot()

    await rerender(buildElement(true))
    await act(async () => {
      advanceMorphFrames()
    })
    await rerender(buildElement(true))

    expect(getSlotHeight()).toBe(SUGGESTION_HEIGHT)
    expect(screen.getByText(SUGGESTION)).toBeTruthy()
  })

  test('collapses by height on blur instead of unmounting the list', async () => {
    const { buildElement, rerender } = await renderBlock(true)
    await measureSlot()
    await act(async () => {
      advanceMorphFrames()
    })
    await rerender(buildElement(true))
    expect(getSlotHeight()).toBe(SUGGESTION_HEIGHT)

    await rerender(buildElement(false))

    // The first blur render still carries the expanded height: the collapse is
    // an animation, not a tree swap that would make the results jump.
    expect(getSlotHeight()).toBe(SUGGESTION_HEIGHT)

    await act(async () => {
      advanceMorphFrames()
    })
    await rerender(buildElement(false))

    expect(getSlotHeight()).toBe(0)
    // Still mounted, merely clipped and hidden from assistive tech.
    expect(screen.getByText(SUGGESTION, { includeHiddenElements: true })).toBeTruthy()
  })
})
