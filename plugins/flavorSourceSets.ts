import fs from 'fs'
import path from 'path'
import {
  buildProdFlavorManifest,
  DEV_FLAVOR_MANIFEST,
  TV_FLAVOR_MANIFEST,
} from './flavorManifests.ts'
import {
  DEV_APP_NAME_STRINGS,
  PROD_APP_NAME_STRINGS,
  TV_APP_NAME_STRINGS,
} from './gradleSnippets.ts'

// Per-flavor files written into android/app/src/<flavor> by withAndroidFlavors
// during `expo prebuild`: the launcher label (strings.xml) and the VIEW-scheme
// split (manifest override). Both are additive to the main source set, so the
// flavor manifests only remove or add intent-filters — never activities.
const APP_NAME_PATH = 'res/values/strings.xml'
const MANIFEST_PATH = 'AndroidManifest.xml'

const writeSourceSetFile = (
  projectRoot: string,
  flavor: string,
  relativePath: string,
  content: string,
): void => {
  const filePath = path.join(projectRoot, 'app', 'src', flavor, relativePath)
  const existingContent = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : ''

  if (existingContent === content) return

  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, content)
}

// `tv` is a separate app (applicationId ru.slovopropovedi.tv) with its own
// label and its own scheme set: it keeps the shared `slovo-propovedi` filter
// and drops the dev-client one, but claims no https App Links.
export const writeFlavorSourceSets = (projectRoot: string, webHostname: string): void => {
  const flavors: Record<string, { manifest: string; strings: string }> = {
    dev: { manifest: DEV_FLAVOR_MANIFEST, strings: DEV_APP_NAME_STRINGS },
    prod: { manifest: buildProdFlavorManifest(webHostname), strings: PROD_APP_NAME_STRINGS },
    tv: { manifest: TV_FLAVOR_MANIFEST, strings: TV_APP_NAME_STRINGS },
  }

  for (const [flavor, files] of Object.entries(flavors)) {
    writeSourceSetFile(projectRoot, flavor, APP_NAME_PATH, files.strings)
    writeSourceSetFile(projectRoot, flavor, MANIFEST_PATH, files.manifest)
  }
}
