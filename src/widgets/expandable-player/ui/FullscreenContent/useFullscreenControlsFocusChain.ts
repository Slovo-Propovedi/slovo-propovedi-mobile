import { useAtom } from '@reatom/npm-react'
import { useCallback, useMemo, useState } from 'react'
import { findNodeHandle, type ViewInstance } from 'react-native'
import { useFocusTarget } from 'shared/lib/list-navigation'
import { isTVPlatform } from 'shared/lib/tv'
import { useIsWideLayout } from 'shared/ui/layout'
import { showPlaylistAtom } from '../../model/showPlaylistAtom'
import { buildFullscreenControlsFocus } from './fullscreenControlsFocus.chain'
import { makeSlotCallback } from './fullscreenControlsFocus.lib'
import {
  type FullscreenControlsFocus,
  type FullscreenControlSlot,
} from './fullscreenControlsFocus.types'

/**
 * Strict vertical focus chain of the fullscreen player controls: favorites
 * cluster -> progress bar -> duration label -> transport trio -> actions row,
 * plus each horizontal row. Explicit nextFocus links replace native spatial
 * search, which skipped the progress bar and the duration label. On the wide
 * layout with the queue panel open, the actions row's outer edge routes into
 * the panel's list container instead of clamping to itself.
 * @param enabled - Whether the chain should wire native focus targets.
 * @returns Focus targets per control and access to a registered node.
 */
export const useFullscreenControlsFocusChain = (enabled: boolean): FullscreenControlsFocus => {
  const [state, setState] = useState<{
    nodes: Partial<Record<FullscreenControlSlot, ViewInstance>>
    tags: Partial<Record<FullscreenControlSlot, number>>
  }>({ nodes: {}, tags: {} })
  const { nodes, tags } = state
  const setNode = useCallback((slot: FullscreenControlSlot, node: null | ViewInstance) => {
    // Native tags exist only on TV; guarding here keeps a rewired caller from
    // ever handing a DOM node to findNodeHandle on web.
    if (!isTVPlatform()) return
    const tag = node === null ? undefined : (findNodeHandle(node) ?? undefined)
    setState(previous => {
      if (previous.tags[slot] === tag && previous.nodes[slot] === (node ?? undefined))
        return previous
      const nextNodes = { ...previous.nodes }
      if (node === null) delete nextNodes[slot]
      else nextNodes[slot] = node

      return { nodes: nextNodes, tags: { ...previous.tags, [slot]: tag } }
    })
  }, [])
  const refs = useMemo(
    () => ({
      addToPlaylist: makeSlotCallback(setNode, 'addToPlaylist'),
      collapse: makeSlotCallback(setNode, 'collapse'),
      duration: makeSlotCallback(setNode, 'duration'),
      favorite: makeSlotCallback(setNode, 'favorite'),
      help: makeSlotCallback(setNode, 'help'),
      menu: makeSlotCallback(setNode, 'menu'),
      next: makeSlotCallback(setNode, 'next'),
      play: makeSlotCallback(setNode, 'play'),
      playlist: makeSlotCallback(setNode, 'playlist'),
      prev: makeSlotCallback(setNode, 'prev'),
      progressBar: makeSlotCallback(setNode, 'progressBar'),
      repeat: makeSlotCallback(setNode, 'repeat'),
    }),
    [setNode],
  )
  const getNode = useCallback(
    (slot: FullscreenControlSlot): null | ViewInstance => (enabled ? (nodes[slot] ?? null) : null),
    [enabled, nodes],
  )
  const isWide = useIsWideLayout()
  const [showPlaylist] = useAtom(showPlaylistAtom)
  const sheetListTarget = useFocusTarget('sheetList')
  const panelEntry = enabled && isWide && showPlaylist ? sheetListTarget : undefined

  return buildFullscreenControlsFocus({ enabled, getNode, panelEntry, refs, tags })
}
