import { fireEvent, screen } from '@testing-library/react-native'
import { useState } from 'react'
import { Text } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { type BlurhashComponents } from '../lib/useCoverRecalculate'
import { BlurhashComponentsRow } from './BlurhashComponentsRow'

const HORIZONTAL_LABEL = 'Компонентов по горизонтали'
const VERTICAL_LABEL = 'Компонентов по вертикали'

const Harness = () => {
  const [components, setComponents] = useState<BlurhashComponents>({
    linear: true,
    x: 3,
    y: 2,
  })

  return (
    <>
      <BlurhashComponentsRow components={components} onChange={setComponents} />
      <Text>{`${components.x}x${components.y}`}</Text>
    </>
  )
}

describe('<BlurhashComponentsRow>', () => {
  test('keeps a cleared field empty so the user can type a new value', async () => {
    await renderWithProviders(<Harness />)

    await fireEvent.changeText(screen.getByLabelText(HORIZONTAL_LABEL), '')
    expect(screen.getByLabelText(HORIZONTAL_LABEL).props.value).toBe('')

    await fireEvent.changeText(screen.getByLabelText(HORIZONTAL_LABEL), '5')
    expect(screen.getByText('5x2')).toBeTruthy()
  })

  test('clamps an out-of-range value into 1..9', async () => {
    await renderWithProviders(<Harness />)

    await fireEvent.changeText(screen.getByLabelText(VERTICAL_LABEL), '0')

    expect(screen.getByText('3x1')).toBeTruthy()
  })

  test('restores the committed value when an empty field loses focus', async () => {
    await renderWithProviders(<Harness />)

    const input = screen.getByLabelText(HORIZONTAL_LABEL)
    await fireEvent.changeText(input, '')
    await fireEvent(input, 'blur')

    expect(screen.getByLabelText(HORIZONTAL_LABEL).props.value).toBe('3')
    expect(screen.getByText('3x2')).toBeTruthy()
  })
})
