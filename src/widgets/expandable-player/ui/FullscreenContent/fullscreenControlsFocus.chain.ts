import { type ViewInstance } from 'react-native'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { type ChainLinks } from './fullscreenControlsFocus.lib'
import {
  type FullscreenControlsFocus,
  type FullscreenControlSlot,
} from './fullscreenControlsFocus.types'

export type FullscreenFocusRefs = Record<FullscreenControlSlot, (node: null | ViewInstance) => void>

/**
 * Builds the strict vertical chain of fullscreen controls from the mounted
 * native tags and the per-slot refs. The header row (collapse chevron top-left,
 * tour top-right) leads into the favorites cluster, so all four are reachable
 * by explicit nextFocus links.
 * @param params - Chain state and ref factory.
 * @param params.enabled - Whether the chain wires native focus targets.
 * @param params.getNode - Registered node accessor.
 * @param params.panelEntry - Wide queue panel entry tag: the actions row's
 *   outer edge opens the right-hand panel instead of clamping to itself.
 * @param params.refs - Per-slot ref callbacks.
 * @param params.tags - Mounted native tags by slot.
 * @returns Focus targets per control and access to a registered node.
 */
export const buildFullscreenControlsFocus = ({
  enabled,
  getNode,
  panelEntry,
  refs,
  tags,
}: {
  enabled: boolean
  getNode: FullscreenControlsFocus['getNode']
  panelEntry?: number
  refs: FullscreenFocusRefs
  tags: Partial<Record<FullscreenControlSlot, number>>
}): FullscreenControlsFocus => {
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
  const favoritesRow = tags.favorite ?? tags.addToPlaylist

  return {
    addToPlaylist: target('addToPlaylist', {
      down: tags.progressBar,
      left: tags.favorite,
      right: tags.addToPlaylist,
      up: tags.help ?? tags.collapse,
    }),
    collapse: target('collapse', {
      down: tags.favorite ?? tags.addToPlaylist,
      left: tags.collapse,
      right: tags.help ?? tags.collapse,
      up: tags.collapse,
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
      up: tags.collapse ?? tags.help,
    }),
    getNode,
    help: target('help', {
      down: tags.addToPlaylist ?? tags.favorite,
      left: tags.collapse ?? tags.help,
      right: tags.help,
      up: tags.help,
    }),
    menu: target('menu', {
      down: panelEntry ?? tags.menu,
      left: tags.playlist,
      right: panelEntry ?? tags.menu,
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
