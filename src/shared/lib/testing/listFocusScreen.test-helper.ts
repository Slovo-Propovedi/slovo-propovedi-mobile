import { act, screen } from '@testing-library/react-native'
import { type TestInstance } from 'test-renderer'
import { createKeyDownEvent } from './createKeyEvent'

/**
 * Finds the focusable host row wrapping the given text in a rendered list.
 * @param text - Visible row label.
 * @param index - Index among repeated matches.
 * @returns The host instance carrying the row's roving tab stop.
 */
export const findRowedElement = (text: string, index = 0): TestInstance => {
  const match = screen.getAllByText(text)[index]
  if (match === undefined) throw new Error(`rendered text "${text}" was not found`)

  let node: null | TestInstance = match.parent
  while (node !== null && node.props.tabIndex === undefined) node = node.parent

  if (node === null) throw new Error(`focusable row "${text}" was not rendered`)

  return node
}

/**
 * Finds the rendered list container (the element owning the shared list keys).
 * @returns The container host instance.
 */
export const findListFocusContainer = (): TestInstance => {
  const container = screen.root?.queryAll(node => typeof node.props.onKeyDown === 'function')[0]
  if (container === undefined) throw new Error('list focus container was not rendered')

  return container
}

/**
 * Dispatches one shared list key on the rendered container.
 * @param key - DOM key to press.
 * @returns The key event for preventDefault/stopPropagation assertions.
 */
export const pressListFocusKey = async (key: string) => {
  const event = createKeyDownEvent(key)
  await act(async () => {
    findListFocusContainer().props.onKeyDown(event)
  })

  return event
}
