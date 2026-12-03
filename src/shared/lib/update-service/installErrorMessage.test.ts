import { classifyUpdateError, isUnexpectedUpdateError } from './installErrorMessage'
import { type UpdateErrorKind } from './installStatusErrors'

const INSTALL_SIGNATURE_KIND = 'install-signature'
const INSTALL_ABORTED_KIND = 'install-aborted'
const INSTALL_BLOCKED_KIND = 'install-blocked'
const INSTALL_CONFLICT_KIND = 'install-conflict'
const INSTALL_INCOMPATIBLE_KIND = 'install-incompatible'
const INSTALL_INVALID_KIND = 'install-invalid'
const INSTALL_STORAGE_KIND = 'install-storage'

const GENERIC_MESSAGE = 'Не удалось установить обновление'
const SIGNATURE_MESSAGE =
  'Обновление несовместимо: подписи установленной и новой версии различаются. Удалите приложение и установите его заново'
const ABORTED_MESSAGE = 'Установка отменена'
const BLOCKED_MESSAGE = 'Установка заблокирована системой'
const CONFLICT_MESSAGE = 'Конфликт версий: обновление несовместимо с установленной версией'
const INCOMPATIBLE_MESSAGE = 'Обновление несовместимо с этим устройством или версией Android'
const INVALID_MESSAGE = 'Файл обновления повреждён'
const STORAGE_MESSAGE = 'Недостаточно места для установки обновления'
const DOWNLOAD_MESSAGE = 'Не удалось скачать обновление. Проверьте подключение и попробуйте снова'
const OFFLINE_MESSAGE = 'Нет подключения к интернету'
const EXTRACT_MESSAGE =
  'Не удалось распаковать обновление. Повторите попытку или скачайте его из браузера'
const INSTALL_GENERIC_KIND: UpdateErrorKind = 'install-generic'

const nativeInstallError = (statusName: string, statusMessage = 'null'): Error =>
  new Error(`Install failed: ${statusName}, message=${statusMessage}, legacyStatus=-1`)

// Expo modules surface the first `Promise.reject` argument as `error.code`
// (a CodedError extends Error), so a coded error is an Error with `code` set.
const codedError = (code: string, message = ''): Error =>
  Object.assign(new Error(message), { code })

describe('classifyUpdateError', () => {
  test('classifies a non-Error input as unknown', () => {
    expect(classifyUpdateError(null)).toEqual({ kind: 'unknown', message: GENERIC_MESSAGE })
    expect(classifyUpdateError(undefined)).toEqual({ kind: 'unknown', message: GENERIC_MESSAGE })
    expect(classifyUpdateError('STATUS_FAILURE_ABORTED')).toEqual({
      kind: 'unknown',
      message: GENERIC_MESSAGE,
    })
  })

  test('classifies an Error without a message as unknown', () => {
    expect(classifyUpdateError(new Error(''))).toEqual({
      kind: 'unknown',
      message: GENERIC_MESSAGE,
    })
  })

  test('detects the signature mismatch hint over the status name', () => {
    const error = nativeInstallError(
      'STATUS_FAILURE_INCOMPATIBLE',
      'INSTALL_FAILED_UPDATE_INCOMPATIBLE: Package signatures do not match',
    )

    expect(classifyUpdateError(error)).toEqual({
      kind: INSTALL_SIGNATURE_KIND,
      message: SIGNATURE_MESSAGE,
    })
  })

  test.each([
    ['STATUS_FAILURE_ABORTED', INSTALL_ABORTED_KIND, ABORTED_MESSAGE],
    ['STATUS_FAILURE_BLOCKED', INSTALL_BLOCKED_KIND, BLOCKED_MESSAGE],
    ['STATUS_FAILURE_CONFLICT', INSTALL_CONFLICT_KIND, CONFLICT_MESSAGE],
    ['STATUS_FAILURE_INCOMPATIBLE', INSTALL_INCOMPATIBLE_KIND, INCOMPATIBLE_MESSAGE],
    ['STATUS_FAILURE_INVALID', INSTALL_INVALID_KIND, INVALID_MESSAGE],
    ['STATUS_FAILURE_STORAGE', INSTALL_STORAGE_KIND, STORAGE_MESSAGE],
  ])('maps %s to a dedicated install error', (status, kind, message) => {
    expect(classifyUpdateError(nativeInstallError(status))).toEqual({ kind, message })
  })

  test.each([
    ['STATUS_FAILURE_ABORTED', INSTALL_ABORTED_KIND, ABORTED_MESSAGE],
    ['STATUS_FAILURE_BLOCKED', INSTALL_BLOCKED_KIND, BLOCKED_MESSAGE],
    ['STATUS_FAILURE_CONFLICT', INSTALL_CONFLICT_KIND, CONFLICT_MESSAGE],
    ['STATUS_FAILURE_INCOMPATIBLE', INSTALL_INCOMPATIBLE_KIND, INCOMPATIBLE_MESSAGE],
    ['STATUS_FAILURE_INVALID', INSTALL_INVALID_KIND, INVALID_MESSAGE],
    ['STATUS_FAILURE_STORAGE', INSTALL_STORAGE_KIND, STORAGE_MESSAGE],
    ['INSTALL_SIGNATURE_MISMATCH', INSTALL_SIGNATURE_KIND, SIGNATURE_MESSAGE],
  ])('maps the %s rejection code without relying on the message', (code, kind, message) => {
    expect(classifyUpdateError(codedError(code))).toEqual({ kind, message })
  })

  test('prefers the rejection code over a misleading legacy message', () => {
    expect(
      classifyUpdateError(codedError('STATUS_FAILURE_BLOCKED', 'STATUS_FAILURE_ABORTED')),
    ).toEqual({ kind: INSTALL_BLOCKED_KIND, message: BLOCKED_MESSAGE })
  })

  test('classifies an unknown code with no message as unknown', () => {
    expect(classifyUpdateError(codedError('ERR_APK_INSTALL_FAILED'))).toEqual({
      kind: 'unknown',
      message: GENERIC_MESSAGE,
    })
  })

  test.each([
    ['ERR_DOWNLOAD'],
    ['Network request failed'],
    ['[updateService] Download failed or was cancelled: https://example.com/update.zip'],
    ['Download stalled: no progress for 30s'],
    ['Download timed out after 600s'],
  ])('classifies %s as a download error', hint => {
    expect(classifyUpdateError(new Error(hint))).toEqual({
      kind: 'download',
      message: DOWNLOAD_MESSAGE,
    })
  })

  test('classifies the offline hint', () => {
    expect(classifyUpdateError(new Error(OFFLINE_MESSAGE))).toEqual({
      kind: 'offline',
      message: OFFLINE_MESSAGE,
    })
  })

  test.each([
    ['[updateService] No .apk file found inside the update archive'],
    ['[updateService] Extracted APK is missing at: file:///cache/updates/update.apk'],
    ['Failed to unzip'],
  ])('classifies %s as an extract error', rawMessage => {
    expect(classifyUpdateError(new Error(rawMessage))).toEqual({
      kind: 'extract',
      message: EXTRACT_MESSAGE,
    })
  })

  test('classifies a generic STATUS_FAILURE as a generic install error', () => {
    expect(classifyUpdateError(nativeInstallError('STATUS_FAILURE'))).toEqual({
      kind: INSTALL_GENERIC_KIND,
      message: GENERIC_MESSAGE,
    })
  })

  test('classifies an unrecognised Error as a generic install error', () => {
    expect(classifyUpdateError(new Error('Something went wrong'))).toEqual({
      kind: INSTALL_GENERIC_KIND,
      message: GENERIC_MESSAGE,
    })
  })
})

describe('isUnexpectedUpdateError', () => {
  test.each<UpdateErrorKind>(['unknown', INSTALL_GENERIC_KIND])(
    'treats %s as unexpected (no curated cause → global report)',
    kind => {
      expect(isUnexpectedUpdateError(kind)).toBe(true)
    },
  )

  test.each<UpdateErrorKind>([
    'download',
    'extract',
    INSTALL_ABORTED_KIND,
    INSTALL_BLOCKED_KIND,
    INSTALL_CONFLICT_KIND,
    INSTALL_INCOMPATIBLE_KIND,
    INSTALL_INVALID_KIND,
    INSTALL_SIGNATURE_KIND,
    INSTALL_STORAGE_KIND,
    'offline',
  ])('treats %s as foreseen (curated message → dialog only)', kind => {
    expect(isUnexpectedUpdateError(kind)).toBe(false)
  })
})
