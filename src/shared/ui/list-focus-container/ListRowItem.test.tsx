import { render, screen } from '@testing-library/react-native'
import { Platform, Text } from 'react-native'
import { ListRowItem } from './ListRowItem'

const listItemNodes = (container: { queryAll: (fn: (node: unknown) => boolean) => unknown[] }) =>
  container.queryAll(node => (node as { props?: { role?: string } }).props?.role === 'listitem')

describe('<ListRowItem>', () => {
  test('exposes the listitem role on web while keeping the row child', async () => {
    const restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    try {
      const { container } = await render(
        <ListRowItem>
          <Text>Строка</Text>
        </ListRowItem>,
      )

      expect(listItemNodes(container)).toHaveLength(1)
      expect(screen.getByText('Строка')).toBeTruthy()
    } finally {
      restorePlatform.restore()
    }
  })

  test('renders the row without a wrapper role on native', async () => {
    const { container } = await render(
      <ListRowItem>
        <Text>Строка</Text>
      </ListRowItem>,
    )

    expect(listItemNodes(container)).toHaveLength(0)
    expect(screen.getByText('Строка')).toBeTruthy()
  })
})
