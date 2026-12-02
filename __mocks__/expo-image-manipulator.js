// Stands in for the native crop module: `manipulate()` returns a chainable
// context whose first render reports the source size and whose post-crop render
// reports the saved strip. Tests configure the source size and load failures
// through the exported helpers instead of rebuilding the native module.
jest.mock('expo-image-manipulator', () => {
  const SaveFormat = { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' }
  const DEFAULT_IMAGE_SIZE = { width: 1200, height: 800 }
  const STRIP_URI = 'file://mock/artwork-bottom-strip.png'

  let imageSize = { ...DEFAULT_IMAGE_SIZE }
  let loadError = null

  const createImageRef = size => ({
    height: size.height,
    release: jest.fn(),
    saveAsync: jest.fn(async () => ({ uri: STRIP_URI, width: size.width, height: size.height })),
    width: size.width,
  })

  const createContext = () => {
    let renderCount = 0

    const context = {
      crop: jest.fn(() => context),
      release: jest.fn(),
      renderAsync: jest.fn(async () => {
        if (loadError) throw loadError
        renderCount += 1
        if (renderCount === 1) return createImageRef(imageSize)

        return createImageRef({ width: imageSize.width, height: Math.min(10, imageSize.height) })
      }),
      reset: jest.fn(() => context),
    }

    return context
  }

  const manipulate = jest.fn(() => createContext())

  const __setImageSize = size => {
    imageSize = size
  }
  const __setLoadError = error => {
    loadError = error
  }
  const __resetManipulatorMock = () => {
    imageSize = { ...DEFAULT_IMAGE_SIZE }
    loadError = null
  }

  return {
    __esModule: true,
    ImageManipulator: { manipulate },
    SaveFormat,
    __resetManipulatorMock,
    __setImageSize,
    __setLoadError,
  }
})
