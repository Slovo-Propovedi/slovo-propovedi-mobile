import { formatErrorDetail, getErrorMessage } from './error-utils'

const AXIOS_MESSAGE = 'Request failed with status code 400'

// Minimal axios-shaped failure: `isAxiosError` only checks the flag, and the
// helper reads `response.data.message` — no need to build a real AxiosError.
const axiosErrorWith = (data: unknown, status = 400) =>
  Object.assign(new Error(AXIOS_MESSAGE), {
    isAxiosError: true,
    response: { data, status },
  })

describe('getErrorMessage', () => {
  test('prefers a string message from the response body', () => {
    const error = axiosErrorWith({ message: 'password must be longer than 8 characters' })

    expect(getErrorMessage(error)).toBe('password must be longer than 8 characters')
  })

  test('joins an array of validation messages', () => {
    const error = axiosErrorWith({ message: ['title is too long', 'artist is too long'] })

    expect(getErrorMessage(error)).toBe('title is too long; artist is too long')
  })

  test('falls back to the axios message when the body has no message', () => {
    const error = axiosErrorWith({ statusCode: 400 })

    expect(getErrorMessage(error)).toBe(AXIOS_MESSAGE)
  })

  test('ignores an empty message and non-string entries', () => {
    expect(getErrorMessage(axiosErrorWith({ message: '   ' }))).toBe(
      'Request failed with status code 400',
    )
    expect(getErrorMessage(axiosErrorWith({ message: [42, 'valid'] }))).toBe('valid')
  })

  test('maps 429 to a friendly temporary-refusal message', () => {
    const error = axiosErrorWith({ message: 'ThrottlerException: Too Many Requests' }, 429)

    expect(getErrorMessage(error)).toBe('Слишком много попыток. Попробуйте через минуту')
  })

  test('keeps plain errors and strings working', () => {
    expect(getErrorMessage(new Error('boom'))).toBe('boom')
    expect(getErrorMessage('boom')).toBe('boom')
    expect(getErrorMessage(null)).toBe('Неизвестная ошибка')
  })
})

describe('formatErrorDetail', () => {
  const HEADLINE = 'TypeError: playlist is undefined'
  const APP_FRAMES = Array.from(
    { length: 7 },
    (_, index) => `    at appStep${index} (src/pages/listen/ui/ListenScreen.tsx:${index + 1}:3)`,
  )
  const NATIVE_FRAME =
    '    at renderWithHooks (node_modules/react-native/Libraries/Renderer/ReactFabric-dev.js:100:5)'

  test('keeps the headline and at most five app frames, dropping internals', () => {
    const detail = [HEADLINE, APP_FRAMES[0], NATIVE_FRAME, ...APP_FRAMES.slice(1)].join('\n')

    expect(formatErrorDetail(detail)).toBe(
      [HEADLINE, ...APP_FRAMES.slice(0, 5).map(frame => frame.trim())].join('\n'),
    )
  })

  test('keeps only the headline when no frame belongs to app code', () => {
    const detail = [HEADLINE, NATIVE_FRAME, NATIVE_FRAME].join('\n')

    expect(formatErrorDetail(detail)).toBe(HEADLINE)
  })

  test('leaves stack-less multi-line details unchanged', () => {
    const detail = '{\n  "status": 400\n}'

    expect(formatErrorDetail(detail)).toBe(detail)
  })

  test('returns an empty detail untouched', () => {
    expect(formatErrorDetail('')).toBe('')
  })
})
