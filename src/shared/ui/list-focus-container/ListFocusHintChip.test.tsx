import { createCtx } from '@reatom/framework'
import { screen } from '@testing-library/react-native'
import { Platform, type StyleProp, StyleSheet, type ViewStyle } from 'react-native'
import { createListFocusModel } from '../../lib/list-navigation/createListFocusModel'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { ListFocusHintChip } from './ListFocusHintChip'

const replaceIsTV = (isTV: boolean) => jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(isTV)

const findBottom = (node: unknown): number | undefined => {
  let current = node as { parent?: unknown; props?: { style?: StyleProp<ViewStyle> } } | null
  while (current) {
    const bottom = StyleSheet.flatten(current.props?.style)?.bottom
    if (typeof bottom === 'number') return bottom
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
    renderChip: (bottomInset?: number) =>
      renderWithProviders(<ListFocusHintChip model={model} bottomInset={bottomInset} />, { ctx }),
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

  test('points at Back once the list is entered', async () => {
    replaceIsTV(true)
    const { ctx, model, renderChip } = createFixture()
    model.setContainerFocused(ctx, true)
    model.enter(ctx)
    await renderChip()

    expect(screen.getByText('Назад')).toBeTruthy()
    expect(screen.getByText('выйти из списка')).toBeTruthy()
    expect(screen.queryByText('Ок')).toBeNull()
  })

  test('stays hidden while the wrapper is neither focused nor entered', async () => {
    replaceIsTV(true)
    const { renderChip } = createFixture()
    await renderChip()

    expect(screen.queryByText('Ок')).toBeNull()
    expect(screen.queryByText('Назад')).toBeNull()
  })

  test('keeps pointing at Back when a focused wrapper is also entered', async () => {
    replaceIsTV(true)
    const { ctx, model, renderChip } = createFixture()
    model.enter(ctx)
    model.setContainerFocused(ctx, true)
    await renderChip()

    expect(screen.getByText('Назад')).toBeTruthy()
    expect(screen.queryByText('Ок')).toBeNull()
  })

  test('sits at the caller-provided distance from the list bottom', async () => {
    replaceIsTV(true)
    const { ctx, model, renderChip } = createFixture()
    model.setContainerFocused(ctx, true)

    await renderChip(128)

    // The chip is pinned to the list viewport bottom; consumers pass the bottom
    // chrome reserve so the floating tab bar/mini player never frost its text.
    expect(findBottom(screen.getByText('Ок'))).toBe(128)
  })

  test('defaults to the token gutter when no offset is provided', async () => {
    replaceIsTV(true)
    const { ctx, model, renderChip } = createFixture()
    model.setContainerFocused(ctx, true)

    await renderChip()

    expect(findBottom(screen.getByText('Ок'))).toBe(16)
  })
})
