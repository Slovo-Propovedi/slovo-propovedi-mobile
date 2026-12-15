import { createCtx } from '@reatom/framework'
import { screen } from '@testing-library/react-native'
import { Platform, type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { createListFocusModel } from '../../lib/list-navigation/createListFocusModel'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { ListFocusHintChip } from './ListFocusHintChip'

const replaceIsTV = (isTV: boolean) => jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(isTV)

const findTop = (node: unknown): number | undefined => {
  let current = node as { parent?: unknown; props?: { style?: StyleProp<ViewStyle> } } | null
  while (current) {
    const top = StyleSheet.flatten(current.props?.style)?.top
    if (typeof top === 'number') return top
    current = current.parent as typeof current
  }
  return undefined
}

const createFixture = () => {
  const ctx = createCtx()
  const model = createListFocusModel(2)

  return {
    ctx,
    model,
    renderChip: (topInset?: number) =>
      renderWithProviders(<ListFocusHintChip model={model} topInset={topInset} />, { ctx }),
  }
}

describe('<ListFocusHintChip>', () => {
  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('renders nothing off TV even on a focused, entered list', async () => {
    replaceIsTV(false)
    const { ctx, model, renderChip } = createFixture()
    model.setContainerFocused(ctx, true)
    model.enter(ctx)

    await renderChip()

    expect(screen.queryByText('Назад')).toBeNull()
    expect(screen.queryByText('Ок')).toBeNull()
  })

  test('asks for OK while the wrapper owns TV focus', async () => {
    replaceIsTV(true)
    const { ctx, model, renderChip } = createFixture()
    model.setContainerFocused(ctx, true)
    await renderChip()

    expect(screen.getByText('Ок')).toBeTruthy()
    expect(screen.getByText('открыть')).toBeTruthy()
  })

  test('shows the sticky exit hint for the whole entered state', async () => {
    replaceIsTV(true)
    const { ctx, model, renderChip } = createFixture()
    model.setContainerFocused(ctx, true)
    model.enter(ctx)
    await renderChip()

    expect(screen.getByText('Назад')).toBeTruthy()
    expect(screen.getByText('выйти')).toBeTruthy()
    expect(screen.queryByText('Ок')).toBeNull()
  })

  test('keeps the exit hint even when the wrapper focus flag was left set', async () => {
    replaceIsTV(true)
    const { ctx, model, renderChip } = createFixture()
    model.enter(ctx)
    model.setContainerFocused(ctx, true)
    await renderChip()

    expect(screen.getByText('Назад')).toBeTruthy()
    expect(screen.queryByText('Ок')).toBeNull()
  })

  test('stays hidden while the wrapper is neither focused nor entered', async () => {
    replaceIsTV(true)
    const { renderChip } = createFixture()
    await renderChip()

    expect(screen.queryByText('Ок')).toBeNull()
    expect(screen.queryByText('Назад')).toBeNull()
  })

  test('sits at the caller-provided distance from the list top', async () => {
    replaceIsTV(true)
    const { ctx, model, renderChip } = createFixture()
    model.setContainerFocused(ctx, true)

    await renderChip(128)

    // The chip is pinned to the list viewport top; consumers pass the top chrome
    // reserve so it floats below the header islands/tab bar, above the list.
    expect(findTop(screen.getByText('Ок'))).toBe(128)
  })

  test('defaults to the token gutter when no offset is provided', async () => {
    replaceIsTV(true)
    const { ctx, model, renderChip } = createFixture()
    model.setContainerFocused(ctx, true)

    await renderChip()

    expect(findTop(screen.getByText('Ок'))).toBe(16)
  })
})
