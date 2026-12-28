import { pluralize } from './pluralize'

const ONE = 'проповедь'
const FEW = 'проповеди'
const MANY = 'проповедей'
const FORMS = [ONE, FEW, MANY] as const

describe('pluralize', () => {
  test.each([
    [1, ONE],
    [2, FEW],
    [5, MANY],
    [11, MANY],
    [12, MANY],
    [14, MANY],
    [21, ONE],
    [22, FEW],
    [25, MANY],
    [100, MANY],
    [101, ONE],
    [0, MANY],
    [111, MANY],
  ])('%i uses %s', (count, expected) => {
    expect(pluralize(count, FORMS)).toBe(expected)
  })
})
