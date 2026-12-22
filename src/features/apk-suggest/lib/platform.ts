import { isTVPlatform } from 'shared/lib/tv'

// Web-only platform sniffing for the APK install suggestion. `Platform.OS` is
// 'web' for every browser (react-native-web reports no `isTV`), so Android and
// Android TV are recognised from the user agent — the same heuristic the
// landing page documents. `isTVPlatform()` still selects the TV artifact when
// the runtime reports TV; the UA helpers stay pure and testable without
// touching the global navigator.

const ANDROID_UA_RE = /android/i
// Android TV is Android plus a TV device token. Covered: UAs carrying "TV" as
// the device, Fire TV models reported as AFT* with a digit (AFTMM, AFTM3, ...),
// Sony Bravia, Chromecast / Google TV set-top boxes and the TV Bro browser.
const TV_UA_RE = /\b(TV|AFT\w*\d|Bravia|Chromecast|Google\s?TV)\b/i

export type ApkTarget = 'phone' | 'tv'

export const isAndroidUserAgent = (userAgent: string): boolean => ANDROID_UA_RE.test(userAgent)

export const isTvUserAgent = (userAgent: string): boolean =>
  isAndroidUserAgent(userAgent) && TV_UA_RE.test(userAgent)

export const resolveApkTarget = (userAgent: string): ApkTarget =>
  isTVPlatform() || isTvUserAgent(userAgent) ? 'tv' : 'phone'

export const canSuggestApk = (platform: string, userAgent: string): boolean =>
  platform === 'web' && isAndroidUserAgent(userAgent)

export const readUserAgent = (): string =>
  typeof navigator === 'undefined' ? '' : navigator.userAgent
