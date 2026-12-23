import { type ViewInstance } from 'react-native'
import { type TvModalFocusRole } from './tvModalFocusContext'

export type RegistryState = Record<TvModalFocusRole, RoleEntry[]>

export interface RoleEntry {
  id: symbol
  node: ViewInstance
}

export const EMPTY_STATE: RegistryState = {
  cancel: [],
  dismiss: [],
  input: [],
  inputHost: [],
  primary: [],
  save: [],
}

/**
 * Inserts, replaces or removes one registered control entry.
 * @param list - Current entries of the role.
 * @param id - Registration identity of the control.
 * @param node - Mounted node, or null on unmount.
 * @returns The next list, or null when nothing changed.
 */
export const upsertEntry = (
  list: RoleEntry[],
  id: symbol,
  node: null | ViewInstance,
): null | RoleEntry[] => {
  const existingIndex = list.findIndex(entry => entry.id === id)
  if (node === null) {
    if (existingIndex === -1) return null
    return list.filter(entry => entry.id !== id)
  }
  if (existingIndex === -1) return [...list, { id, node }]
  if (list[existingIndex].node === node) return null
  return list.map((entry, index) => (index === existingIndex ? { id, node } : entry))
}

/**
 * First mounted node of one role.
 * @param entries - Role entries in mount order.
 * @returns The oldest node, or null when empty.
 */
export const firstNode = (entries: RoleEntry[]): null | ViewInstance => entries[0]?.node ?? null

/**
 * Newest mounted node of one role: a dismiss control that mounts later (the
 * inline form's return X) takes precedence over the modal-level close X.
 * @param entries - Role entries in mount order.
 * @returns The newest node, or null when empty.
 */
export const lastNode = (entries: RoleEntry[]): null | ViewInstance =>
  entries[entries.length - 1]?.node ?? null
