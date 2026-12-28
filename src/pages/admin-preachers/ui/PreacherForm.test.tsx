import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { type ComponentType } from 'react'
import { type APITypes } from 'shared/api'
import { preachersMocks } from 'shared/api/generated'
import { renderWithProviders } from 'shared/mocks'
import { PreacherForm } from './PreacherForm'

const mockCreate = jest.fn()
const mockUpdate = jest.fn()
const mockRemove = jest.fn()
const mockBack = jest.fn()
const mockCoverUrl = 'https://cdn.test/avatar.png'
const mockCoverId = 'cover-1'

jest.mock('shared/api', () => ({
  preachersApi: {
    getPreachers: () => ({
      preacherControllerCreate: mockCreate,
      preacherControllerRemove: mockRemove,
      preacherControllerUpdate: mockUpdate,
    }),
  },
}))

jest.mock('widgets/admin-form-pickers', () => {
  const { Pressable, Text } = jest.requireActual('react-native') as {
    Pressable: ComponentType<Record<string, unknown>>
    Text: ComponentType<Record<string, unknown>>
  }

  return {
    CoverPicker: ({
      coverId,
      onChange,
      value,
    }: {
      coverId: null | string
      onChange: (change: { artwork: string; cover: null; coverId: null | string }) => void
      value: string
    }) => (
      <>
        <Text>{`COVER:${value}|${String(coverId)}`}</Text>
        <Pressable
          accessibilityLabel='pick-cover'
          onPress={() => onChange({ artwork: mockCoverUrl, cover: null, coverId: mockCoverId })}
        />
        <Pressable
          accessibilityLabel='clear-cover'
          onPress={() => onChange({ artwork: value, cover: null, coverId: null })}
        />
      </>
    ),
  }
})

jest.mock('expo-router', () => {
  const React = jest.requireActual('react') as {
    createElement: (type: unknown, props: unknown, ...children: unknown[]) => unknown
    Fragment: unknown
  }

  return {
    Stack: {
      Screen: ({ options }: { options?: { headerRight?: () => unknown } }) =>
        options?.headerRight
          ? React.createElement(React.Fragment, null, options.headerRight())
          : null,
    },
    useRouter: () => ({ back: mockBack, push: jest.fn() }),
  }
})

const SAVE_LABEL = 'Сохранить'
const NAME_LABEL = 'ФИО'
const DELETE_LABEL = 'Удалить проповедника'
const NAME_REQUIRED_MESSAGE = 'Укажите ФИО проповедника'
const NAME_TOO_LONG_MESSAGE = 'ФИО: не более 200 символов.'

const PREACHER_NAME = 'Иван Петров'
const UPDATED_NAME = 'Пётр Иванов'

const buildPreacher = (overrides: Partial<APITypes.PreacherEntity> = {}) =>
  preachersMocks.getPreacherControllerFindOneResponseMock({
    avatar: 'https://cdn.test/old.png',
    id: 'p1',
    name: PREACHER_NAME,
    ...overrides,
  })

const pressSave = async () => {
  const saveButton = await waitFor(() => screen.getByRole('button', { name: SAVE_LABEL }))
  await act(async () => {
    await fireEvent.press(saveButton)
  })
}

describe('<PreacherForm>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockCreate.mockResolvedValue(preachersMocks.getPreacherControllerCreateResponseMock())
    mockUpdate.mockResolvedValue(preachersMocks.getPreacherControllerUpdateResponseMock())
    mockRemove.mockResolvedValue(preachersMocks.getPreacherControllerRemoveResponseMock())
  })

  test('create submits the trimmed name and picked cover', async () => {
    await renderWithProviders(<PreacherForm mode='create' />)

    const nameInput = screen.getByLabelText(NAME_LABEL)
    await fireEvent.changeText(nameInput, `  ${PREACHER_NAME}  `)
    await waitFor(() =>
      expect(screen.getByLabelText(NAME_LABEL).props.value).toBe(`  ${PREACHER_NAME}  `),
    )
    await fireEvent.press(screen.getByLabelText('pick-cover'))
    await pressSave()

    await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1))
    expect(mockCreate).toHaveBeenCalledWith({ coverId: mockCoverId, name: PREACHER_NAME })
    expect(mockBack).toHaveBeenCalled()
  })

  test('create rejects a blank name', async () => {
    await renderWithProviders(<PreacherForm mode='create' />)

    await fireEvent.changeText(screen.getByLabelText(NAME_LABEL), '   ')
    await waitFor(() => expect(screen.getByLabelText(NAME_LABEL).props.value).toBe('   '))
    await pressSave()

    expect(mockCreate).not.toHaveBeenCalled()
    expect(screen.getByText(NAME_REQUIRED_MESSAGE)).toBeTruthy()
  })

  test('keeps the save button disabled until the form is dirty', async () => {
    await renderWithProviders(<PreacherForm mode='create' />)

    const saveButton = await waitFor(() => screen.getByRole('button', { name: SAVE_LABEL }))
    expect(saveButton).toBeDisabled()

    await fireEvent.changeText(screen.getByLabelText(NAME_LABEL), PREACHER_NAME)

    await waitFor(() => expect(screen.getByRole('button', { name: SAVE_LABEL })).toBeEnabled())
  })

  test('edit submits the unchanged avatar untouched and sends the new name', async () => {
    const initial = buildPreacher()

    await renderWithProviders(<PreacherForm id='p1' mode='edit' initial={initial} />)

    await fireEvent.changeText(screen.getByLabelText(NAME_LABEL), UPDATED_NAME)
    await waitFor(() => expect(screen.getByLabelText(NAME_LABEL).props.value).toBe(UPDATED_NAME))
    await pressSave()

    await waitFor(() => expect(mockUpdate).toHaveBeenCalledTimes(1))
    expect(mockUpdate).toHaveBeenCalledWith('p1', { name: UPDATED_NAME })
    expect(mockBack).toHaveBeenCalled()
  })

  test('edit clears the avatar by sending a null coverId', async () => {
    const initial = buildPreacher()

    await renderWithProviders(<PreacherForm id='p1' mode='edit' initial={initial} />)

    await fireEvent.press(screen.getByLabelText('clear-cover'))
    await pressSave()

    await waitFor(() => expect(mockUpdate).toHaveBeenCalledTimes(1))
    expect(mockUpdate).toHaveBeenCalledWith('p1', { coverId: null, name: PREACHER_NAME })
  })

  test('edit rejects an overlong name', async () => {
    const initial = buildPreacher()

    await renderWithProviders(<PreacherForm id='p1' mode='edit' initial={initial} />)

    await fireEvent.changeText(screen.getByLabelText(NAME_LABEL), 'a'.repeat(201))
    await waitFor(() => expect(screen.getByLabelText(NAME_LABEL).props.value).toHaveLength(201))
    await pressSave()

    expect(mockUpdate).not.toHaveBeenCalled()
    expect(screen.getByText(NAME_TOO_LONG_MESSAGE)).toBeTruthy()
  })

  test('edit deletes the preacher after confirmation and goes back', async () => {
    const initial = buildPreacher()

    await renderWithProviders(<PreacherForm id='p1' mode='edit' initial={initial} />)

    await act(async () => {
      await fireEvent.press(await screen.findByLabelText(DELETE_LABEL))
    })

    expect(await screen.findByText('Удалить проповедника?')).toBeTruthy()
    const confirmButton = await screen.findByText('Удалить', { includeHiddenElements: true })
    await act(async () => {
      await fireEvent.press(confirmButton)
    })

    await waitFor(() => expect(mockRemove).toHaveBeenCalledWith('p1'))
    await waitFor(() => expect(mockBack).toHaveBeenCalled())
  })

  test('create mode has no delete action', async () => {
    await renderWithProviders(<PreacherForm mode='create' />)

    expect(screen.queryByLabelText(DELETE_LABEL)).toBeNull()
  })
})
