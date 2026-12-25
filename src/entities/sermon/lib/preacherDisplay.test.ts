import { getPreacherInitials, getPreacherShortName } from './preacherDisplay'

describe('getPreacherShortName', () => {
  test('surname plus two initials drops the trailing dot', () => {
    expect(getPreacherShortName('Вовк Андрей Александрович')).toBe('Вовк А.А')
  })

  test('surname plus one initial keeps the dot', () => {
    expect(getPreacherShortName('Иванов Иван')).toBe('Иванов И.')
  })

  test('single token is returned as-is', () => {
    expect(getPreacherShortName('Мадонна')).toBe('Мадонна')
  })

  test('keeps at most two initials', () => {
    expect(getPreacherShortName('Вовк Андрей Александрович Иванович')).toBe('Вовк А.А')
  })

  test('collapses multiple spaces', () => {
    expect(getPreacherShortName('  Вовк   Андрей   Александрович  ')).toBe('Вовк А.А')
  })

  test('empty string returns empty string', () => {
    expect(getPreacherShortName('')).toBe('')
  })

  test('whitespace-only string returns empty string', () => {
    expect(getPreacherShortName('   ')).toBe('')
  })
})

describe('getPreacherInitials', () => {
  test('takes up to two initials without dots', () => {
    expect(getPreacherInitials('Вовк Андрей Александрович')).toBe('АА')
  })

  test('single token yields its first letter', () => {
    expect(getPreacherInitials('Мадонна')).toBe('М')
  })

  test('collapses multiple spaces', () => {
    expect(getPreacherInitials('  Вовк   Андрей  ')).toBe('А')
  })

  test('empty string returns empty string', () => {
    expect(getPreacherInitials('')).toBe('')
  })

  test('whitespace-only string returns empty string', () => {
    expect(getPreacherInitials(' \t ')).toBe('')
  })
})
