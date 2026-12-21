import { LIST_FOCUS_STOP_ATTRIBUTE } from '../list-navigation/containerMarker'
import { focusFirstListStopIn } from './webTabCycle.listStop'

const STOP_SELECTOR = `[${LIST_FOCUS_STOP_ATTRIBUTE}]`

const makeNode = ({
  id,
  isStop = false,
  tabIndex = '0',
}: {
  id: string
  isStop?: boolean
  tabIndex?: string
}) => ({
  closest: () => null,
  focus: jest.fn(),
  getAttribute: (name: string) => {
    if (name === 'tabindex') return tabIndex
    if (name === LIST_FOCUS_STOP_ATTRIBUTE) return isStop ? 'true' : null

    return null
  },
  getClientRects: () => [{}],
  id,
  style: {},
})

describe('focusFirstListStopIn', () => {
  test('focuses the roving list stop, skipping non-roving stops and header controls', () => {
    const favorite = makeNode({ id: 'favorite' })
    const hiddenStop = makeNode({ id: 'row-0', isStop: true, tabIndex: '-1' })
    const rovingStop = makeNode({ id: 'row-2', isStop: true, tabIndex: '0' })
    const menuStop = makeNode({ id: 'row-2-menu', isStop: true, tabIndex: '-1' })
    const querySelectorAll = jest.fn((selector: string) => {
      if (selector === STOP_SELECTOR) return [hiddenStop, rovingStop, menuStop]
      if (selector === '*') return [favorite, hiddenStop, rovingStop, menuStop]

      return []
    })
    const root = { querySelectorAll }

    expect(focusFirstListStopIn(root)).toBe(true)
    expect(rovingStop.focus).toHaveBeenCalledTimes(1)
    expect(hiddenStop.focus).not.toHaveBeenCalled()
    expect(menuStop.focus).not.toHaveBeenCalled()
    expect(favorite.focus).not.toHaveBeenCalled()
  })

  test('returns false when the container holds no rendered list stops', () => {
    const root = { querySelectorAll: () => [] }

    expect(focusFirstListStopIn(root)).toBe(false)
  })
})
