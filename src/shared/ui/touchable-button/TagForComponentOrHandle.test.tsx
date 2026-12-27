// Guard for the upstream numeric fast-path of tagForComponentOrHandle
// (react-native-tvos 0.88.2-0): a numeric react tag is exactly what native
// nextFocus* props expect, so it is returned without findNodeHandle. Routing
// numbers through findNodeHandle during render made every TouchableOpacity with
// nextFocus routes log the dev-mode "findNodeHandle inside its render()" error
// (slider cards on Android phones).

const mockedFindNodeHandle = jest.fn()

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (...args: unknown[]) => mockedFindNodeHandle(...args),
}))

const loadTagForComponentOrHandle = () =>
  jest.requireActual<{ default: (component: unknown) => unknown }>(
    'react-native/Libraries/Components/TV/tagForComponentOrHandle',
  ).default

describe('tagForComponentOrHandle', () => {
  beforeEach(() => {
    mockedFindNodeHandle.mockClear()
  })

  test('passes a numeric react tag through without findNodeHandle', () => {
    const tagForComponentOrHandle = loadTagForComponentOrHandle()

    expect(tagForComponentOrHandle(42)).toBe(42)
    expect(mockedFindNodeHandle).not.toHaveBeenCalled()
  })

  test('resolves a component or handle through findNodeHandle', () => {
    const tagForComponentOrHandle = loadTagForComponentOrHandle()
    const component = {}
    mockedFindNodeHandle.mockReturnValue(7)

    expect(tagForComponentOrHandle(component)).toBe(7)
    expect(mockedFindNodeHandle).toHaveBeenCalledWith(component)
  })

  test('drops absent targets without findNodeHandle', () => {
    const tagForComponentOrHandle = loadTagForComponentOrHandle()

    expect(tagForComponentOrHandle(null)).toBeUndefined()
    expect(tagForComponentOrHandle(undefined)).toBeUndefined()
    expect(mockedFindNodeHandle).not.toHaveBeenCalled()
  })
})
