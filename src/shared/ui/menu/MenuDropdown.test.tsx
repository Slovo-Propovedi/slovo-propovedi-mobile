import { act, fireEvent, screen } from '@testing-library/react-native'
import { Dimensions, Platform, StyleSheet } from 'react-native'
import { type TestInstance } from 'test-renderer'
import { createKeyDownEvent } from '../../lib/testing/createKeyEvent'
import { installFakeDom } from '../../lib/testing/installFakeDom'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { MenuDropdown } from './MenuDropdown'
import { type MenuItem } from './menuTypes'

const mockIoniconsSpy = jest.fn()

jest.mock('@expo/vector-icons', () => {
  const { Text } = jest.requireActual('react-native')
  return {
    Ionicons: (props: { name: string }) => {
      mockIoniconsSpy(props)
      return <Text>{props.name}</Text>
    },
  }
})

const ANCHOR = { height: 36, width: 44, x: 300, y: 500 }

const defaultProps = {
  anchor: ANCHOR,
  items: [{ onPress: jest.fn(), text: 'Пункт' }] as MenuItem[],
  onClose: jest.fn(),
  visible: true,
}

const renderMenu = async (props?: Partial<React.ComponentProps<typeof MenuDropdown>>) =>
  renderWithProviders(<MenuDropdown {...defaultProps} {...props} />)

const measureMenu = async (container: TestInstance) => {
  const layoutView = container.queryAll(node => node.props.onLayout !== undefined, {
    includeSelf: true,
  })[0]
  await act(async () => {
    fireEvent(layoutView, 'layout', {
      nativeEvent: { layout: { height: 100, width: 160, x: 0, y: 0 } },
    })
  })
}

const getMenuStyle = (container: TestInstance) => {
  const layoutView = container.queryAll(node => node.props.onLayout !== undefined, {
    includeSelf: true,
  })[0]

  return StyleSheet.flatten(layoutView.props.style)
}

describe('<MenuDropdown>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('renders item text', async () => {
    await renderMenu()

    expect(screen.getByText('Пункт')).toBeTruthy()
  })

  test('renders multiple items', async () => {
    await renderMenu({
      items: [
        { onPress: jest.fn(), text: 'Первый' },
        { onPress: jest.fn(), text: 'Второй' },
      ],
    })

    expect(screen.getByText('Первый')).toBeTruthy()
    expect(screen.getByText('Второй')).toBeTruthy()
  })

  test('renders icon when provided', async () => {
    await renderMenu({ items: [{ icon: 'trash-outline', onPress: jest.fn(), text: 'Пункт' }] })

    expect(mockIoniconsSpy).toHaveBeenCalledWith(expect.objectContaining({ name: 'trash-outline' }))
  })

  test('accepts grouped items and primary actions alongside flat items', async () => {
    await renderMenu({
      groups: [[{ onPress: jest.fn(), subtitle: 'Подпись', text: 'Группа' }]],
      items: [{ onPress: jest.fn(), text: 'Пункт' }],
      primaryActions: [{ icon: 'share-outline', label: 'Поделиться', onPress: jest.fn() }],
    })

    expect(screen.getByText('Пункт')).toBeTruthy()
  })

  test('item press fires onPress and closes the menu', async () => {
    const onPress = jest.fn()
    const onClose = jest.fn()
    const { container } = await renderMenu({ items: [{ onPress, text: 'Пункт' }], onClose })

    await measureMenu(container)

    fireEvent.press(screen.getByText('Пункт'))

    expect(onPress).toHaveBeenCalledTimes(1)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('disabled item does not fire onPress', async () => {
    const onPress = jest.fn()
    const { container } = await renderMenu({ items: [{ disabled: true, onPress, text: 'Пункт' }] })

    await measureMenu(container)

    const button = screen.getByRole('button')
    expect(button).toBeDisabled()

    fireEvent.press(screen.getByText('Пункт'))

    expect(onPress).not.toHaveBeenCalled()
  })

  test('placement below opens the menu under the anchor', async () => {
    jest.spyOn(Dimensions, 'get').mockReturnValue({
      fontScale: 1,
      height: 844,
      scale: 1,
      width: 390,
    })

    try {
      const { container } = await renderMenu({ placement: 'below' })

      await measureMenu(container)

      expect(getMenuStyle(container)).toMatchObject({ right: 46, top: 540 })
    } finally {
      jest.restoreAllMocks()
    }
  })
})

describe('<MenuDropdown> web menu semantics', () => {
  test('marks items as menuitems on web', async () => {
    const { restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      await renderMenu({ items: [{ onPress: jest.fn(), text: 'Пункт' }] })

      expect(screen.getByRole('menuitem', { name: 'Пункт' })).toBeTruthy()
    } finally {
      restorePlatform.restore()
      restore()
    }
  })
})

describe('<MenuDropdown> web Escape handling', () => {
  test('Escape on web closes the menu via onClose', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const onClose = jest.fn()
      await renderMenu({ onClose })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onClose).toHaveBeenCalledTimes(1)
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape does not close the menu when visible is false', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const onClose = jest.fn()
      await renderMenu({ onClose, visible: false })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onClose).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape with a modifier held does not close the menu', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const onClose = jest.fn()
      await renderMenu({ onClose })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape', { ctrlKey: true }))
      })

      expect(onClose).not.toHaveBeenCalled()
    } finally {
      restorePlatform.restore()
      restore()
    }
  })

  test('Escape on native does not close the menu', async () => {
    const { dispatchKeyDown, restore } = installFakeDom()
    try {
      const onClose = jest.fn()
      await renderMenu({ onClose })

      await act(async () => {
        dispatchKeyDown(createKeyDownEvent('Escape'))
      })

      expect(onClose).not.toHaveBeenCalled()
    } finally {
      restore()
    }
  })
})
