// Minimal stand-in for the native image manipulator: the contextual API is
// chainable and asynchronous, so tests must model source size, resize/crop
// geometry and the saved base64 payload without a real decoder. Configure the
// fixture through the exported `__*` helpers instead of rebuilding the module.
jest.mock('expo-image-manipulator', () => {
  const SaveFormat = { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' }
  const DEFAULT_SOURCE_SIZE = { height: 800, width: 1200 }
  const SAVED_URI = 'file://mock/manipulated.jpg'

  let sourceSize = { ...DEFAULT_SOURCE_SIZE }
  let savedBase64 = 'AA=='
  let loadError = null

  const applyAction = (size, action) => {
    if (action.type === 'resize') {
      const { height, width } = action.payload
      if (width && height) return { height, width }
      if (width) return { height: Math.round((size.height * width) / size.width), width }
      if (height) return { height, width: Math.round((size.width * height) / size.height) }
    }

    if (action.type === 'crop') return { height: action.payload.height, width: action.payload.width }

    return { ...size }
  }

  const createContext = () => {
    const actions = []

    const context = {
      crop: jest.fn(rect => {
        actions.push({ payload: rect, type: 'crop' })
        return context
      }),
      release: jest.fn(),
      renderAsync: jest.fn(async () => {
        if (loadError) throw loadError
        const size = actions.reduce(applyAction, { ...sourceSize })

        return {
          height: size.height,
          release: jest.fn(),
          saveAsync: jest.fn(async () => ({
            base64: savedBase64,
            height: size.height,
            uri: SAVED_URI,
            width: size.width,
          })),
          width: size.width,
        }
      }),
      reset: jest.fn(() => {
        actions.length = 0
        return context
      }),
      resize: jest.fn(payload => {
        actions.push({ payload, type: 'resize' })
        return context
      }),
    }

    return context
  }

  const manipulate = jest.fn(() => createContext())

  return {
    __esModule: true,
    ImageManipulator: { manipulate },
    SaveFormat,
    __resetImageManipulatorMock: () => {
      sourceSize = { ...DEFAULT_SOURCE_SIZE }
      savedBase64 = 'AA=='
      loadError = null
      manipulate.mockClear()
    },
    __setLoadError: error => {
      loadError = error
    },
    __setSavedBase64: value => {
      savedBase64 = value
    },
    __setSourceSize: size => {
      sourceSize = size
    },
  }
})
