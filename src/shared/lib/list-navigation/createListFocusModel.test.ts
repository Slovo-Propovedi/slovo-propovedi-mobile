import { createCtx } from '@reatom/framework'
import { createListFocusModel } from './createListFocusModel'
import { getMenuElementIndex, getRowElementIndex } from './listElementOrdinal'

// Two rows: row 0, menu 0, row 1, menu 1.
const ELEMENT_COUNT = 4

const createFixture = (elementCount = ELEMENT_COUNT) => {
  const ctx = createCtx()
  const model = createListFocusModel(elementCount)

  const readState = () => ({
    entered: ctx.get(model.enteredAtom),
    focusedIndex: ctx.get(model.focusedIndexAtom),
  })

  return { ctx, model, readState }
}

describe('createListFocusModel', () => {
  test('starts outside the list with no roved element', () => {
    const { readState } = createFixture()

    expect(readState()).toEqual({ entered: false, focusedIndex: -1 })
  })

  test('starts with the container not owning focus', () => {
    const { ctx, model } = createFixture()

    expect(ctx.get(model.containerFocusedAtom)).toBe(false)
  })

  test('setContainerFocused tracks the wrapper focus gain and loss', () => {
    const { ctx, model } = createFixture()

    model.setContainerFocused(ctx, true)
    expect(ctx.get(model.containerFocusedAtom)).toBe(true)

    model.setContainerFocused(ctx, false)
    expect(ctx.get(model.containerFocusedAtom)).toBe(false)
  })

  test('enter hands the container focus over to the rows', () => {
    const { ctx, model } = createFixture()

    model.setContainerFocused(ctx, true)
    model.enter(ctx)

    expect(ctx.get(model.containerFocusedAtom)).toBe(false)
  })

  test('exit drops the container focus until native focus returns', () => {
    const { ctx, model } = createFixture()

    model.setContainerFocused(ctx, true)
    model.enter(ctx)
    model.exit(ctx)

    expect(ctx.get(model.containerFocusedAtom)).toBe(false)
  })

  test('enter puts the roving tab stop on the first element', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx)

    expect(readState()).toEqual({ entered: true, focusedIndex: 0 })
  })

  test('enter puts the roving tab stop on the requested element', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx, 2)

    expect(readState()).toEqual({ entered: true, focusedIndex: 2 })
  })

  test('enter asks the native engine for the entered element', () => {
    const { ctx, model } = createFixture()

    model.enter(ctx, 2)

    expect(ctx.get(model.focusRequestAtom)).toBe(2)
  })

  test('exit clears the pending native focus request', () => {
    const { ctx, model } = createFixture()

    model.enter(ctx)
    model.exit(ctx)

    expect(ctx.get(model.focusRequestAtom)).toBeNull()
  })

  test('starts without a pending container focus restore', () => {
    const { ctx, model } = createFixture()

    expect(ctx.get(model.containerFocusRequestAtom)).toBe(false)
  })

  test('exit requests a container focus restore', () => {
    const { ctx, model } = createFixture()

    model.enter(ctx)
    model.exit(ctx)

    expect(ctx.get(model.containerFocusRequestAtom)).toBe(true)
  })

  test('the container focus report consumes the restore request', () => {
    const { ctx, model } = createFixture()

    model.enter(ctx)
    model.exit(ctx)
    model.setContainerFocused(ctx, true)

    expect(ctx.get(model.containerFocusRequestAtom)).toBe(false)
    expect(ctx.get(model.containerFocusedAtom)).toBe(true)
  })

  test('enter clears a stale container focus restore request', () => {
    const { ctx, model } = createFixture()

    model.enter(ctx)
    model.exit(ctx)
    model.enter(ctx)

    expect(ctx.get(model.containerFocusRequestAtom)).toBe(false)
  })

  test('trackFocusedOrdinal follows the natively focused element', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx)
    model.trackFocusedOrdinal(ctx, 3)

    expect(readState()).toEqual({ entered: true, focusedIndex: 3 })
  })

  test('trackFocusedOrdinal is a no-op outside the list', () => {
    const { ctx, model, readState } = createFixture()

    model.trackFocusedOrdinal(ctx, 2)

    expect(readState()).toEqual({ entered: false, focusedIndex: -1 })
  })

  test('trackFocusedOrdinal drops the request once the element reports focus', () => {
    const { ctx, model } = createFixture()

    model.enter(ctx, 2)
    model.trackFocusedOrdinal(ctx, 2)

    expect(ctx.get(model.focusRequestAtom)).toBeNull()
  })

  test('trackFocusedOrdinal drops the pending request on any native focus gain', () => {
    const { ctx, model } = createFixture()

    model.enter(ctx)
    model.trackFocusedOrdinal(ctx, 2)

    expect(ctx.get(model.focusRequestAtom)).toBeNull()
  })

  test('trackFocusedOrdinal clamps an out-of-range ordinal', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx)
    model.trackFocusedOrdinal(ctx, 99)

    expect(readState().focusedIndex).toBe(ELEMENT_COUNT - 1)
  })

  test('enter clamps an out-of-range ordinal into the element space', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx, 99)
    expect(readState()).toEqual({ entered: true, focusedIndex: ELEMENT_COUNT - 1 })

    model.exit(ctx)
    model.enter(ctx, -3)
    expect(readState()).toEqual({ entered: true, focusedIndex: 0 })
  })

  test('exit clears entry and the roved element', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx)
    model.moveNext(ctx)
    model.exit(ctx)

    expect(readState()).toEqual({ entered: false, focusedIndex: -1 })
  })

  test('does not enter an empty list', () => {
    const { ctx, model, readState } = createFixture(0)

    model.enter(ctx)

    expect(readState()).toEqual({ entered: false, focusedIndex: -1 })
  })

  test('moveNext is a no-op before entry', () => {
    const { ctx, model, readState } = createFixture()

    model.moveNext(ctx)

    expect(readState()).toEqual({ entered: false, focusedIndex: -1 })
  })

  test('movePrev is a no-op before entry', () => {
    const { ctx, model, readState } = createFixture()

    model.movePrev(ctx)

    expect(readState()).toEqual({ entered: false, focusedIndex: -1 })
  })

  test('moveNext walks the interleaved row/menu sequence', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx)
    model.moveNext(ctx)
    model.moveNext(ctx)

    expect(readState()).toEqual({ entered: true, focusedIndex: 2 })
  })

  test('moveNext stops on the last element', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx)
    model.moveNext(ctx)
    model.moveNext(ctx)
    model.moveNext(ctx)
    model.moveNext(ctx)

    expect(readState()).toEqual({ entered: true, focusedIndex: ELEMENT_COUNT - 1 })
  })

  test('movePrev stops on the first element', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx)
    model.movePrev(ctx)

    expect(readState()).toEqual({ entered: true, focusedIndex: 0 })
  })

  test('movePrev walks back across a row boundary', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx)
    model.moveNext(ctx)
    model.moveNext(ctx)
    model.movePrev(ctx)

    expect(readState()).toEqual({ entered: true, focusedIndex: 1 })
  })

  test('moveNextWrapping wraps from the last element to the first', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx)
    model.moveNextWrapping(ctx)
    model.moveNextWrapping(ctx)
    model.moveNextWrapping(ctx)
    expect(readState()).toEqual({ entered: true, focusedIndex: ELEMENT_COUNT - 1 })
    model.moveNextWrapping(ctx)

    expect(readState()).toEqual({ entered: true, focusedIndex: 0 })
  })

  test('movePrevWrapping wraps from the first element to the last', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx)
    model.movePrevWrapping(ctx)

    expect(readState()).toEqual({ entered: true, focusedIndex: ELEMENT_COUNT - 1 })
  })

  test('growing the list keeps the list entered and the roved element', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx)
    model.moveNext(ctx)
    model.setElementCount(ctx, 8)

    expect(readState()).toEqual({ entered: true, focusedIndex: 1 })
  })

  test('shrinking the list clamps the roved element and stays entered', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx)
    model.trackFocusedOrdinal(ctx, 3)
    model.setElementCount(ctx, 2)

    expect(readState()).toEqual({ entered: true, focusedIndex: 1 })
  })

  test('dropping the list to zero exits the entered list', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx)
    model.setElementCount(ctx, 0)

    expect(readState()).toEqual({ entered: false, focusedIndex: -1 })
    expect(ctx.get(model.containerFocusRequestAtom)).toBe(true)
  })
})

describe('list element ordinals', () => {
  test('a row and its menu share one interleaved pair', () => {
    expect(getRowElementIndex(0)).toBe(0)
    expect(getMenuElementIndex(0)).toBe(1)
    expect(getRowElementIndex(2)).toBe(4)
    expect(getMenuElementIndex(2)).toBe(5)
  })
})

describe('createListFocusModel last-focused persistence', () => {
  test('remembers the last focused ordinal across exit and resumes on enter', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx)
    model.trackFocusedOrdinal(ctx, 2)
    model.exit(ctx)
    expect(readState()).toEqual({ entered: false, focusedIndex: -1 })

    model.enter(ctx)
    expect(readState()).toEqual({ entered: true, focusedIndex: 2 })
    expect(ctx.get(model.focusRequestAtom)).toBe(2)
  })

  test('an explicit start index wins over the remembered ordinal', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx, 2)
    model.exit(ctx)
    model.enter(ctx, 0)

    expect(readState()).toEqual({ entered: true, focusedIndex: 0 })
  })

  test('remembers roving moves as the last focused element', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx)
    model.moveNext(ctx)
    model.exit(ctx)
    model.enter(ctx)

    expect(readState()).toEqual({ entered: true, focusedIndex: 1 })
  })

  test('dismiss clears the remembered ordinal so a fresh sheet starts at the top', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx, 2)
    model.dismiss(ctx)
    model.enter(ctx)

    expect(readState()).toEqual({ entered: true, focusedIndex: 0 })
  })

  test('remembers nothing before the first entry', () => {
    const { ctx, model, readState } = createFixture()

    model.enter(ctx)

    expect(readState()).toEqual({ entered: true, focusedIndex: 0 })
  })

  test('shrinking the roster clamps the remembered ordinal and an empty roster clears it', () => {
    const { ctx, model, readState } = createFixture(4)

    model.enter(ctx, 3)
    model.exit(ctx)
    model.setElementCount(ctx, 2)
    model.enter(ctx)
    expect(readState()).toEqual({ entered: true, focusedIndex: 1 })

    model.exit(ctx)
    model.setElementCount(ctx, 0)
    model.setElementCount(ctx, 4)
    model.enter(ctx)
    expect(readState()).toEqual({ entered: true, focusedIndex: 0 })
  })
})
