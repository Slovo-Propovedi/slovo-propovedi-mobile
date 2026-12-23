import {
  createContext,
  type Ref,
  type RefCallback,
  useCallback,
  useContext,
  useRef,
  useSyncExternalStore,
} from 'react'
import { findNodeHandle, type ViewInstance } from 'react-native'
import { isDpadNavigationPlatform } from '../../lib/tv/isDpadNavigationPlatform'

export type TvModalFocusRegister = (
  role: TvModalFocusRole,
  id: symbol,
  node: null | ViewInstance,
) => void

/**
 * In-modal focus roles used to resolve the initial focus target by priority:
 * the form input first, then the primary action, then the dismiss action.
 * `inputHost` is the focusable wrapper around the form input that sibling
 * controls target with `nextFocus*` (native focus search cannot land on the
 * native text field), while `input` stays the text field itself for autofocus
 * and arrow exits. The scope resolves targets as
 * explicit ref > first input > first primary > first focusable child.
 */
export type TvModalFocusRole = 'cancel' | 'dismiss' | 'input' | 'inputHost' | 'primary' | 'save'

export interface TvModalFocusStore {
  getNode: (role: TvModalFocusRole) => null | ViewInstance
  register: TvModalFocusRegister
  subscribe: (listener: () => void) => () => void
}

// One stable store for the modal lifetime: `register` lives in a ref (a ref
// callback never schedules a render, so unmounting an open dialog cannot update
// a dying fiber), and components that route to a registered node subscribe to
// the role they read.
export const TvModalFocusStoreContext = createContext<null | TvModalFocusStore>(null)
// Synchronous in-modal focus markers so the landing key-up after the input host
// focused the field is ignored (no bounce from the field onto a sibling).
export interface TvModalFocusInputState {
  isKeyUpIgnored: () => boolean
  setInputFocused: (focused: boolean) => void
  setKeyUpIgnored: (ignored: boolean) => void
}

export const TvModalFocusInputFocusedContext = createContext<null | TvModalFocusInputState>(null)

export const useTvModalFocusInputState = (): null | TvModalFocusInputState =>
  useContext(TvModalFocusInputFocusedContext)

// A dismiss control (the modal close X) must never take the initial focus: the
// scope withholds it from the native first-focusable walk until the initial
// claim settles, then it joins the D-pad cycle like any other stop.
export const TvModalFocusDismissFocusableContext = createContext(true)

export const useTvModalFocusDismissFocusable = (): boolean =>
  useContext(TvModalFocusDismissFocusableContext)

const assignRef = <T>(ref: Ref<T> | undefined, node: null | T) => {
  if (typeof ref === 'function') ref(node)
  else if (ref !== null && ref !== undefined) ref.current = node
}

const NOOP_UNSUBSCRIBE = () => undefined

/**
 * Registers one control in the enclosing TV modal's focus registry and keeps
 * an optional external ref fed. Outside `TvModalFocusScope` the hook is inert
 * (only the external ref is assigned).
 * @param role - Initial-focus role the control competes for.
 * @param externalRef - Optional ref the owner keeps using.
 * @returns Stable callback ref for the control.
 */
export const useTvModalFocusRole = <T extends ViewInstance>(
  role: TvModalFocusRole,
  externalRef?: Ref<T>,
): RefCallback<T> => {
  const register = useContext(TvModalFocusStoreContext)?.register
  const idRef = useRef<symbol>(Symbol(role))

  return useCallback(
    (node: null | T) => {
      assignRef(externalRef, node)
      register?.(role, idRef.current, node)
    },
    [externalRef, register, role],
  )
}

/**
 * Current node registered for a role in the enclosing TV modal, or null when
 * the modal has none yet (or the tree is outside a scope).
 * @param role - Role to read from the modal registry.
 * @returns The newest node registered for the role.
 */
export const useTvModalFocusNode = (role: TvModalFocusRole): null | ViewInstance => {
  const store = useContext(TvModalFocusStoreContext)
  const subscribe = useCallback(
    (listener: () => void) => store?.subscribe(listener) ?? NOOP_UNSUBSCRIBE,
    [store],
  )
  const getSnapshot = useCallback(() => store?.getNode(role) ?? null, [store, role])

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

/**
 * Native react tag of the node registered for a role, for `nextFocus*`
 * routes from sibling controls. Undefined off D-pad platforms (never touches
 * `findNodeHandle` on web) or while the role has no mounted node.
 * @param role - Role to resolve in the enclosing modal.
 * @returns Native tag or undefined.
 */
export const useTvModalFocusTag = (role: TvModalFocusRole): number | undefined => {
  const node = useTvModalFocusNode(role)
  if (!isDpadNavigationPlatform() || node === null) return undefined
  const tag = findNodeHandle(node)
  return typeof tag === 'number' ? tag : undefined
}
