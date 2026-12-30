import { isTvArtifactTarget } from './isTvArtifactTarget'

describe('isTvArtifactTarget', () => {
  test('treats a .tv applicationId as a TV target without consulting the platform', async () => {
    const isTV = jest.fn(() => false)

    await expect(
      isTvArtifactTarget({ getApplicationId: async () => 'ru.slovopropovedi.tv', isTV }),
    ).resolves.toBe(true)
    expect(isTV).not.toHaveBeenCalled()
  })

  test.each([
    { expected: true, isTVValue: true },
    { expected: false, isTVValue: false },
  ])(
    'falls back to the platform flag for a phone applicationId (isTV=$isTVValue)',
    async ({ expected, isTVValue }) => {
      const isTV = jest.fn(() => isTVValue)

      await expect(
        isTvArtifactTarget({ getApplicationId: async () => 'ru.slovopropovedi', isTV }),
      ).resolves.toBe(expected)
      expect(isTV).toHaveBeenCalledTimes(1)
    },
  )

  test.each([
    { expected: true, isTVValue: true },
    { expected: false, isTVValue: false },
  ])(
    'falls back to the platform flag when the applicationId is unavailable (isTV=$isTVValue)',
    async ({ expected, isTVValue }) => {
      const isTV = jest.fn(() => isTVValue)

      await expect(isTvArtifactTarget({ getApplicationId: async () => null, isTV })).resolves.toBe(
        expected,
      )
      expect(isTV).toHaveBeenCalledTimes(1)
    },
  )
})
