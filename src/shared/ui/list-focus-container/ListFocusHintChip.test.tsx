import { createCtx } from '@reatom/framework'
import { screen } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { createListFocusModel } from '../../lib/list-navigation/createListFocusModel'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { ListFocusHintChip } from './ListFocusHintChip'

const replaceIsTV = (isTV: boolean) => jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(isTV)

const createFixture = () => {
  const ctx = createCtx()
  const model = createListFocusModel(2)

  return {
    ctx,
    model,
    renderChip: () => renderWithProviders(<ListFocusHintChip model={model} />, { ctx }),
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
})
