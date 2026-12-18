import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { renderHookWithProviders } from '../../mocks/renderWithProviders'
import { installFakeDom } from '../testing/installFakeDom'
import { useWebFocusWithin } from './useWebFocusWithin'

const REGION_SELECTOR = '[data-testid="slider-root"]'

const createActiveElement = (isInside: boolean) => ({
  closest: (selector: string) => (isInside && selector === REGION_SELECTOR ? {} : null),
})

const fireFocusEvent = async (
  document: ReturnType<typeof installFakeDom>['document'],
  type: 'focusin' | 'focusout',
  activeElement: unknown,
) => {
  Object.defineProperty(document, 'activeElement', {
    configurable: true,
    value: activeElement,
    writable: true,
  })
  await act(async () => {
    document.getListeners(type).forEach(listener => listener())
  })
}

describe('useWebFocusWithin', () => {
  test('tracks focus entering and leaving the selected web region', async () => {
    const dom = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const { result } = await renderHookWithProviders(() => useWebFocusWithin(REGION_SELECTOR))

      expect(result.current).toBe(false)

      await fireFocusEvent(dom.document, 'focusin', createActiveElement(true))
      expect(result.current).toBe(true)

      await fireFocusEvent(dom.document, 'focusout', createActiveElement(false))
      expect(result.current).toBe(false)
    } finally {
      restorePlatform.restore()
      dom.restore()
    }
  })

  test('stays false off web', async () => {
    const { result } = await renderHookWithProviders(() => useWebFocusWithin(REGION_SELECTOR))

    expect(result.current).toBe(false)
  })
})
