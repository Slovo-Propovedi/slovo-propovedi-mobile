import AsyncStorage from '@react-native-async-storage/async-storage'
import { createCtx } from '@reatom/framework'
import { MY_PLAYLISTS } from './localPlaylists'
import { hydrateMyPlaylistsGuarded, myPlaylistsAtom, myPlaylistsLoadedAtom } from './model'

const STORED_PLAYLISTS = [{ id: 'custom', sermonIds: [], sermons: [], title: 'Custom' }]

const countMyPlaylistsReads = () =>
  (AsyncStorage.getItem as jest.Mock).mock.calls.filter(call => call[0] === MY_PLAYLISTS).length

const seedStorage = () => AsyncStorage.setItem(MY_PLAYLISTS, JSON.stringify(STORED_PLAYLISTS))

describe('hydrateMyPlaylistsGuarded', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    await AsyncStorage.clear()
    await seedStorage()
  })

  test('fills the atom from storage on the first call', async () => {
    const ctx = createCtx()

    await hydrateMyPlaylistsGuarded(ctx)

    expect(ctx.get(myPlaylistsLoadedAtom)).toBe(true)
    expect(ctx.get(myPlaylistsAtom).some(playlist => playlist.id === 'custom')).toBe(true)
  })

  test('skips the storage read once the atom is hydrated', async () => {
    const ctx = createCtx()

    await hydrateMyPlaylistsGuarded(ctx)
    const readsAfterFirstCall = countMyPlaylistsReads()
    await hydrateMyPlaylistsGuarded(ctx)

    expect(readsAfterFirstCall).toBe(1)
    expect(countMyPlaylistsReads()).toBe(readsAfterFirstCall)
  })

  test('reuses an atom hydrated before the call without reading storage', async () => {
    const ctx = createCtx()
    myPlaylistsLoadedAtom(ctx, true)

    await hydrateMyPlaylistsGuarded(ctx)

    expect(countMyPlaylistsReads()).toBe(0)
  })
})
