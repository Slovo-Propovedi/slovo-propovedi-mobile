import { formatDurationText } from './durationText'

describe('formatDurationText', () => {
  test('formats hours and minutes together', () => {
    expect(formatDurationText(8820)).toBe('2 часа 27 минут')
  })

  test('uses the singular hour form for one hour', () => {
    expect(formatDurationText(3600)).toBe('1 час')
  })

  test('omits zero minutes', () => {
    expect(formatDurationText(7200)).toBe('2 часа')
    expect(formatDurationText(18000)).toBe('5 часов')
  })

  test('formats one hour and plural minutes', () => {
    expect(formatDurationText(3720)).toBe('1 час 2 минуты')
  })

  test('omits zero hours and keeps singular minutes', () => {
    expect(formatDurationText(60)).toBe('1 минута')
    expect(formatDurationText(90)).toBe('1 минута')
  })

  test('formats minute-only durations with plural forms', () => {
    expect(formatDurationText(2700)).toBe('45 минут')
  })

  test('formats one hour and thirty minutes', () => {
    expect(formatDurationText(5400)).toBe('1 час 30 минут')
  })

  test('returns zero minutes for zero seconds', () => {
    expect(formatDurationText(0)).toBe('0 минут')
  })

  test('clamps negative seconds to zero', () => {
    expect(formatDurationText(-120)).toBe('0 минут')
  })

  test('floors partial minutes and fractional seconds', () => {
    expect(formatDurationText(1470)).toBe('24 минуты')
    expect(formatDurationText(90.5)).toBe('1 минута')
  })

  test('applies Russian plural rules around 11-14 and 21', () => {
    expect(formatDurationText(39600)).toBe('11 часов')
    expect(formatDurationText(75600)).toBe('21 час')
    expect(formatDurationText(660)).toBe('11 минут')
    expect(formatDurationText(1260)).toBe('21 минута')
  })
})
