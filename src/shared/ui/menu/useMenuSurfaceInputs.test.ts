import { act } from '@testing-library/react-native'
import { type ViewInstance } from 'react-native'
import { createKeyEvent } from '../../lib/testing/createKeyEvent'
import { renderHookWithProviders } from '../../mocks/renderWithProviders'
import { useMenuSurfaceInputs } from './useMenuSurfaceInputs'

const createNode = () => ({ focus: jest.fn(), setAttribute: jest.fn(), tabIndex: 0 })

const createContainer = (nodes: unknown[]) => {
  const container: {
    contains: (target: unknown) => boolean
    focus: jest.Mock
    querySelectorAll: jest.Mock
    tabIndex: number
  } = {
    contains: target => target === container || nodes.includes(target),
    focus: jest.fn(),
    querySelectorAll: jest.fn(() => nodes),
    tabIndex: 0,
  }

  return container
}

const renderInputs = async () => {
  const surfaceNodeRef = { current: null as null | ViewInstance }
  const pulseMenuJelly = jest.fn()
  const rendered = await renderHookWithProviders(() =>
    useMenuSurfaceInputs({ pulseMenuJelly, surfaceNodeRef, visible: true }),
  )

  return { ...rendered, pulseMenuJelly, surfaceNodeRef }
}

describe('useMenuSurfaceInputs', () => {
  test('writes the surface node into the wheel ref and routes arrow focus from it', async () => {
    const { result, surfaceNodeRef } = await renderInputs()
    const only = createNode()
    const container = createContainer([only])

    await act(async () => {
      result.current.menuProps.ref(container as unknown as ViewInstance)
    })

    expect(surfaceNodeRef.current).toBe(container)

    const down = createKeyEvent({ key: 'ArrowDown', target: only })
    await act(async () => {
      result.current.menuProps.onKeyDown(down)
    })

    // The single-item menu cannot move: the kernel pulse fires with the key.
    expect(surfaceNodeRef.current).toBe(container)
    expect(down.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('Tab on the last item wraps to the first and keeps the key inside the menu', async () => {
    const { result } = await renderInputs()
    const first = createNode()
    const last = createNode()
    const container = createContainer([first, last])

    await act(async () => {
      result.current.menuProps.ref(container as unknown as ViewInstance)
    })
    const tab = createKeyEvent({ key: 'Tab', target: last })
    await act(async () => {
      result.current.menuProps.onKeyDown(tab)
    })

    expect(first.focus).toHaveBeenCalledTimes(1)
    expect(tab.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('forwards the blocked direction to the pulse primitive', async () => {
    const { pulseMenuJelly, result } = await renderInputs()
    const only = createNode()
    const container = createContainer([only])

    await act(async () => {
      result.current.menuProps.ref(container as unknown as ViewInstance)
    })
    await act(async () => {
      result.current.menuProps.onKeyDown(createKeyEvent({ key: 'ArrowUp', target: only }))
    })

    expect(pulseMenuJelly).toHaveBeenCalledWith('up')
  })
})
