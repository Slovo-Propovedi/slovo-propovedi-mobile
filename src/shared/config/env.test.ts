import { resolveWebUrl } from './env'

describe('resolveWebUrl', () => {
  test('derives http for localhost with a port', () => {
    expect(resolveWebUrl('localhost:3000')).toBe('http://localhost:3000')
  })

  test('derives http for bare localhost', () => {
    expect(resolveWebUrl('localhost')).toBe('http://localhost')
  })

  test('derives http for 127.0.0.1 with a port', () => {
    expect(resolveWebUrl('127.0.0.1:8081')).toBe('http://127.0.0.1:8081')
  })

  test('derives https for a deployed host', () => {
    expect(resolveWebUrl('app.slovo-propovedi.ru')).toBe('https://app.slovo-propovedi.ru')
  })
})
