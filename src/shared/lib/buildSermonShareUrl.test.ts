import { ENV } from '../config/env'
import { buildSermonShareUrl } from './sermonShare'

describe('buildSermonShareUrl', () => {
  test('builds the App Links sermon URL with the id in the query', () => {
    const result = buildSermonShareUrl('sermon-1')

    expect(result).toBe(`https://${ENV.webHostname}/listen?sermon=sermon-1`)
  })

  test('URL-encodes the sermon id', () => {
    const result = buildSermonShareUrl('a b/c')

    expect(result).toBe(`https://${ENV.webHostname}/listen?sermon=a%20b%2Fc`)
  })
})
