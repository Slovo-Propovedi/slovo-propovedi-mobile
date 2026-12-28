import { ENV } from 'shared/config'
import { buildPreacherPlaylistShareUrl } from './buildPreacherPlaylistShareUrl'

describe('buildPreacherPlaylistShareUrl', () => {
  test('builds the public preacher playlist link with the encoded artist', () => {
    expect(buildPreacherPlaylistShareUrl('Вовк Андрей Александрович')).toBe(
      `${ENV.webUrl}/listen/preacher-playlist?artist=${encodeURIComponent(
        'Вовк Андрей Александрович',
      )}`,
    )
  })

  test('encodes reserved characters in the artist name', () => {
    const artist = 'Иоанн & Павел?=1/2'

    expect(buildPreacherPlaylistShareUrl(artist)).toBe(
      `${ENV.webUrl}/listen/preacher-playlist?artist=${encodeURIComponent(artist)}`,
    )
  })
})
