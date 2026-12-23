import { createCtx } from '@reatom/framework'
import { act, screen } from '@testing-library/react-native'
import { Platform, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import { isKeyboardFocusAtom } from '../../lib/focus-visibility/isKeyboardFocus'
import {
  createListFocusModel,
  type ListFocusModel,
} from '../../lib/list-navigation/createListFocusModel'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { RADIUSES } from '../theme/themed'
import { ListFocusContainer } from './ListFocusContainer'
import { ListFocusHintChip } from './ListFocusHintChip'
import { useListFocusViewportMeasurement } from './listFocusViewport'

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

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

const findLayerStyle = (node: unknown): StyleProp<ViewStyle> | undefined => {
  let current = node as { parent?: unknown; props?: { style?: StyleProp<ViewStyle> } } | null
  while (current) {
    const style = StyleSheet.flatten(current.props?.style)
    if (style?.position === 'absolute' && style?.zIndex === 2) return style
    current = current.parent as typeof current
  }
  return undefined
}

const findCapsuleStyle = (node: unknown): Record<string, unknown> | undefined => {
  let current = node as { parent?: unknown; props?: { style?: StyleProp<ViewStyle> } } | null
  while (current) {
    const style = StyleSheet.flatten(current.props?.style) as Record<string, unknown> | undefined
    if (style?.flexDirection === 'row' && style?.borderRadius === RADIUSES.round) return style
    current = current.parent as typeof current
  }
  return undefined
}

const MeasuredChip = ({ model, topInset }: { model: ListFocusModel; topInset?: number }) => {
  const { onLayout, viewport } = useListFocusViewportMeasurement()

  return (
    <ListFocusContainer viewport={viewport} bindings={{ onKeyDown: jest.fn() }}>
      <View onLayout={onLayout} testID='list-viewport' />
      <ListFocusHintChip model={model} topInset={topInset} />
    </ListFocusContainer>
  )
}

const createFixture = () => {
  const ctx = createCtx()
  const model = createListFocusModel(2)

  return {
    ctx,
    model,
    renderChip: (
      options:
        | {
            topInset?: number
            webHints?: readonly { action: string; key: string }[]
            webVisible?: boolean
          }
        | number = {},
    ) => {
      const { topInset, webHints, webVisible } =
        typeof options === 'number' ? { topInset: options } : options

      return renderWithProviders(
        <ListFocusHintChip
          model={model}
          topInset={topInset}
          webHints={webHints}
          webVisible={webVisible}
        />,
        { ctx },
      )
    },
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

  describe('web keyboard hints', () => {
    const WEB_HINTS = [
      { action: 'к плееру', key: 'Tab' },
      { action: 'по списку', key: '↑/↓' },
    ] as const

    const renderWebChip = async ({
      isKeyboardFocus = true,
      modelEntered = true,
      webVisible,
    }: { isKeyboardFocus?: boolean; modelEntered?: boolean; webVisible?: boolean } = {}) => {
      const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
      try {
        const { ctx, model, renderChip } = createFixture()
        isKeyboardFocusAtom(ctx, isKeyboardFocus)
        if (modelEntered) model.enter(ctx)

        return await renderChip({ webHints: WEB_HINTS, webVisible })
      } finally {
        restorePlatform.restore()
      }
    }

    test('renders the region hints only while the list is entered and keyboard-armed', async () => {
      await renderWebChip()

      expect(screen.getByText('Tab')).toBeTruthy()
      expect(screen.getByText('к плееру')).toBeTruthy()
      expect(screen.getByText('↑/↓')).toBeTruthy()
      expect(screen.getByText('по списку')).toBeTruthy()
    })

    test('stays hidden when pointer input disarms the keyboard modality', async () => {
      await renderWebChip({ isKeyboardFocus: false })

      expect(screen.queryByText('Tab')).toBeNull()
      expect(screen.queryByText('к плееру')).toBeNull()
    })

    test('stays hidden while focus is outside the region', async () => {
      await renderWebChip({ modelEntered: false })

      expect(screen.queryByText('Tab')).toBeNull()
    })

    test('shows when a focus-within override marks the region active without an entered model', async () => {
      await renderWebChip({ modelEntered: false, webVisible: true })

      expect(screen.getByText('Tab')).toBeTruthy()
      expect(screen.getByText('↑/↓')).toBeTruthy()
    })

    test('hides when a focus-within override marks the region inactive', async () => {
      await renderWebChip({ modelEntered: true, webVisible: false })

      expect(screen.queryByText('Tab')).toBeNull()
    })

    test('keeps the longest multi-item chip within the available width, truncating the trailing wording', async () => {
      const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
      try {
        const { ctx, model, renderChip } = createFixture()
        isKeyboardFocusAtom(ctx, true)
        model.enter(ctx)
        const longest = [
          { action: 'к плееру', key: 'Tab' },
          { action: 'между слайдерами', key: '↑/↓' },
          { action: 'между карточками', key: '←/→' },
        ]
        const betweenCards = 'между карточками'
        await renderChip({ webHints: longest })

        for (const hint of longest) {
          expect(screen.getByText(hint.action)).toBeTruthy()
          expect(screen.getByText(hint.key)).toBeTruthy()
        }
        const capsuleStyle = findCapsuleStyle(screen.getByText(betweenCards))
        expect(capsuleStyle).toBeDefined()
        expect(capsuleStyle?.width).toBeUndefined()
        expect(capsuleStyle?.maxWidth).toBe('100%')
        expect(capsuleStyle?.overflow).toBeUndefined()
        expect(screen.getByText(betweenCards).props.numberOfLines).toBe(1)
        expect(screen.getByText(betweenCards).props.ellipsizeMode).toBe('tail')
        expect(screen.getByText('↑/↓').props.numberOfLines).toBeUndefined()
      } finally {
        restorePlatform.restore()
      }
    })
  })

  test('anchors both hint states to the reported list viewport', async () => {
    replaceIsTV(true)
    const { ctx, model } = createFixture()
    model.setContainerFocused(ctx, true)
    const { getByTestId } = await renderWithProviders(
      <MeasuredChip model={model} topInset={24} />,
      { ctx },
    )

    await act(async () => {
      getByTestId('list-viewport').props.onLayout({
        nativeEvent: { layout: { height: 220, width: 300, x: 12, y: 140 } },
      })
    })

    expect(findLayerStyle(screen.getByText('Ок'))).toMatchObject({
      left: 12,
      top: 164,
      width: 300,
    })

    await act(async () => {
      model.enter(ctx)
    })

    expect(screen.getByText('Назад')).toBeTruthy()
    expect(findLayerStyle(screen.getByText('Назад'))).toMatchObject({
      left: 12,
      top: 164,
      width: 300,
    })
  })
})
