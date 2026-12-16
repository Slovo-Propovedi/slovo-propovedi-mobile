import { useCallback, useMemo, useState } from 'react'
import { findNodeHandle, type ViewInstance } from 'react-native'
import { type DpadFocusTarget, isTVPlatform } from 'shared/lib/tv'
import { type ChainLinks, makeSlotCallback } from './fullscreenControlsFocus.lib'
import {
  type FullscreenControlsFocus,
  type FullscreenControlSlot,
} from './fullscreenControlsFocus.types'

/**
 * Strict vertical focus chain of the fullscreen player controls: favorites
 * cluster -> progress bar -> duration label -> transport trio -> actions row,
 * plus each horizontal row. Explicit nextFocus links replace native spatial
 * search, which skipped the progress bar and the duration label.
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
      duration: makeSlotCallback(setNode, 'duration'),
      favorite: makeSlotCallback(setNode, 'favorite'),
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
  const target = (slot: FullscreenControlSlot, links: ChainLinks): DpadFocusTarget | undefined =>
    enabled
      ? {
          nextFocusDown: links.down,
          nextFocusLeft: links.left,
          nextFocusRight: links.right,
          nextFocusUp: links.up,
          ref: refs[slot],
        }
      : undefined
  const getNode = useCallback(
    (slot: FullscreenControlSlot): null | ViewInstance => (enabled ? (nodes[slot] ?? null) : null),
    [enabled, nodes],
  )
  const favoritesRow = tags.favorite ?? tags.addToPlaylist

  return {
    addToPlaylist: target('addToPlaylist', {
      down: tags.progressBar,
      left: tags.favorite,
      right: tags.addToPlaylist,
    }),
    duration: target('duration', {
      down: tags.play,
      left: tags.duration,
      right: tags.duration,
      up: tags.progressBar,
    }),
    favorite: target('favorite', {
      down: tags.progressBar,
      left: tags.favorite,
      right: tags.addToPlaylist,
    }),
    getNode,
    menu: target('menu', {
      down: tags.menu,
      left: tags.playlist,
      right: tags.menu,
      up: tags.next,
    }),
    next: target('next', {
      down: tags.menu,
      left: tags.play,
      right: tags.next,
      up: tags.duration,
    }),
    play: target('play', {
      down: tags.playlist,
      left: tags.prev,
      right: tags.next,
      up: tags.duration,
    }),
    playlist: target('playlist', {
      down: tags.playlist,
      left: tags.repeat,
      right: tags.menu,
      up: tags.play,
    }),
    prev: target('prev', {
      down: tags.repeat,
      left: tags.prev,
      right: tags.play,
      up: tags.duration,
    }),
    progressBar: target('progressBar', { down: tags.duration, up: favoritesRow }),
    repeat: target('repeat', {
      down: tags.repeat,
      left: tags.repeat,
      right: tags.playlist,
      up: tags.prev,
    }),
  }
}
