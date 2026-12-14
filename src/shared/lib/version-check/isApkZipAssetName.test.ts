import { isApkZipAssetName, isTvZipAssetName } from './isApkZipAssetName'

describe('isApkZipAssetName', () => {
  test('accepts the APK archive published by release.yml', () => {
    expect(isApkZipAssetName('slovo-propovedi-v0.29.1.zip')).toBe(true)
  })

  test('accepts older two-part versions', () => {
    expect(isApkZipAssetName('slovo-propovedi-v12.4.zip')).toBe(true)
  })

  test('rejects the web export asset', () => {
    expect(isApkZipAssetName('slovo-propovedi-web-v0.29.1.zip')).toBe(false)
  })

  test('rejects the TV archive', () => {
    expect(isApkZipAssetName('slovo-propovedi-tv-v0.29.1.zip')).toBe(false)
  })

  test('rejects names where the version does not start with a digit', () => {
    expect(isApkZipAssetName('slovo-propovedi-vnext.zip')).toBe(false)
  })

  test('rejects lookalikes that are not anchored', () => {
    expect(isApkZipAssetName('slovo-propovedi-v0.29.1.zip.sig')).toBe(false)
    expect(isApkZipAssetName('prefix-slovo-propovedi-v0.29.1.zip')).toBe(false)
  })

  test('rejects other release assets', () => {
    expect(isApkZipAssetName('SHA256SUMS.txt')).toBe(false)
    expect(isApkZipAssetName('slovo-propovedi-v0.29.1.apk')).toBe(false)
  })
})

describe('isTvZipAssetName', () => {
  test('accepts the TV archive published by release.yml', () => {
    expect(isTvZipAssetName('slovo-propovedi-tv-v0.4.0.zip')).toBe(true)
  })

  test('accepts older two-part versions', () => {
    expect(isTvZipAssetName('slovo-propovedi-tv-v12.4.zip')).toBe(true)
  })

  test('rejects the phone archive', () => {
    expect(isTvZipAssetName('slovo-propovedi-v0.4.0.zip')).toBe(false)
  })

  test('rejects the web export asset', () => {
    expect(isTvZipAssetName('slovo-propovedi-web-v0.4.0.zip')).toBe(false)
  })

  test('rejects a missing version separator', () => {
    expect(isTvZipAssetName('slovo-propovedi-tv-0.4.0.zip')).toBe(false)
  })

  test('rejects the tv prefix glued to a version without a dash', () => {
    expect(isTvZipAssetName('slovo-propovedi-tvv0.4.0.zip')).toBe(false)
  })

  test('rejects lookalikes that are not anchored', () => {
    expect(isTvZipAssetName('slovo-propovedi-tv-v0.4.0.zip.sig')).toBe(false)
    expect(isTvZipAssetName('prefix-slovo-propovedi-tv-v0.4.0.zip')).toBe(false)
  })

  test('rejects other release assets', () => {
    expect(isTvZipAssetName('SHA256SUMS.txt')).toBe(false)
    expect(isTvZipAssetName('slovo-propovedi-tv-v0.4.0.apk')).toBe(false)
  })
})
