import { type ViewInstance } from 'react-native'
import { type SliderDpadChain, type SliderDpadShape } from './sliderDpadChain.types'
import { getSliderCardDpadRoutes, getSliderHeaderDpadRoutes } from './sliderDpadRoutes'

interface SliderSpec {
  itemCount: number
  rows?: number
}

const HEADER_TAG = (sliderIndex: number) => 10000 + sliderIndex
const CARD_TAG = (sliderIndex: number, ordinal: number) => sliderIndex * 100 + ordinal + 1

const makeChain = (specs: SliderSpec[]): SliderDpadChain => {
  const shapes = new Map<number, SliderDpadShape>()
  const headers = new Map<number, number>()
  const cards = new Map<string, number>()
  specs.forEach((spec, sliderIndex) => {
    const rows = spec.rows ?? 1
    shapes.set(sliderIndex, { itemCount: spec.itemCount, rows })
    headers.set(sliderIndex, HEADER_TAG(sliderIndex))
    for (let ordinal = 0; ordinal < spec.itemCount; ordinal += 1)
      cards.set(`${sliderIndex}:${ordinal}`, CARD_TAG(sliderIndex, ordinal))
  })
  const noopRef = () => () => {}
  const sorted = (direction: 'next' | 'prev', sliderIndex: number) => {
    const keys = [...shapes.keys()].filter(index =>
      direction === 'next' ? index > sliderIndex : index < sliderIndex,
    )
    keys.sort((a, b) => (direction === 'next' ? a - b : b - a))

    return keys[0]
  }

  const firstKey = (keys: Iterable<number>, edge: 'first' | 'last') => {
    let result: number | undefined
    for (const key of keys)
      if (result === undefined) result = key
      else if (edge === 'first' && key < result) result = key
      else if (edge === 'last' && key > result) result = key

    return result
  }

  return {
    getCardRef: noopRef,
    getCardTag: (s, o) => cards.get(`${s}:${o}`),
    getFirstCardTag: s => cards.get(`${s}:0`),
    getFirstHeaderNode: () => null as unknown as ViewInstance,
    getFirstHeaderTag: () => {
      const first = firstKey(headers.keys(), 'first')

      return first === undefined ? undefined : headers.get(first)
    },
    getHeaderRef: () => () => {},
    getHeaderTag: s => headers.get(s),
    getLastCardTag: s => {
      const shape = shapes.get(s)

      return shape === undefined ? undefined : cards.get(`${s}:${shape.itemCount - 1}`)
    },
    getLastHeaderTag: () => {
      const last = firstKey(headers.keys(), 'last')

      return last === undefined ? undefined : headers.get(last)
    },
    getLastSliderLastCardTag: () => {
      const last = firstKey(shapes.keys(), 'last')
      if (last === undefined) return undefined
      const shape = shapes.get(last)

      return shape === undefined ? undefined : cards.get(`${last}:${shape.itemCount - 1}`)
    },
    getNextHeaderTag: s => {
      const next = sorted('next', s)

      return next === undefined ? undefined : headers.get(next)
    },
    getPrevLastCardTag: s => {
      const prev = sorted('prev', s)
      if (prev === undefined) return undefined
      const shape = shapes.get(prev)

      return shape === undefined ? undefined : cards.get(`${prev}:${shape.itemCount - 1}`)
    },
    registerShape: () => () => {},
  }
}

describe('slider D-pad adjacency routes', () => {
  test('walks every boundary across all sliders in both directions without skipping a header', () => {
    const chain = makeChain([{ itemCount: 3 }, { itemCount: 1 }, { itemCount: 2 }])
    const sliderCount = 3
    const headerTag = (sliderIndex: number) => HEADER_TAG(sliderIndex)
    const cardTag = (sliderIndex: number, ordinal: number) => CARD_TAG(sliderIndex, ordinal)
    const cardRoutes = (sliderIndex: number, ordinal: number) =>
      getSliderCardDpadRoutes({
        chain,
        globalIndex: ordinal,
        grid: {
          columnCount: Math.ceil((sliderIndex === 0 ? 3 : sliderIndex === 1 ? 1 : 2) / 1),
          itemCount: sliderIndex === 0 ? 3 : sliderIndex === 1 ? 1 : 2,
          rows: 1,
        },
        sliderIndex,
      })
    const headerRoutes = (sliderIndex: number) => getSliderHeaderDpadRoutes({ chain, sliderIndex })

    for (let sliderIndex = 0; sliderIndex < sliderCount; sliderIndex += 1) {
      const itemCount = sliderIndex === 0 ? 3 : sliderIndex === 1 ? 1 : 2
      const lastOrdinal = itemCount - 1

      // header Down → its own first card; first card Up → its own header
      expect(headerRoutes(sliderIndex).nextFocusDown).toBe(cardTag(sliderIndex, 0))
      expect(cardRoutes(sliderIndex, 0).nextFocusUp).toBe(headerTag(sliderIndex))

      // last card Down → the adjacent next header; the last slider wraps to
      // the first slider's header.
      expect(cardRoutes(sliderIndex, lastOrdinal).nextFocusDown).toBe(
        sliderIndex + 1 < sliderCount ? headerTag(sliderIndex + 1) : headerTag(0),
      )

      // header Up → the previous slider's last card; the first slider wraps to
      // the last slider's last card.
      expect(headerRoutes(sliderIndex).nextFocusUp).toBe(
        sliderIndex === 0
          ? cardTag(sliderCount - 1, 1)
          : cardTag(sliderIndex - 1, sliderIndex === 1 ? 2 : 0),
      )

      // Left/Right wrap within this slider's own cards, never crossing sliders.
      const firstCard = cardRoutes(sliderIndex, 0)
      const lastCard = cardRoutes(sliderIndex, lastOrdinal)
      expect(firstCard.nextFocusLeft).toBe(cardTag(sliderIndex, lastOrdinal))
      expect(lastCard.nextFocusRight).toBe(cardTag(sliderIndex, 0))
      expect(headerRoutes(sliderIndex).nextFocusLeft).toBe(headerTag(sliderIndex))
      expect(headerRoutes(sliderIndex).nextFocusRight).toBe(headerTag(sliderIndex))
    }
  })

  test('keeps the mounted-fallback clamp at the outer boundaries', () => {
    const base = makeChain([{ itemCount: 2 }, { itemCount: 2 }])
    const missingLastCard: SliderDpadChain = {
      ...base,
      getLastHeaderTag: () => undefined,
      getLastSliderLastCardTag: () => undefined,
    }
    expect(getSliderHeaderDpadRoutes({ chain: missingLastCard, sliderIndex: 0 }).nextFocusUp).toBe(
      HEADER_TAG(0),
    )
    const missingFirstHeader: SliderDpadChain = { ...base, getFirstHeaderTag: () => undefined }
    expect(
      getSliderCardDpadRoutes({
        chain: missingFirstHeader,
        globalIndex: 1,
        grid: { columnCount: 2, itemCount: 2, rows: 1 },
        sliderIndex: 1,
      }).nextFocusDown,
    ).toBe(CARD_TAG(1, 1))
  })

  test('wraps Left/Right inside a multi-row card grid without crossing sliders', () => {
    const chain = makeChain([
      { itemCount: 4, rows: 2 },
      { itemCount: 2, rows: 1 },
    ])
    const grid = { columnCount: 2, itemCount: 4, rows: 2 }
    const routes = (ordinal: number) =>
      getSliderCardDpadRoutes({ chain, globalIndex: ordinal, grid, sliderIndex: 0 })

    // Column 0 holds items 0 (bottom) and 1 (top); column 1 holds 2 and 3.
    expect(routes(0).nextFocusLeft).toBe(CARD_TAG(0, 2))
    expect(routes(0).nextFocusRight).toBe(CARD_TAG(0, 2))
    expect(routes(2).nextFocusLeft).toBe(CARD_TAG(0, 0))
    expect(routes(2).nextFocusRight).toBe(CARD_TAG(0, 0))
    expect(routes(3).nextFocusLeft).toBe(CARD_TAG(0, 1))
    expect(routes(3).nextFocusRight).toBe(CARD_TAG(0, 1))
  })

  test('falls back to a self-clamp when the wrap target card is not mounted', () => {
    const base = makeChain([{ itemCount: 2 }])
    const grid = { columnCount: 2, itemCount: 2, rows: 1 }
    const missingLastCard: SliderDpadChain = {
      ...base,
      getCardTag: (sliderIndex, ordinal) =>
        ordinal === 1 ? undefined : base.getCardTag(sliderIndex, ordinal),
    }
    expect(
      getSliderCardDpadRoutes({ chain: missingLastCard, globalIndex: 0, grid, sliderIndex: 0 })
        .nextFocusLeft,
    ).toBe(CARD_TAG(0, 0))
    const missingFirstCard: SliderDpadChain = {
      ...base,
      getCardTag: (sliderIndex, ordinal) =>
        ordinal === 0 ? undefined : base.getCardTag(sliderIndex, ordinal),
    }
    expect(
      getSliderCardDpadRoutes({ chain: missingFirstCard, globalIndex: 1, grid, sliderIndex: 0 })
        .nextFocusRight,
    ).toBe(CARD_TAG(0, 1))
  })

  test('keeps vertical moves inside a multi-row column and clamps non-extreme cards', () => {
    const chain = makeChain([{ itemCount: 4, rows: 2 }])
    const grid = { columnCount: 2, itemCount: 4, rows: 2 }
    const routes = (ordinal: number) =>
      getSliderCardDpadRoutes({ chain, globalIndex: ordinal, grid, sliderIndex: 0 })

    // rows=2: column 0 holds items 0 (bottom) and 1 (top).
    expect(routes(0).nextFocusUp).toBe(CARD_TAG(0, 1))
    expect(routes(1).nextFocusDown).toBe(CARD_TAG(0, 0))
    expect(routes(1).nextFocusUp).toBe(CARD_TAG(0, 1))
    expect(routes(0).nextFocusDown).toBe(CARD_TAG(0, 0))
    // The top of the first column does not own the header boundary (only index 0 does).
    expect(routes(1).nextFocusUp).not.toBe(HEADER_TAG(0))
    // Column 1 holds items 2 (bottom) and 3 (top).
    expect(routes(2).nextFocusDown).toBe(CARD_TAG(0, 2))
    expect(routes(3).nextFocusUp).toBe(CARD_TAG(0, 3))
    expect(routes(3).nextFocusDown).toBe(CARD_TAG(0, 2))
  })
})
