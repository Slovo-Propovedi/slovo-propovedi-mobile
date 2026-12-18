import {
  armDomArrowGroupTabStops,
  handleGroupArrow,
  handleGroupTab,
} from '../arrow-group/domArrowGroup.lib'
import { createDomArrowGroupState } from '../arrow-group/domArrowGroupMemory.lib'
import { createKeyEvent } from '../testing/createKeyEvent'
import { createFakeTabCycleDom } from './fakeTabCycleDom.test-helper'
import { type FakeNodeSpec } from './fakeTabCycleDom.types'
import { findAdjacentTabbableOutside } from './webTabCycle.adjacent'
import { containsOrEquals, findTabCycleTabbables } from './webTabCycle.dom'
import { createWebTabCycleController } from './webTabCycle.lib'
import { findTopRightTabCycleTarget } from './webTabCycle.targets'

const button = (id: string, attrs: Record<string, string> = {}) => ({
  attrs: { role: 'button', ...attrs },
  id,
})
const tab = (id: string, active: boolean) => ({
  attrs: { 'aria-selected': String(active), role: 'tab', tabindex: active ? '0' : '-1' },
  id,
})

interface PillSpec {
  container: string
  members: string[]
}

const setupCycle = (specs: Parameters<typeof createFakeTabCycleDom>[0], pill?: PillSpec) => {
  const dom = createFakeTabCycleDom(specs)
  const controller = createWebTabCycleController(() => dom.root)
  const pillState = createDomArrowGroupState()
  const pillContainer = pill ? dom.getNode(pill.container) : null
  const pillMembers = pill ? pill.members.map(id => dom.getNode(id)) : []
  if (pillContainer !== null) armDomArrowGroupTabStops(pillContainer, pillMembers, pillState)
  const isPillTarget = (target: unknown): boolean =>
    pillContainer !== null &&
    (target === pillContainer || pillMembers.some(member => member === target))

  const pressTab = (shiftKey = false, target = dom.getActive()) => {
    const event = createKeyEvent({ key: 'Tab', shiftKey, target: target ?? undefined })
    if (pillContainer !== null && isPillTarget(target))
      if (handleGroupTab(pillContainer, pillMembers, event, pillState))
        return { event, handled: true }

    const handled = controller(event)

    return { event, handled }
  }
  const pressArrow = (key: 'ArrowLeft' | 'ArrowRight', target = dom.getActive()) => {
    const event = createKeyEvent({ key, target: target ?? undefined })
    if (pillContainer !== null)
      handleGroupArrow(pillContainer, pillMembers, event, key === 'ArrowRight' ? 1 : -1, pillState)

    return event
  }
  const tabStep = (shiftKey = false) => {
    const target = dom.getActive()
    const { handled } = pressTab(shiftKey, target)
    if (handled) return
    const tabbables = findTabCycleTabbables(dom.root)
    const index = tabbables.findIndex(node => containsOrEquals(node, target))
    const next = tabbables[index + (shiftKey ? -1 : 1)] as { focus?: () => void } | undefined
    if (index >= 0 && next?.focus) {
      next.focus()

      return
    }
    // An unhandled boundary would leave focus on the document body.
    dom.blur()
  }
  const walk = (startId: string, steps: number, shiftKey = false) => {
    dom.getNode(startId).focus()
    const sequence = [startId]
    for (let step = 0; step < steps; step += 1) {
      tabStep(shiftKey)
      sequence.push(dom.getActive()?.id ?? '<body>')
    }

    return { dom, pressTab, sequence, tabStep }
  }

  return { ...dom, controller, pressArrow, pressTab, tabStep, walk }
}

describe('web natural Tab cycle', () => {
  test('listen: the top-right cluster leads with refresh before tour (DOM order)', () => {
    const env = setupCycle([
      {
        attrs: { 'data-testid': 'listen-screen' },
        children: [
          {
            attrs: { 'data-testid': 'wide-top-actions' },
            children: [
              button('refresh', { 'aria-label': 'Обновить' }),
              button('tour', { 'aria-label': 'Онбординг и помощь' }),
            ],
            id: 'top-actions',
          },
          button('section-title'),
          button('card'),
        ],
        id: 'listen-screen',
      },
      { attrs: {}, children: [tab('tab-listen', true), tab('tab-read', false)], id: 'tabbar' },
      button('mini-play'),
    ])

    expect(findTopRightTabCycleTarget(env.root)).toBe(env.getNode('refresh'))
    const { sequence } = env.walk('refresh', 6)
    expect(sequence).toEqual([
      'refresh',
      'tour',
      'section-title',
      'card',
      'tab-listen',
      'mini-play',
      'refresh',
    ])
  })

  test('listen without refresh keeps the tour button as the top-right target', () => {
    const env = setupCycle([
      {
        attrs: { 'data-testid': 'listen-screen' },
        children: [button('tour', { 'aria-label': 'Онбординг и помощь' }), button('section-title')],
        id: 'listen-screen',
      },
      button('mini-play'),
    ])

    expect(findTopRightTabCycleTarget(env.root)).toBe(env.getNode('tour'))
  })

  test('playlist: rightmost island button is the wrap target and leads to page top', () => {
    const env = setupCycle([
      {
        attrs: {},
        children: [
          button('back'),
          {
            attrs: { 'data-testid': 'playlist-actions-island' },
            children: [button('island-help'), button('island-share'), button('island-menu')],
            id: 'actions-island',
          },
        ],
        id: 'header',
      },
      {
        attrs: {},
        children: [button('search-open'), button('hero-play'), button('row')],
        id: 'content',
      },
      { attrs: {}, children: [tab('tab-listen', true), button('search-slot')], id: 'tabbar' },
      button('mini-play'),
    ])

    expect(findTopRightTabCycleTarget(env.root)).toBe(env.getNode('island-menu'))
    const { sequence } = env.walk('back', 11)
    expect(sequence).toEqual([
      'back',
      'island-help',
      'island-share',
      'island-menu',
      'search-open',
      'hero-play',
      'row',
      'tab-listen',
      'search-slot',
      'mini-play',
      'island-menu',
      'back',
    ])
  })

  test('search: the active tab is the wrap target and leads to page top', () => {
    const env = setupCycle([
      {
        attrs: { 'data-testid': 'search-field-row' },
        children: [button('search-input'), button('cancel')],
        id: 'field-row',
      },
      { attrs: {}, children: [button('category'), button('result-row')], id: 'results' },
      {
        attrs: {},
        children: [tab('tab-listen', true), tab('tab-search-slot', true)],
        id: 'tabbar',
      },
      button('mini-play'),
    ])
    // The routed fallback tab keeps its rove stop but is not the selected tab.
    env.getNode('tab-listen').attrs['aria-selected'] = 'false'

    expect(findTopRightTabCycleTarget(env.root)).toBe(env.getNode('tab-search-slot'))
    const { sequence } = env.walk('search-input', 7)
    expect(sequence).toEqual([
      'search-input',
      'cancel',
      'category',
      'result-row',
      'tab-listen',
      'tab-search-slot',
      'mini-play',
      'tab-search-slot',
    ])
    env.getNode('tab-search-slot').focus()
    env.tabStep()
    expect(env.getActive()?.id).toBe('search-input')
  })

  test('default page: first top-right control wraps and leads to page top', () => {
    const env = setupCycle([
      { attrs: {}, children: [button('item-1'), button('item-2')], id: 'content' },
      {
        attrs: { 'data-testid': 'wide-top-actions' },
        children: [button('admin'), button('help')],
        id: 'wide-top-actions',
      },
      { attrs: {}, children: [tab('tab-listen', true)], id: 'tabbar' },
      button('mini-play'),
    ])

    expect(findTopRightTabCycleTarget(env.root)).toBe(env.getNode('admin'))
    const { sequence } = env.walk('item-1', 7)
    expect(sequence).toEqual([
      'item-1',
      'item-2',
      'admin',
      'help',
      'tab-listen',
      'mini-play',
      'admin',
      'item-1',
    ])
  })

  test('Shift+Tab from the first control wraps to the page end and continues upward', () => {
    const env = setupCycle([
      {
        attrs: { 'data-testid': 'listen-screen' },
        children: [
          button('refresh', { 'aria-label': 'Обновить' }),
          button('tour', { 'aria-label': 'Онбординг и помощь' }),
          button('section'),
        ],
        id: 'listen-screen',
      },
      button('mini-play'),
    ])
    env.getNode('refresh').focus()

    env.tabStep(true)
    expect(env.getActive()?.id).toBe('mini-play')
    env.tabStep(true)
    expect(env.getActive()?.id).toBe('section')
  })

  const listenPillSpecs: FakeNodeSpec[] = [
    {
      attrs: { 'data-testid': 'listen-screen' },
      children: [
        {
          attrs: { 'data-testid': 'wide-top-actions' },
          children: [
            button('refresh', { 'aria-label': 'Обновить' }),
            button('tour', { 'aria-label': 'Онбординг и помощь' }),
          ],
          id: 'top-actions',
        },
        button('section-1'),
        button('card-1'),
        button('section-2'),
        button('card-2'),
      ],
      id: 'listen-screen',
    },
    {
      attrs: {},
      children: [
        tab('tab-listen', true),
        tab('tab-read', false),
        tab('tab-more', false),
        { attrs: { role: 'tab', tabindex: '0' }, id: 'tab-search-pill' },
      ],
      id: 'tabbar',
    },
    {
      attrs: { role: 'link', tabindex: '0' },
      children: [
        { attrs: { role: 'button', tabindex: '-1' }, id: 'pill-button-1' },
        { attrs: { role: 'button', tabindex: '-1' }, id: 'pill-button-2' },
      ],
      id: 'mini-pill',
    },
  ]
  const listenPillSpec: PillSpec = {
    container: 'mini-pill',
    members: ['pill-button-1', 'pill-button-2'],
  }

  test('listen cold start walks the full forward cycle through the pill buttons', () => {
    const env = setupCycle(listenPillSpecs, listenPillSpec)

    const forward = env.walk('refresh', 12)
    expect(forward.sequence).toEqual([
      'refresh',
      'tour',
      'section-1',
      'card-1',
      'section-2',
      'card-2',
      'tab-listen',
      'tab-search-pill',
      'mini-pill',
      'pill-button-1',
      'refresh',
      'tour',
      'section-1',
    ])
    expect(forward.sequence).not.toContain('<body>')
  })

  test('listen reverse cycle mirrors the forward order from the page top', () => {
    const env = setupCycle(listenPillSpecs, listenPillSpec)

    const reverse = env.walk('section-1', 13, true)
    expect(reverse.sequence).toEqual([
      'section-1',
      'tour',
      'refresh',
      'pill-button-1',
      'mini-pill',
      'tab-search-pill',
      'tab-listen',
      'card-2',
      'section-2',
      'card-1',
      'section-1',
      'tour',
      'refresh',
      'pill-button-1',
    ])
    expect(reverse.sequence).not.toContain('<body>')
  })

  test('pill entry remembers the last focused button across Tab-away and Tab-back', () => {
    const env = setupCycle(listenPillSpecs, listenPillSpec)
    env.getNode('mini-pill').focus()

    env.tabStep()
    expect(env.getActive()?.id).toBe('pill-button-1')
    env.pressArrow('ArrowRight')
    expect(env.getActive()?.id).toBe('pill-button-2')
    env.tabStep()
    expect(env.getActive()?.id).toBe('refresh')
    expect(env.getActive()?.id).not.toBe('<body>')
    env.tabStep(true)
    expect(env.getActive()?.id).toBe('pill-button-2')
    env.tabStep(true)
    expect(env.getActive()?.id).toBe('mini-pill')
    env.tabStep()
    expect(env.getActive()?.id).toBe('pill-button-2')
    expect(env.getActive()?.id).not.toBe('<body>')
  })

  test('list Tab exit lands an excluded footer inside the container before the next control', () => {
    const env = setupCycle([
      {
        attrs: { 'data-list-focus': 'true' },
        children: [
          button('list-row'),
          {
            attrs: { 'data-list-focus-exclude': 'true' },
            children: [button('create-row')],
            id: 'create-footer',
          },
        ],
        id: 'list',
      },
      button('after'),
    ])

    expect(findAdjacentTabbableOutside(env.root, env.getNode('list'), 'next')).toBe(
      env.getNode('create-row'),
    )
  })

  test('Tab from an excluded footer is not treated as an owned list key', () => {
    const env = setupCycle([
      {
        attrs: { 'data-list-focus': 'true' },
        children: [
          button('list-row'),
          {
            attrs: { 'data-list-focus-exclude': 'true' },
            children: [button('create-row')],
            id: 'create-footer',
          },
        ],
        id: 'list',
      },
      button('after'),
    ])
    env.getNode('create-row').focus()

    const { event, handled } = env.pressTab(false, env.getNode('create-row'))

    expect(handled).toBe(false)
    expect(event.preventDefault).not.toHaveBeenCalled()
  })

  test('Tab inside an open menu is left to the browser (no cycle interception)', () => {
    const env = setupCycle([
      button('page-item'),
      { attrs: {}, children: [button('menu-item')], id: 'menu' },
    ])
    env.getNode('menu').attrs.role = 'menu'
    env.getNode('menu-item').focus()

    const { event, handled } = env.pressTab(false, env.getNode('menu-item'))

    expect(handled).toBe(false)
    expect(event.preventDefault).not.toHaveBeenCalled()
  })

  test('Tab inside a roving list is left to the list handler (no cycle interception)', () => {
    const env = setupCycle([
      button('page-item'),
      {
        attrs: { 'data-list-focus': 'true' },
        children: [button('list-row')],
        id: 'list',
      },
    ])
    env.getNode('list-row').focus()

    const { event, handled } = env.pressTab(false, env.getNode('list-row'))

    expect(handled).toBe(false)
    expect(event.preventDefault).not.toHaveBeenCalled()
  })
})
