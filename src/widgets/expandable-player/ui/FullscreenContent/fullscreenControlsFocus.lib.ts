import { type ViewInstance } from 'react-native'
import { type FullscreenControlSlot } from './fullscreenControlsFocus.types'

export interface ChainLinks {
  down?: number
  left?: number
  right?: number
  up?: number
}

export const makeSlotCallback =
  (
    setNode: (slot: FullscreenControlSlot, node: null | ViewInstance) => void,
    slot: FullscreenControlSlot,
  ) =>
  (node: null | ViewInstance) =>
    setNode(slot, node)
