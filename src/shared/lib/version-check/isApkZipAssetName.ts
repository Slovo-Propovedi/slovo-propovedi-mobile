// APK archives are published as `slovo-propovedi-v<version>.zip` (phone) and
// `slovo-propovedi-tv-v<version>.zip` (Android TV); the web export is
// `slovo-propovedi-web-v<version>.zip`. A digit right after `v` (anchored on
// both ends) selects the APK archive even on a JS-only release, where the web
// zip is the only `.zip` asset attached. Same shape as the landing script
// regex (^slovo-propovedi-v[0-9][^/]*\.zip$).
const APK_ZIP_ASSET_NAME = /^slovo-propovedi-v[0-9][^/]*\.zip$/
const TV_ZIP_ASSET_NAME = /^slovo-propovedi-tv-v[0-9][^/]*\.zip$/

export const isApkZipAssetName = (name: string): boolean => APK_ZIP_ASSET_NAME.test(name)

// The TV build is a separate application (`ru.slovopropovedi.tv`), so its
// archive is selected just as strictly: the phone zip is never its update.
export const isTvZipAssetName = (name: string): boolean => TV_ZIP_ASSET_NAME.test(name)
