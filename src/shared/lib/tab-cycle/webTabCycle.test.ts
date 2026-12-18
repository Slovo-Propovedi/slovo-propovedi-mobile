import { createKeyEvent } from '../testing/createKeyEvent'
import { createFakeTabCycleDom } from './fakeTabCycleDom.test-helper'
import { findAdjacentTabbableOutside } from './webTabCycle.adjacent'
import { findTabCycleTabbables } from './webTabCycle.dom'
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

const setupCycle = (specs: Parameters<typeof createFakeTabCycleDom>[0]) => {
  const dom = createFakeTabCycleDom(specs)
  const controller = createWebTabCycleController(() => dom.root)
  const pressTab = (shiftKey = false, target = dom.getActive()) => {
    const event = createKeyEvent({ key: 'Tab', shiftKey, target: target ?? undefined })
    const handled = controller(event)

    return { event, handled }
  }
  const tabStep = (shiftKey = false) => {
    const target = dom.getActive()
    const { handled } = pressTab(shiftKey, target)
    if (handled) return
    const tabbables = findTabCycleTabbables(dom.root)
    const index = tabbables.findIndex(node => node === target)
    const next = tabbables[index + (shiftKey ? -1 : 1)] as { focus?: () => void } | undefined
    if (next?.focus) next.focus()
  }
  const walk = (startId: string, steps: number, shiftKey = false) => {
    dom.getNode(startId).focus()
    const sequence = [startId]
    for (let step = 0; step < steps; step += 1) {
      tabStep(shiftKey)
      sequence.push(dom.getActive()?.id ?? '<none>')
    }

    return { dom, pressTab, sequence, tabStep }
  }

  return { ...dom, controller, pressTab, tabStep, walk }
}

describe('web natural Tab cycle', () => {
  test('listen: content → tabbar → mini pill → tour button → page top', () => {
    const env = setupCycle([
      {
        attrs: { 'data-testid': 'listen-screen' },
        children: [
          button('refresh', { 'aria-label': 'Обновить' }),
          button('tour', { 'aria-label': 'Онбординг и помощь' }),
          button('section-title'),
          button('card'),
        ],
        id: 'listen-screen',
      },
      { attrs: {}, children: [tab('tab-listen', true), tab('tab-read', false)], id: 'tabbar' },
      button('mini-play'),
    ])

    expect(findTopRightTabCycleTarget(env.root)).toBe(env.getNode('tour'))
    const { sequence } = env.walk('refresh', 7)
    expect(sequence).toEqual([
      'refresh',
      'tour',
      'section-title',
      'card',
      'tab-listen',
      'mini-play',
      'tour',
      'refresh',
    ])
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

  test('Shift+Tab wraps the first focusable to the top-right target and back to the end', () => {
    const env = setupCycle([
      {
        attrs: { 'data-testid': 'listen-screen' },
        children: [
          button('refresh'),
          button('tour', { 'aria-label': 'Онбординг и помощь' }),
          button('section'),
        ],
        id: 'listen-screen',
      },
      button('mini-play'),
    ])
    env.getNode('refresh').focus()

    env.tabStep(true)
    expect(env.getActive()?.id).toBe('tour')
    env.tabStep(true)
    expect(env.getActive()?.id).toBe('mini-play')
  })

  test('listen cold start walks the full forward and reverse cycle through the pill island', () => {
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
    ])

    const forward = env.walk('refresh', 10)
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
      'tour',
      'refresh',
    ])

    const reverse = env.walk('refresh', 12, true)
    expect(reverse.sequence).toEqual([
      'refresh',
      'tour',
      'mini-pill',
      'tab-search-pill',
      'tab-listen',
      'card-2',
      'section-2',
      'card-1',
      'section-1',
      'tour',
      'refresh',
      'tour',
      'mini-pill',
    ])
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
