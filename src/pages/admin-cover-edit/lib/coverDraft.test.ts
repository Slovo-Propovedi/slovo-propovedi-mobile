import { type APITypes } from 'shared/api'
import { coversMocks } from 'shared/api/generated'
import { buildCoverUpdateBody, isCoverDirty } from './coverDraft'

const cover = (overrides: Partial<APITypes.CoverDto> = {}): APITypes.CoverDto =>
  coversMocks.getCoversControllerFindOneResponseMock(overrides)

const draftsOf = (serverCover: APITypes.CoverDto) => ({
  bottomColor: serverCover.bottomColor,
  primaryColor: serverCover.primaryColor,
})

describe('isCoverDirty', () => {
  test('ignores surrounding whitespace in the label', () => {
    const serverCover = cover({ label: 'Пасха' })

    expect(
      isCoverDirty({
        cover: serverCover,
        drafts: draftsOf(serverCover),
        label: '  Пасха  ',
        pendingBlurhash: null,
      }),
    ).toBe(false)
  })
})

describe('buildCoverUpdateBody', () => {
  test('trims the label before sending it', () => {
    const serverCover = cover({ label: null })

    const body = buildCoverUpdateBody({
      cover: serverCover,
      drafts: draftsOf(serverCover),
      label: '  Пасха 2026  ',
      pendingBlurhash: null,
    })

    expect(body.label).toBe('Пасха 2026')
  })

  test('sends null when the trimmed label is empty', () => {
    const serverCover = cover({ label: 'Старое' })

    const body = buildCoverUpdateBody({
      cover: serverCover,
      drafts: draftsOf(serverCover),
      label: '   ',
      pendingBlurhash: null,
    })

    expect(body.label).toBeNull()
  })
})
