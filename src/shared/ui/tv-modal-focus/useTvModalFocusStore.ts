import { useCallback, useMemo, useRef } from 'react'
import { type ViewInstance } from 'react-native'
import {
  type TvModalFocusRegister,
  type TvModalFocusRole,
  type TvModalFocusStore,
} from './tvModalFocusContext'
import {
  EMPTY_STATE,
  firstNode,
  lastNode,
  type RegistryState,
  upsertEntry,
} from './tvModalFocusRegistry'

/**
 * Reads the resolved node of one role: the inline form's return X outranks the
 * modal-level close X as the newest dismiss control.
 * @param state - Registry snapshot.
 * @param role - Role to resolve.
 * @returns The newest dismiss node or the first node of the role.
 */
const pickNode = (state: RegistryState, role: TvModalFocusRole): null | ViewInstance =>
  role === 'dismiss' ? lastNode(state[role]) : firstNode(state[role])

interface UseTvModalFocusStoreOptions {
  onRegistered: (state: RegistryState) => void
}

/**
 * Node registry of one TV modal scope: mutation lives in a ref (registering
 * never schedules a render) while consumers reading a role subscribe to the
 * store and re-render only when that role's node changes.
 * @param options - Store options.
 * @param options.onRegistered - Called with the next registry state after every change (synchronous claim hook).
 * @returns Stable store, register callback and live registry ref.
 */
export const useTvModalFocusStore = ({ onRegistered }: UseTvModalFocusStoreOptions) => {
  const registryRef = useRef<RegistryState>(EMPTY_STATE)
  const listenersRef = useRef(new Set<() => void>())

  const subscribe = useCallback((listener: () => void) => {
    listenersRef.current.add(listener)
    return () => {
      listenersRef.current.delete(listener)
    }
  }, [])

  const getNode = useCallback((role: TvModalFocusRole) => pickNode(registryRef.current, role), [])

  const notify = useCallback(() => {
    listenersRef.current.forEach(listener => listener())
  }, [])

  const register: TvModalFocusRegister = useCallback(
    (role: TvModalFocusRole, id, node) => {
      const previous = registryRef.current
      const nextList = upsertEntry(previous[role], id, node)
      if (nextList === null) return
      const nextState = { ...previous, [role]: nextList }
      registryRef.current = nextState
      onRegistered(nextState)
      notify()
    },
    [notify, onRegistered],
  )

  const store = useMemo<TvModalFocusStore>(
    () => ({ getNode, register, subscribe }),
    [getNode, register, subscribe],
  )

  return { register, registryRef, store }
}
