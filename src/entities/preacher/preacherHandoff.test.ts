import { createCtx } from '@reatom/framework'
import { type PreacherIdentity } from 'shared/routing'
import {
  findPreacherHandoff,
  preacherHandoffAtom,
  rememberPreacherHandoff,
} from './preacherHandoff'

const buildIdentity = (id: string, name = `Проповедник ${id}`): PreacherIdentity => ({
  avatar: null,
  id,
  name,
})

describe('preacher handoff', () => {
  test('remembers an identity keyed by preacher id', () => {
    const ctx = createCtx()
    const identity = buildIdentity('p1')

    rememberPreacherHandoff(ctx, identity)

    expect(ctx.get(preacherHandoffAtom).p1).toBe(identity)
  })

  test('finds a handed-over identity by preacher uuid', () => {
    const ctx = createCtx()
    const identity = buildIdentity('p1')
    rememberPreacherHandoff(ctx, identity)

    expect(findPreacherHandoff(ctx.get(preacherHandoffAtom), { preacher: 'p1' })).toBe(identity)
  })

  test('finds a handed-over identity by normalized artist name', () => {
    const ctx = createCtx()
    const identity = buildIdentity('p1', '  Иван Златоуст ')
    rememberPreacherHandoff(ctx, identity)

    expect(findPreacherHandoff(ctx.get(preacherHandoffAtom), { artist: 'иван златоуст' })).toBe(
      identity,
    )
  })

  test('returns undefined for an unknown preacher', () => {
    const ctx = createCtx()
    rememberPreacherHandoff(ctx, buildIdentity('p1'))

    expect(findPreacherHandoff(ctx.get(preacherHandoffAtom), { preacher: 'unknown' })).toBe(
      undefined,
    )
    expect(findPreacherHandoff(ctx.get(preacherHandoffAtom), { artist: 'другой' })).toBe(undefined)
  })

  test('keeps at most eight identities and evicts the oldest first', () => {
    const ctx = createCtx()
    for (let index = 0; index < 10; index += 1)
      rememberPreacherHandoff(ctx, buildIdentity(`p${index}`))

    expect(Object.keys(ctx.get(preacherHandoffAtom))).toEqual([
      'p2',
      'p3',
      'p4',
      'p5',
      'p6',
      'p7',
      'p8',
      'p9',
    ])
  })

  test('re-remembering identifies the preacher as the newest entry', () => {
    const ctx = createCtx()
    const first = buildIdentity('p1')
    rememberPreacherHandoff(ctx, buildIdentity('p2'))
    rememberPreacherHandoff(ctx, first)

    expect(Object.keys(ctx.get(preacherHandoffAtom))).toEqual(['p2', 'p1'])
  })
})
