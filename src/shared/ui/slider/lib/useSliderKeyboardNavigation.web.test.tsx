import { renderHook } from '@testing-library/react-native'
import { createKeyDownEvent } from '../../../lib/testing'
import { type GlideByStep } from './sliderScroll.types'
import { useSliderKeyboardNavigation } from './useSliderKeyboardNavigation.web'

const renderNavigation = async ({
  glideByStep = jest.fn<boolean, [string]>(() => true),
  isSuspended = false,
}: {
  glideByStep?: GlideByStep
  isSuspended?: boolean
} = {}) => {
  const glideByStepRef = { current: glideByStep }
  const { result } = await renderHook(() =>
    useSliderKeyboardNavigation({ glideByStepRef, isSuspended }),
  )

  return { glideByStep, onKeyDown: result.current.onKeyDown }
}

describe('useSliderKeyboardNavigation (web)', () => {
  test('glides to the next snap offset on ArrowRight', async () => {
    const { glideByStep, onKeyDown } = await renderNavigation()
    const event = createKeyDownEvent('ArrowRight')

    onKeyDown?.(event)

    expect(glideByStep).toHaveBeenCalledWith('next')
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(event.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('glides to the previous snap offset on ArrowLeft', async () => {
    const { glideByStep, onKeyDown } = await renderNavigation()
    const event = createKeyDownEvent('ArrowLeft')

    onKeyDown?.(event)

    expect(glideByStep).toHaveBeenCalledWith('previous')
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(event.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('leaves a key at the end of the run to the page', async () => {
    const glideByStep = jest.fn((_direction: string) => false)
    const { onKeyDown } = await renderNavigation({ glideByStep })
    const event = createKeyDownEvent('ArrowLeft')

    onKeyDown?.(event)

    expect(glideByStep).toHaveBeenCalledWith('previous')
    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(event.stopPropagation).not.toHaveBeenCalled()
  })

  test('ignores keys it does not own', async () => {
    const { glideByStep, onKeyDown } = await renderNavigation()
    const event = createKeyDownEvent('ArrowUp')

    onKeyDown?.(event)

    expect(glideByStep).not.toHaveBeenCalled()
    expect(event.preventDefault).not.toHaveBeenCalled()
  })

  test('stays inert while the expanded player owns the keyboard', async () => {
    const { glideByStep, onKeyDown } = await renderNavigation({ isSuspended: true })
    const event = createKeyDownEvent('ArrowRight')

    onKeyDown?.(event)

    expect(glideByStep).not.toHaveBeenCalled()
    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(event.stopPropagation).not.toHaveBeenCalled()
  })

  test('ignores a foreign event that has no key', async () => {
    const { glideByStep, onKeyDown } = await renderNavigation()

    expect(() => onKeyDown?.(null)).not.toThrow()
    expect(glideByStep).not.toHaveBeenCalled()
  })
})
