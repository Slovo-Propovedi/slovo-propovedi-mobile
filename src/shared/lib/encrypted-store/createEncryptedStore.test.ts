import { createEncryptedStore } from './createEncryptedStore'

jest.mock('../indexed-db/indexedDbRequest', () => {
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

const KEY_ALPHA = 'alpha'
const KEY_BETA = 'beta'
const VALUE_ALPHA = 'first value'
const VALUE_BETA = 'second value'

describe('createEncryptedStore', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('parallel first writes share one key and decrypt after reload', async () => {
    const store = createEncryptedStore('parallel-writes')
    await Promise.all([store.write(KEY_ALPHA, VALUE_ALPHA), store.write(KEY_BETA, VALUE_BETA)])

    const reloaded = createEncryptedStore('parallel-writes')
    await expect(reloaded.read(KEY_ALPHA)).resolves.toBe(VALUE_ALPHA)
    await expect(reloaded.read(KEY_BETA)).resolves.toBe(VALUE_BETA)
  })

  test('generates exactly one CryptoKey for parallel first writes', async () => {
    const generateKey = jest.spyOn(crypto.subtle, 'generateKey')
    const store = createEncryptedStore('single-key-writes')
    await Promise.all([store.write(KEY_ALPHA, VALUE_ALPHA), store.write(KEY_BETA, VALUE_BETA)])

    expect(generateKey).toHaveBeenCalledTimes(1)
  })

  test('parallel reads on a reloaded instance reuse the persisted key', async () => {
    const writer = createEncryptedStore('parallel-reads')
    await Promise.all([writer.write(KEY_ALPHA, VALUE_ALPHA), writer.write(KEY_BETA, VALUE_BETA)])

    const generateKey = jest.spyOn(crypto.subtle, 'generateKey')
    const restored = createEncryptedStore('parallel-reads')
    const values = await Promise.all([restored.read(KEY_ALPHA), restored.read(KEY_BETA)])

    expect(values).toEqual([VALUE_ALPHA, VALUE_BETA])
    expect(generateKey).not.toHaveBeenCalled()
  })

  test('reuses the persisted key on a reloaded instance without generating a new one', async () => {
    const store = createEncryptedStore('reload-reuse')
    await store.write(KEY_ALPHA, VALUE_ALPHA)

    const generateKey = jest.spyOn(crypto.subtle, 'generateKey')
    const reloaded = createEncryptedStore('reload-reuse')
    await expect(reloaded.read(KEY_ALPHA)).resolves.toBe(VALUE_ALPHA)
    expect(generateKey).not.toHaveBeenCalled()
  })
})
