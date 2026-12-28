import { parsePreacherTarget } from './parsePreacherTarget'

const PREACHER_ID = '0190f3f0-5b7c-7a2d-8d0e-1c2b3a4d5e6f'
const ARTIST = 'Вовк Андрей Александрович'

describe('parsePreacherTarget', () => {
  test('prefers a valid preacher uuid param', () => {
    expect(parsePreacherTarget({ artist: ARTIST, preacher: PREACHER_ID })).toEqual({
      preacher: PREACHER_ID,
    })
  })

  test('falls back to the artist param when the preacher param is absent', () => {
    expect(parsePreacherTarget({ artist: `  ${ARTIST}  ` })).toEqual({ artist: ARTIST })
  })

  test('falls back to the artist param when the preacher param is not a uuid', () => {
    expect(parsePreacherTarget({ artist: ARTIST, preacher: 'not-a-uuid' })).toEqual({
      artist: ARTIST,
    })
  })

  test('returns null when neither param can name a preacher', () => {
    expect(parsePreacherTarget({})).toBeNull()
    expect(parsePreacherTarget({ artist: '   ' })).toBeNull()
  })
})
