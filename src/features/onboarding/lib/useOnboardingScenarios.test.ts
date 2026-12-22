import { renderHookWithProviders } from 'shared/mocks'
import { useOnboardingScenarios } from './useOnboardingScenarios'

const mockUseFeatureFlag = jest.fn((_key: string) => false)
const mockIsWideLayout = jest.fn(() => true)
let mockIsNonTouch = false

jest.mock('entities/feature-flags', () => ({
  useFeatureFlag: (key: string) => mockUseFeatureFlag(key),
}))

jest.mock('shared/ui/layout', () => ({ useIsWideLayout: () => mockIsWideLayout() }))

jest.mock('shared/lib/tv', () => {
  const actual = jest.requireActual('shared/lib/tv')

  return {
    ...actual,
    isNonTouchPlatform: () => mockIsNonTouch,
    useNonTouchPlatform: () => mockIsNonTouch,
  }
})

const scenarioIds = (scenarios: Array<{ id: string }>) => scenarios.map(scenario => scenario.id)

describe('useOnboardingScenarios', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseFeatureFlag.mockImplementation(() => false)
    mockIsWideLayout.mockReturnValue(true)
    mockIsNonTouch = false
  })

  test('keeps the read scenario when its flag is on', async () => {
    mockUseFeatureFlag.mockImplementation(() => true)

    const { result } = await renderHookWithProviders(() => useOnboardingScenarios())

    expect(scenarioIds(result.current)).toContain('read')
  })

  test('drops the read scenario when the read flag is off', async () => {
    const { result } = await renderHookWithProviders(() => useOnboardingScenarios())

    expect(scenarioIds(result.current)).not.toContain('read')
  })

  test('always keeps non-flagged scenarios', async () => {
    const { result } = await renderHookWithProviders(() => useOnboardingScenarios())

    expect(scenarioIds(result.current)).toEqual(
      expect.arrayContaining(['listen', 'playlists', 'history', 'offline', 'settings']),
    )
    expect(scenarioIds(result.current)).not.toContain('read')
  })

  test('keeps auto-only scenarios in the picker, ordered last', async () => {
    const { result } = await renderHookWithProviders(() => useOnboardingScenarios())

    const ids = scenarioIds(result.current)
    expect(ids).toContain('welcome')
    expect(ids).toContain('whatsNew')
    expect(ids.slice(-2)).toEqual(['welcome', 'whatsNew'])
  })

  test('hides the whats-new tour from the compact picker', async () => {
    mockIsWideLayout.mockReturnValue(false)

    const { result } = await renderHookWithProviders(() => useOnboardingScenarios())

    const ids = scenarioIds(result.current)
    expect(ids).not.toContain('whatsNew')
    expect(ids).toContain('welcome')
  })

  test('offers the whats-new tour in the wide picker', async () => {
    const { result } = await renderHookWithProviders(() => useOnboardingScenarios())

    expect(scenarioIds(result.current)).toContain('whatsNew')
  })

  test('hides the non-touch scenarios on touch platforms', async () => {
    const { result } = await renderHookWithProviders(() => useOnboardingScenarios())

    const ids = scenarioIds(result.current)
    expect(ids).not.toContain('player-chevrons')
    expect(ids).not.toContain('playlist-search')
    expect(ids).not.toContain('search-heart')
  })

  test('offers the non-touch scenarios on default scope when the platform is non-touch', async () => {
    mockIsNonTouch = true

    const { result } = await renderHookWithProviders(() => useOnboardingScenarios())

    const ids = scenarioIds(result.current)
    expect(ids).toContain('player-chevrons')
    expect(ids).toContain('playlist-search')
    expect(ids).toContain('search-heart')
  })

  test('default scope keeps the screen scenarios and drops the player scope', async () => {
    const { result } = await renderHookWithProviders(() => useOnboardingScenarios('default'))

    const ids = scenarioIds(result.current)
    expect(ids).toEqual(expect.arrayContaining(['listen', 'player']))
    expect(ids).not.toContain('player-intro')
    expect(ids).not.toContain('player-speed')
  })

  test('player scope returns only player-scope scenarios', async () => {
    const { result } = await renderHookWithProviders(() => useOnboardingScenarios('player'))

    expect(scenarioIds(result.current)).toEqual([
      'player-intro',
      'player-description',
      'player-speed',
      'player-sound',
      'player-actions',
    ])
  })
})
