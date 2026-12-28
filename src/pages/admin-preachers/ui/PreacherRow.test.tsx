import { fireEvent } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { mapPreacherEntityToPreacherItem, type PreacherItem } from 'entities/preacher'
import { preachersMocks } from 'shared/api/generated'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { renderWithProviders } from 'shared/mocks'
import { PreacherRow } from './PreacherRow'

const IVAN_NAME = 'Иван Петров'
const PETR_NAME = 'Пётр Иванов'
const rowLabel = (name: string) => `Открыть проповедника ${name}`

const buildPreacher = (id: string, name: string, avatar: null | string = null): PreacherItem =>
  mapPreacherEntityToPreacherItem(
    preachersMocks.getPreacherControllerFindOneResponseMock({ avatar, id, name }),
  )

describe('<PreacherRow>', () => {
  test('renders the preacher label and name and opens the editor on press', async () => {
    const preacher = buildPreacher('p1', IVAN_NAME)
    const onPress = jest.fn()

    const { getByLabelText, getByText } = await renderWithProviders(
      <PreacherRow onPress={onPress} preacher={preacher} />,
    )
    fireEvent.press(getByText(IVAN_NAME))

    expect(getByLabelText(rowLabel(IVAN_NAME))).toBeTruthy()
    expect(onPress).toHaveBeenCalledTimes(1)
  })

  test('applies the focused-row highlight and focus handler from the list focus gate', async () => {
    const plain = buildPreacher('p1', IVAN_NAME, 'https://cdn.test/ivan.png')
    const focused = buildPreacher('p2', PETR_NAME, 'https://cdn.test/petr.png')
    const onFocus = jest.fn()
    const listFocus: ListFocusGate = { highlighted: true, onFocus, tabIndex: 0 }

    const { getByLabelText } = await renderWithProviders(
      <>
        <PreacherRow preacher={plain} onPress={jest.fn()} />
        <PreacherRow preacher={focused} onPress={jest.fn()} listFocus={listFocus} />
      </>,
    )
    const plainRow = getByLabelText(rowLabel(IVAN_NAME))
    const focusedRow = getByLabelText(rowLabel(PETR_NAME))

    expect(StyleSheet.flatten(focusedRow.props.style).backgroundColor).not.toBe(
      StyleSheet.flatten(plainRow.props.style).backgroundColor,
    )

    fireEvent(focusedRow, 'focus')

    expect(onFocus).toHaveBeenCalledTimes(1)
  })
})
