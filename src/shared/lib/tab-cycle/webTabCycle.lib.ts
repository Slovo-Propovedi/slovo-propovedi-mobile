import { isInsideListFocus } from './webTabCycle.adjacent'
import { containsOrEquals, isInsideOverlay, isRecord, readAppRoot } from './webTabCycle.dom'
import { resolveCyclePlan } from './webTabCycle.plan'
import { focusNextStop, focusPreviousStop } from './webTabCycle.steps'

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

/**
 * Installs the web visual-scan Tab cycle: active-screen content in DOM order,
 * then the mini pill (island → member), the back arrow, the tab bar stop and
 * the post-tab-bar top-right cluster, wrapping back to the page top. The cycle
 * resolves what is actually on the page, so optional regions (pill, back,
 * content list, cluster) simply drop their stops. Lists, sliders, roving
 * groups and overlays own their keys through their own handlers.
 * @param getRoot - Resolves the app root element.
 * @returns Key handler returning true when the cycle consumed the key.
 */
export const createWebTabCycleController =
  (getRoot: () => unknown = readAppRoot): ((event: unknown) => boolean) =>
  (event: unknown): boolean => {
    if (!isCycleKeyEvent(event)) return false
    if (isInsideOverlay(event.target) || isInsideListFocus(event.target)) return false
    const root = getRoot()
    const plan = resolveCyclePlan(root)
    if (plan.stops.length === 0) return false
    const target = event.target
    const shift = event.shiftKey === true
    // Slider regions exit by Tab through their own handler (pill / cluster).
    if (isInsideSliderRoot(target)) return false
    // The mini pill group owns Tab on its island and Shift+Tab from its
    // members; forward Tab from a member exits to the stop after the pill.
    const pillIndex = plan.stops.findIndex(stop => stop.kind === 'pill')
    if (pillIndex >= 0 && plan.pill !== null && containsOrEquals(plan.pill, target)) {
      if (target === plan.pill || shift) return false

      return focusAndConsume(() => focusNextStop(plan, pillIndex, root), event)
    }
    const tabbarIndex = plan.stops.findIndex(stop => stop.kind === 'tabbar')
    if (tabbarIndex >= 0 && plan.tabbar !== null && containsOrEquals(plan.tabbar, target)) {
      const move = shift
        ? () => focusPreviousStop(plan, tabbarIndex)
        : () => focusNextStop(plan, tabbarIndex, root)

      return focusAndConsume(move, event)
    }
    const index = plan.stops.findIndex(
      stop => stop.kind !== 'pill' && stop.kind !== 'tabbar' && containsOrEquals(stop.node, target),
    )
    if (index < 0) return false
    const move = shift
      ? () => focusPreviousStop(plan, index)
      : () => focusNextStop(plan, index, root)

    return focusAndConsume(move, event)
  }
