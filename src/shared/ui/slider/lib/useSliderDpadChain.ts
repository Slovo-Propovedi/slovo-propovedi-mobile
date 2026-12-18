import { useCallback, useMemo, useState } from 'react'
import { findNodeHandle, type ViewInstance } from 'react-native'
import { isDpadNavigationPlatform } from '../../../lib/tv/isDpadNavigationPlatform'
import {
  cardKey,
  createSliderDpadChainView,
  type SliderDpadChainStore,
} from './sliderDpadChain.lib'
import { type SliderDpadChain } from './sliderDpadChain.types'

interface SliderDpadChainState extends SliderDpadChainStore {
  cardRefs: Map<string, (node: null | ViewInstance) => void>
  headerRefs: Map<number, (node: null | ViewInstance) => void>
}

const createStore = (): SliderDpadChainState => ({
  cardRefs: new Map(),
  cardTags: new Map(),
  headerNodes: new Map(),
  headerRefs: new Map(),
  headerTags: new Map(),
  shapes: new Map(),
})

/**
 * D-pad adjacency registry of the listen sliders. Tags/nodes live in a stable
 * store; a version bump re-renders the gate provider when a registered tag
 * appears or disappears, so explicit nextFocus routes follow the mounted chain.
 */
export const useSliderDpadChain = (): SliderDpadChain => {
  const [store] = useState<SliderDpadChainState>(createStore)
  const [, setVersion] = useState(0)
  const bump = useCallback(() => setVersion(version => version + 1), [])

  const trackHeader = useCallback(
    (sliderIndex: number, node: null | ViewInstance) => {
      if (!isDpadNavigationPlatform()) return
      const tag = node === null ? null : findNodeHandle(node)
      const previous = store.headerTags.get(sliderIndex)
      if (typeof tag === 'number' && node !== null) {
        store.headerTags.set(sliderIndex, tag)
        store.headerNodes.set(sliderIndex, node)
      } else {
        store.headerTags.delete(sliderIndex)
        store.headerNodes.delete(sliderIndex)
      }
      if (previous !== (typeof tag === 'number' ? tag : undefined)) bump()
    },
    [bump, store],
  )

  const trackCard = useCallback(
    (sliderIndex: number, ordinal: number, node: null | ViewInstance) => {
      if (!isDpadNavigationPlatform()) return
      const key = cardKey(sliderIndex, ordinal)
      const tag = node === null ? null : findNodeHandle(node)
      const previous = store.cardTags.get(key)
      if (typeof tag === 'number') store.cardTags.set(key, tag)
      else store.cardTags.delete(key)
      if (previous !== (typeof tag === 'number' ? tag : undefined)) bump()
    },
    [bump, store],
  )

  const getHeaderRef = useCallback(
    (sliderIndex: number) => {
      const cached = store.headerRefs.get(sliderIndex)
      if (cached !== undefined) return cached
      const callback = (node: null | ViewInstance) => trackHeader(sliderIndex, node)
      store.headerRefs.set(sliderIndex, callback)

      return callback
    },
    [store, trackHeader],
  )

  const getCardRef = useCallback(
    (sliderIndex: number, ordinal: number) => {
      const key = cardKey(sliderIndex, ordinal)
      const cached = store.cardRefs.get(key)
      if (cached !== undefined) return cached
      const callback = (node: null | ViewInstance) => trackCard(sliderIndex, ordinal, node)
      store.cardRefs.set(key, callback)

      return callback
    },
    [store, trackCard],
  )

  const registerShape = useCallback(
    (sliderIndex: number, itemCount: number, rows: number) => {
      if (!isDpadNavigationPlatform()) return () => {}
      const previous = store.shapes.get(sliderIndex)
      if (previous !== undefined && previous.itemCount === itemCount && previous.rows === rows)
        return () => {}
      store.shapes.set(sliderIndex, { itemCount, rows })
      bump()

      return () => {
        const current = store.shapes.get(sliderIndex)
        if (current === undefined || current.itemCount !== itemCount || current.rows !== rows)
          return
        store.shapes.delete(sliderIndex)
        bump()
      }
    },
    [bump, store],
  )

  return useMemo<SliderDpadChain>(
    () => createSliderDpadChainView({ getCardRef, getHeaderRef, registerShape, store }),
    [getCardRef, getHeaderRef, registerShape, store],
  )
}
