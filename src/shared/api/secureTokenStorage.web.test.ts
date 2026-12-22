import { createEncryptedStore } from '../lib/encrypted-store/createEncryptedStore'
import { secureTokenStorage } from './secureTokenStorage.web'
import { SECURE_ACCESS_TOKEN_KEY, SECURE_REFRESH_TOKEN_KEY } from './secureTokenStorageShared'

jest.mock('../lib/indexed-db/indexedDbRequest', () => {
  const databases = new Map<string, Map<string, Map<string, unknown>>>()

  return {
    isIndexedDbAvailable: () => true,
    openDatabase: async (databaseName: string, storeNames: string[]) => {
      const stores = databases.get(databaseName) ?? new Map<string, Map<string, unknown>>()
      databases.set(databaseName, stores)
      storeNames.forEach(name => {
        if (!stores.has(name)) stores.set(name, new Map())
      })

      return {
        close: () => undefined,
        transaction: (storeName: string) => ({
          objectStore: () => {
            const entries = stores.get(storeName)
            if (!entries) throw new Error(`Unknown store: ${storeName}`)

            return {
              clear: () => {
                entries.clear()
                return { result: undefined }
              },
              delete: (key: string) => {
                entries.delete(key)
                return { result: undefined }
              },
              get: (key: string) => ({ result: entries.get(key) }),
              put: (value: unknown, key: string) => {
                entries.set(key, value)
                return { result: key }
              },
            }
          },
        }),
      }
    },
    requestResult: (request: { result: unknown }) => Promise.resolve(request.result),
  }
})

const ACCESS_TOKEN = 'access-token'
const REFRESH_TOKEN = 'refresh-token'

describe('secureTokenStorage (web)', () => {
  test('setTokens on a fresh store keeps both tokens readable after reload', async () => {
    await secureTokenStorage.setTokens(ACCESS_TOKEN, REFRESH_TOKEN)

    const reloaded = createEncryptedStore('slovo_secure_storage')
    await expect(reloaded.read(SECURE_ACCESS_TOKEN_KEY)).resolves.toBe(ACCESS_TOKEN)
    await expect(reloaded.read(SECURE_REFRESH_TOKEN_KEY)).resolves.toBe(REFRESH_TOKEN)
  })
})
