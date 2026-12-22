import { type ViewInstance } from 'react-native'
import { type SliderDpadChain, type SliderDpadShape } from './sliderDpadChain.types'

export interface SliderDpadChainStore {
  cardTags: Map<string, number>
  headerNodes: Map<number, ViewInstance>
  headerTags: Map<number, number>
  shapes: Map<number, SliderDpadShape>
}

export const cardKey = (sliderIndex: number, ordinal: number): string => `${sliderIndex}:${ordinal}`

const findEdgeIndex = (
  shapes: Map<number, SliderDpadShape>,
  sliderIndex: number,
  direction: 'next' | 'prev',
): number | undefined => {
  let edge: number | undefined
  for (const index of shapes.keys()) {
    if (direction === 'next' && index > sliderIndex)
      if (edge === undefined || index < edge) edge = index

    if (direction === 'prev' && index < sliderIndex)
      if (edge === undefined || index > edge) edge = index
  }

  return edge
}

const findExtremeKey = (keys: Iterable<number>, edge: 'first' | 'last'): number | undefined => {
  let result: number | undefined
  for (const key of keys)
    if (result === undefined) result = key
    else if (edge === 'first' && key < result) result = key
    else if (edge === 'last' && key > result) result = key

  return result
}

interface SliderDpadChainViewParams {
  getCardRef: SliderDpadChain['getCardRef']
  getHeaderRef: SliderDpadChain['getHeaderRef']
  registerShape: SliderDpadChain['registerShape']
  store: SliderDpadChainStore
}

// Builds chain getters over the live store so route lookups always read the
// current tags, sorted by the explicit slider index (never registration order).
export const createSliderDpadChainView = ({
  getCardRef,
  getHeaderRef,
  registerShape,
  store,
}: SliderDpadChainViewParams): SliderDpadChain => ({
  getCardRef,
  getCardTag: (sliderIndex, ordinal) => store.cardTags.get(cardKey(sliderIndex, ordinal)),
  getFirstCardTag: sliderIndex => store.cardTags.get(cardKey(sliderIndex, 0)),
  getFirstHeaderNode: () => {
    const first = findExtremeKey(store.headerTags.keys(), 'first')

    return first === undefined ? null : (store.headerNodes.get(first) ?? null)
  },
  getFirstHeaderTag: () => {
    const first = findExtremeKey(store.headerTags.keys(), 'first')

    return first === undefined ? undefined : store.headerTags.get(first)
  },
  getHeaderRef,
  getHeaderTag: sliderIndex => store.headerTags.get(sliderIndex),
  getLastCardTag: sliderIndex => {
    const shape = store.shapes.get(sliderIndex)
    if (shape === undefined) return undefined

    return store.cardTags.get(cardKey(sliderIndex, shape.itemCount - 1))
  },
  getLastHeaderTag: () => {
    const last = findExtremeKey(store.headerTags.keys(), 'last')

    return last === undefined ? undefined : store.headerTags.get(last)
  },
  getLastSliderLastCardTag: () => {
    const last = findExtremeKey(store.shapes.keys(), 'last')
    if (last === undefined) return undefined
    const shape = store.shapes.get(last)
    if (shape === undefined) return undefined

    return store.cardTags.get(cardKey(last, shape.itemCount - 1))
  },
  getNextHeaderTag: sliderIndex => {
    const next = findEdgeIndex(store.shapes, sliderIndex, 'next')

    return next === undefined ? undefined : store.headerTags.get(next)
  },
  getPrevLastCardTag: sliderIndex => {
    const prev = findEdgeIndex(store.shapes, sliderIndex, 'prev')
    if (prev === undefined) return undefined
    const shape = store.shapes.get(prev)
    if (shape === undefined) return undefined

    return store.cardTags.get(cardKey(prev, shape.itemCount - 1))
  },
  registerShape,
})
