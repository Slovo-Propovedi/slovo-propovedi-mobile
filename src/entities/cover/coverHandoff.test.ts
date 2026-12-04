import { createCtx } from '@reatom/framework'
import { type APITypes } from 'shared/api'
import { coverHandoffAtom, forgetCoverHandoff, rememberCoverHandoff } from './coverHandoff'

const makeCover = (id: string): APITypes.CoverDto => ({
  blurhash: null,
  bottomColor: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  fileName: `${id}.jpg`,
  fileUploadedAt: null,
  fileUrl: `https://cdn.test/${id}.jpg`,
  id,
  imageHeight: 100,
  imageWidth: 200,
  label: null,
  primaryColor: null,
})

const rememberAll = (ctx: ReturnType<typeof createCtx>, ids: string[]) => {
  for (const id of ids) rememberCoverHandoff(ctx, makeCover(id))
}

describe('cover handoff', () => {
  test('keeps at most eight covers and evicts the oldest', () => {
    const ctx = createCtx()
    rememberAll(ctx, ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'])

    expect(Object.keys(ctx.get(coverHandoffAtom))).toEqual([
      'c2',
      'c3',
      'c4',
      'c5',
      'c6',
      'c7',
      'c8',
      'c9',
    ])
  })

  test('treats a re-navigated cover as the newest entry', () => {
    const ctx = createCtx()
    rememberAll(ctx, ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'])
    rememberAll(ctx, ['c1', 'c9'])

    const ids = Object.keys(ctx.get(coverHandoffAtom))

    expect(ids).not.toContain('c2')
    expect(ids).toContain('c1')
    expect(ids).toContain('c9')
  })

  test('forgets a cover once its absence is confirmed', () => {
    const ctx = createCtx()
    rememberCoverHandoff(ctx, makeCover('c1'))

    forgetCoverHandoff(ctx, 'c1')

    expect(ctx.get(coverHandoffAtom).c1).toBeUndefined()
  })
})
