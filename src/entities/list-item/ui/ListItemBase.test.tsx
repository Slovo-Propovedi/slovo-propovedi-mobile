import { screen } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { ListItemBase } from './ListItemBase'

const TITLE = 'Плейлист'

const renderRow = async (props: Partial<React.ComponentProps<typeof ListItemBase>> = {}) =>
  renderWithProviders(<ListItemBase title={TITLE} onPress={jest.fn()} {...props} />)

describe('<ListItemBase>', () => {
  const getRow = () => screen.getByRole('button', { name: TITLE })

  test('without the listFocus prop keeps the default tab semantics and flat fill', async () => {
    await renderRow()

    expect(getRow().props.tabIndex).toBeUndefined()
    expect(getRow().props.focusable).toBe(true)
    expect(StyleSheet.flatten(getRow().props.style).backgroundColor).toBeUndefined()
  })

  test('applies the roving tab stop and the highlight from listFocus', async () => {
    await renderRow({ listFocus: { highlighted: true, tabIndex: 0 } })

    expect(getRow().props.tabIndex).toBe(0)
    expect(StyleSheet.flatten(getRow().props.style).backgroundColor).toBeTruthy()
  })

  test('keeps a gated row flat while it is not the roved element', async () => {
    await renderRow({ listFocus: { highlighted: false, tabIndex: -1 } })

    expect(getRow().props.tabIndex).toBe(-1)
    expect(StyleSheet.flatten(getRow().props.style).backgroundColor).toBeUndefined()
  })

  test('keeps the row unfocusable while the TV list is closed', async () => {
    await renderRow({
      listFocus: { highlighted: false, native: { focusable: false }, tabIndex: -1 },
    })

    expect(getRow().props.focusable).toBe(false)
  })

  test('opens the row once the TV list is entered', async () => {
    await renderRow({
      listFocus: { highlighted: true, native: { focusable: true }, tabIndex: -1 },
    })

    expect(getRow().props.focusable).toBe(true)
  })

  test('requests native TV focus for the entry row only', async () => {
    await renderRow({
      listFocus: {
        highlighted: false,
        native: { focusable: true, hasTVPreferredFocus: true },
        tabIndex: -1,
      },
    })

    expect(getRow().props.hasTVPreferredFocus).toBe(true)
  })

  describe('web focus outline', () => {
    afterEach(() => {
      jest.restoreAllMocks()
    })

    test('wraps a gated row in a listitem while keeping the button row', async () => {
      jest.replaceProperty(Platform, 'OS', 'web')
      const { container } = await renderRow({ listFocus: { highlighted: false, tabIndex: -1 } })

      const listItems = container.queryAll(
        node => (node.props as { role?: string }).role === 'listitem',
      )
      expect(listItems).toHaveLength(1)
      expect(screen.getByRole('button', { name: TITLE })).toBeTruthy()
    })

    test('suppresses the UA outline on a gated row', async () => {
      jest.replaceProperty(Platform, 'OS', 'web')
      await renderRow({ listFocus: { highlighted: false, tabIndex: -1 } })

      expect(StyleSheet.flatten(getRow().props.style)).toMatchObject({ outlineStyle: 'none' })
    })

    test('suppresses the UA outline on an ungated row too (shared focus ring owns it)', async () => {
      jest.replaceProperty(Platform, 'OS', 'web')
      await renderRow()

      // All web controls now draw the shared FocusRing through PressableButton,
      // so the browser ring is suppressed even when no list gate is attached.
      expect(StyleSheet.flatten(getRow().props.style)).toMatchObject({ outlineStyle: 'none' })
    })
  })
})
