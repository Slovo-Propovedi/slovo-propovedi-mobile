import axios from 'axios'
import z from 'zod'
import { ENV } from '../../config/env'
import { type LatestReleaseInfo } from './types'

// The landing is the primary release source: it publishes latest.json and
// serves the release ZIPs and SHA256SUMS.txt at deterministic /apk/ paths.
const APK_BASE_URL = `${ENV.landingUrl}/apk/`
const LATEST_JSON_URL = `${APK_BASE_URL}latest.json`
const CHECKSUM_ASSET_NAME = 'SHA256SUMS.txt'
const REQUEST_TIMEOUT = 10000

const landingReleaseSchema = z
  .object({
    // A present TV block means the release shipped a valid TV archive; only its
    // presence matters here (the ZIP is verified against SHA256SUMS.txt later).
    tv: z.object({}).passthrough().nullish().optional(),
    version: z.string().regex(/^\d+\.\d+\.\d+$/),
  })
  .passthrough()

const resolveZipDownloadUrl = (version: string, preferTv: boolean, tvPresent: boolean) => {
  if (!preferTv) return `${APK_BASE_URL}slovo-propovedi-v${version}.zip`
  if (!tvPresent) return null
  return `${APK_BASE_URL}slovo-propovedi-tv-v${version}.zip`
}

export const fetchFromLanding = async (preferTv: boolean): Promise<LatestReleaseInfo | null> => {
  try {
    const { data } = await axios.get<unknown>(LATEST_JSON_URL, { timeout: REQUEST_TIMEOUT })
    const parsed = landingReleaseSchema.safeParse(data)
    if (!parsed.success) {
      console.warn('[version-check] Failed to fetch release from landing:', parsed.error)
      return null
    }

    const { version } = parsed.data
    return {
      body: '',
      htmlUrl: ENV.landingUrl,
      name: version,
      publishedAt: '',
      sha256SumsDownloadUrl: `${APK_BASE_URL}${CHECKSUM_ASSET_NAME}`,
      tagName: `v${version}`,
      version,
      zipDownloadUrl: resolveZipDownloadUrl(version, preferTv, parsed.data.tv != null),
    }
  } catch (error) {
    console.warn('[version-check] Failed to fetch release from landing:', error)
    return null
  }
}
