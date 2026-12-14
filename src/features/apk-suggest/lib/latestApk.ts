import z from 'zod'
import { ENV } from 'shared/config'
import { type ApkTarget } from './platform'

// Mirrors the landing page's parseRelease/parseTvArtifact trust chain
// (slovo-propovedi-landing/assets/js/main.js): /apk/latest.json is the single
// source of the served APK, the filename must be a plain .apk name, and a
// download url is only trusted when it stays under the same-origin /apk mount —
// otherwise it is derived from the file name. The CTA must never point off-site.
const APK_FILENAME_RE = /^[\w.-]+\.apk$/
const APK_DOWNLOAD_URL_RE = /^\/apk\/[\w.-]+\.apk$/
const SHA256_RE = /^[0-9a-f]{64}$/i

const artifactSchema = z.object({
  downloadUrl: z.string().optional(),
  filename: z.string().regex(APK_FILENAME_RE),
  sha256: z.string().regex(SHA256_RE),
  size: z.number().nonnegative(),
})

const latestReleaseSchema = z.object({
  date: z.string().refine(value => !Number.isNaN(Date.parse(value)), 'invalid date'),
  downloadUrl: z.string().optional(),
  filename: z.string().regex(APK_FILENAME_RE),
  sha256: z.string().regex(SHA256_RE),
  size: z.number().nonnegative(),
  tv: artifactSchema.nullish(),
  version: z.string().min(1),
})

export interface ApkArtifact {
  downloadUrl: string
  filename: string
}

export interface LatestApkRelease {
  phone: ApkArtifact
  tv: ApkArtifact | null
}

type ParsedArtifact = z.infer<typeof artifactSchema>

const toArtifact = ({ downloadUrl, filename }: ParsedArtifact): ApkArtifact => ({
  downloadUrl:
    downloadUrl && APK_DOWNLOAD_URL_RE.test(downloadUrl) ? downloadUrl : `/apk/${filename}`,
  filename,
})

/**
 * Parses the untrusted latest.json payload into trusted artifacts.
 * @param payload - Untrusted latest.json response body.
 * @returns Trusted phone and optional TV artifacts.
 * @throws {Error} When the payload is not a valid latest.json release.
 */
export const parseLatestRelease = (payload: unknown): LatestApkRelease => {
  const parsed = latestReleaseSchema.safeParse(payload)
  if (!parsed.success) throw new Error(`latest.json: invalid payload: ${parsed.error.message}`)

  const { tv, ...phone } = parsed.data
  return { phone: toArtifact(phone), tv: tv ? toArtifact(tv) : null }
}

/**
 * Picks the artifact the landing CTA would serve for this visitor.
 * @param release - Trusted latest.json release.
 * @param target - Detected device family.
 * @returns The TV artifact when present, otherwise the phone build.
 */
export const selectApkArtifact = (release: LatestApkRelease, target: ApkTarget): ApkArtifact =>
  target === 'tv' ? (release.tv ?? release.phone) : release.phone

export const fetchLatestApkRelease = async (
  fetchImpl: typeof fetch = fetch,
): Promise<LatestApkRelease> => {
  const response = await fetchImpl(`${ENV.landingUrl}/apk/latest.json`)
  if (!response.ok) throw new Error(`latest.json: HTTP ${response.status}`)

  return parseLatestRelease(await response.json())
}

export interface RunApkInstallOptions {
  fetchRelease?: () => Promise<LatestApkRelease>
  navigate: (url: string) => void
  target: ApkTarget
}

/**
 * Downloads the platform artifact by navigating to its absolute landing url
 * (nginx serves it with Content-Disposition: attachment). Any failure falls
 * back to the landing root, whose CTA resolves the right artifact itself — the
 * «Установить» button must never be dead.
 * @param options - Download dependencies and the detected target.
 * @param options.target - Detected device family.
 * @param options.navigate - URL opener (top-level navigation on web).
 * @param options.fetchRelease - Latest release loader (defaults to latest.json).
 */
export const runApkInstall = async ({
  fetchRelease = fetchLatestApkRelease,
  navigate,
  target,
}: RunApkInstallOptions): Promise<void> => {
  try {
    const release = await fetchRelease()
    const artifact = selectApkArtifact(release, target)

    navigate(`${ENV.landingUrl}${artifact.downloadUrl}`)
  } catch (error) {
    console.error('APK download metadata unavailable, opening the landing page:', error)
    navigate(ENV.landingUrl)
  }
}
