import { isCaretAtEdge, resolveSearchFieldArrowOutcome } from './searchFieldArrowOutcome'

describe('isCaretAtEdge', () => {
  test('treats an empty field as sitting at both edges', () => {
    expect(isCaretAtEdge(undefined, 0, 'start')).toBe(true)
    expect(isCaretAtEdge(undefined, 0, 'end')).toBe(true)
  })

  test('requires a collapsed caret at the requested edge', () => {
    expect(isCaretAtEdge({ end: 0, start: 0 }, 4, 'start')).toBe(true)
    expect(isCaretAtEdge({ end: 0, start: 0 }, 4, 'end')).toBe(false)
    expect(isCaretAtEdge({ end: 4, start: 4 }, 4, 'end')).toBe(true)
    expect(isCaretAtEdge({ end: 2, start: 2 }, 4, 'end')).toBe(false)
    expect(isCaretAtEdge({ end: 4, start: 0 }, 4, 'end')).toBe(false)
    expect(isCaretAtEdge({ end: 4, start: 0 }, 4, 'start')).toBe(false)
    expect(isCaretAtEdge(undefined, 4, 'start')).toBe(false)
  })
})

describe('resolveSearchFieldArrowOutcome', () => {
  test('walks the caret to the start on Up and leaves from the start', () => {
    expect(resolveSearchFieldArrowOutcome('up', { end: 2, start: 2 }, 4)).toBe('move-to-start')
    expect(resolveSearchFieldArrowOutcome('up', { end: 0, start: 0 }, 4)).toBe('leave')
    expect(resolveSearchFieldArrowOutcome('up', undefined, 0)).toBe('leave')
  })

  test('walks the caret to the end on Down and leaves from the end', () => {
    expect(resolveSearchFieldArrowOutcome('down', { end: 2, start: 2 }, 4)).toBe('move-to-end')
    expect(resolveSearchFieldArrowOutcome('down', { end: 4, start: 4 }, 4)).toBe('leave')
    expect(resolveSearchFieldArrowOutcome('down', undefined, 0)).toBe('leave')
  })

  test('leaves Right to native until the caret sits at the very end', () => {
    expect(resolveSearchFieldArrowOutcome('right', { end: 2, start: 2 }, 4)).toBe('none')
    expect(resolveSearchFieldArrowOutcome('right', { end: 0, start: 0 }, 4)).toBe('none')
    expect(resolveSearchFieldArrowOutcome('right', { end: 4, start: 4 }, 4)).toBe('leave')
    expect(resolveSearchFieldArrowOutcome('right', undefined, 0)).toBe('leave')
  })
})
