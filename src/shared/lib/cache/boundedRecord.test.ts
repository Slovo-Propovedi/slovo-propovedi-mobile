import { putBoundedEntry } from './boundedRecord'

describe('putBoundedEntry', () => {
  test('evicts the oldest entries beyond the bound', () => {
    let bounded = putBoundedEntry({}, 'a', 1, 2)
    bounded = putBoundedEntry(bounded, 'b', 2, 2)
    bounded = putBoundedEntry(bounded, 'c', 3, 2)

    expect(Object.keys(bounded)).toEqual(['b', 'c'])
  })

  test('treats a re-inserted key as the newest entry', () => {
    let bounded = putBoundedEntry({}, 'a', 1, 2)
    bounded = putBoundedEntry(bounded, 'b', 2, 2)
    bounded = putBoundedEntry(bounded, 'a', 10, 2)

    expect(Object.keys(bounded)).toEqual(['b', 'a'])
    expect(bounded.a).toBe(10)
  })
})
