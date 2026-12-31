import { isInsideListFocus } from './webTabCycle.adjacent'
import { containsOrEquals, isInsideOverlay, isRecord, readAppRoot } from './webTabCycle.dom'
import { isPillGroupTarget } from './webTabCycle.pill'
import { type CyclePlan, resolveCyclePlan } from './webTabCycle.plan'
import { focusCycleEdge, focusNextStop, focusPreviousStop } from './webTabCycle.steps'

const SLIDER_ROOT_SELECTOR = '[data-testid="slider-root"]'

interface CycleKeyEvent {
  altKey?: boolean
  ctrlKey?: boolean
  key: string
  metaKey?: boolean
  preventDefault: () => void
  shiftKey?: boolean
  stopPropagation?: () => void
  target?: unknown
}

const isCycleKeyEvent = (event: unknown): event is CycleKeyEvent =>
  isRecord(event) &&
  event.key === 'Tab' &&
  typeof event.preventDefault === 'function' &&
  !event.altKey &&
  !event.ctrlKey &&
  !event.metaKey

const isInsideSliderRoot = (node: unknown): boolean =>
  isRecord(node) &&
  typeof node.closest === 'function' &&
  node.closest(SLIDER_ROOT_SELECTOR) !== null

const consumeCycleKey = (event: CycleKeyEvent): void => {
  event.preventDefault()
  event.stopPropagation?.()
}

const focusAndConsume = (move: () => boolean, event: CycleKeyEvent): boolean => {
  if (!move()) return false
  consumeCycleKey(event)

  return true
}

const moveFromStop = (plan: CyclePlan, index: number, shift: boolean, root: unknown): boolean =>
  shift ? focusPreviousStop(plan, index) : focusNextStop(plan, index, root)

// Pill and tab bar own Tab inside their groups; null means the target is not a
// group member and the stop walk handles it.
const handleGroupTarget = (
  plan: CyclePlan,
  target: unknown,
  shift: boolean,
  root: unknown,
): boolean | null => {
  const pillIndex = plan.stops.findIndex(stop => stop.kind === 'pill')
  if (pillIndex >= 0 && plan.pill !== null && isPillGroupTarget(plan.pill, target)) {
    if (target === plan.pill || shift) return false

    return moveFromStop(plan, pillIndex, false, root)
  }
  // The merged bottom line puts the detached search stop inside the tab bar
  // container: match the concrete stop (tab circle or search circle) first.
  const bottomIndex = plan.stops.findIndex(
    stop =>
      (stop.kind === 'tabbar' || stop.kind === 'search') && containsOrEquals(stop.node, target),
  )
  if (bottomIndex >= 0) return moveFromStop(plan, bottomIndex, shift, root)
  const tabbarIndex = plan.stops.findIndex(stop => stop.kind === 'tabbar')
  if (tabbarIndex >= 0 && plan.tabbar !== null && containsOrEquals(plan.tabbar, target))
    return moveFromStop(plan, tabbarIndex, shift, root)

  return null
}

/**
 * Installs the web visual-scan Tab cycle: active-screen content in DOM order,
 * then the mini pill (island → member) and the chrome stops — compact: tab bar
 * then back + top-right cluster; wide: back → top tab bar → cluster —
 * wrapping back to the page top. The cycle
 * resolves what is actually on the page, so optional regions (pill, back,
 * content list, cluster) simply drop their stops. While the fullscreen player
 * owns the screen its surface marker scopes the plan to the player's controls.
 * Lists, sliders, roving groups and overlays own their keys through their own
 * handlers.
 * @param getRoot - Resolves the app root element.
 * @returns Key handler returning true when the cycle consumed the key.
 */
export const createWebTabCycleController =
  (getRoot: () => unknown = readAppRoot): ((event: unknown) => boolean) =>
  (event: unknown): boolean => {
    if (!isCycleKeyEvent(event)) return false
    if (isInsideOverlay(event.target)) return false
    const root = getRoot()
    const plan = resolveCyclePlan(root)
    if (plan.stops.length === 0) return false
    const target = event.target
    const shift = event.shiftKey === true
    // The expanded player scopes the cycle to its own controls: focus left on
    // the covered page (stale focus, body) re-enters at the player's edge.
    if (plan.playerRoot !== null && !containsOrEquals(plan.playerRoot, target))
      return focusAndConsume(() => moveFromStop(plan, shift ? 0 : -1, shift, root), event)
    // Slider regions exit by Tab through their own handler (pill / cluster);
    // an entered roving list owns Tab until its own exit step.
    if (isInsideListFocus(target) || isInsideSliderRoot(target)) return false
    const group = handleGroupTarget(plan, target, shift, root)
    if (group !== null) {
      if (group) consumeCycleKey(event)

      return group
    }
    const index = plan.stops.findIndex(
      stop => stop.kind !== 'pill' && stop.kind !== 'tabbar' && containsOrEquals(stop.node, target),
    )
    // Focus outside every stop (page top / body, or a non-plan element): enter
    // the cycle at its visual edge instead of letting native DOM order pick a
    // header control first (it would rotate the whole page cycle).
    if (index < 0) return focusAndConsume(() => focusCycleEdge(plan, shift, root), event)

    return focusAndConsume(() => moveFromStop(plan, index, shift, root), event)
  }
