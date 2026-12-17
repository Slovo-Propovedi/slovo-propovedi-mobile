import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type AndroidManifest, type ExportedConfig } from '@expo/config-plugins'
import { withTvDreamService } from './withTvDreamService'

const NAMESPACE = 'ru.test'
const FALLBACK_NAMESPACE = 'ru.fallback'
const STALE_NAMESPACE = 'com.stale'
const SERVICE_CLASS_NAME = 'SplashDreamService'
const DREAM_ACTION = 'android.service.dreams.DreamService'
const DEFAULT_CATEGORY = 'android.intent.category.DEFAULT'
const DREAM_META_DATA = 'android.service.dream'
const DREAM_INFO_REF = '@xml/dream_info'
const SERVICE_PATH = `app/src/main/java/ru/test/${SERVICE_CLASS_NAME}.kt`
const FALLBACK_SERVICE_PATH = `app/src/main/java/ru/fallback/${SERVICE_CLASS_NAME}.kt`
const LAYOUT_PATH = 'app/src/main/res/layout/dream_splash.xml'
const DREAM_INFO_PATH = 'app/src/main/res/xml/dream_info.xml'

const createManifest = (): AndroidManifest => ({
  manifest: {
    $: { package: NAMESPACE, 'xmlns:android': 'http://schemas.android.com/apk/res/android' },
    application: [
      {
        $: { 'android:name': '.MainApplication' },
        activity: [{ $: { 'android:name': '.MainActivity' } }],
      },
    ],
    queries: [],
  },
})

const createMainActivity = async (
  platformProjectRoot: string,
  packageName: string,
): Promise<void> => {
  const directory = join(platformProjectRoot, 'app/src/main/java', packageName.replace(/\./g, '/'))

  await mkdir(directory, { recursive: true })
  await writeFile(
    join(directory, 'MainActivity.kt'),
    `package ${packageName}\n\nclass MainActivity\n`,
  )
}

const createPlatformProjectRoot = async (options?: {
  gradle?: string
  mainActivityPackage?: string
}): Promise<string> => {
  const platformProjectRoot = await mkdtemp(join(tmpdir(), 'tv-dream-'))

  if (options?.gradle !== undefined) {
    await mkdir(join(platformProjectRoot, 'app'), { recursive: true })
    await writeFile(join(platformProjectRoot, 'app/build.gradle'), options.gradle)
  }

  if (options?.mainActivityPackage)
    await createMainActivity(platformProjectRoot, options.mainActivityPackage)

  return platformProjectRoot
}

const runManifestMod = async (
  manifest: AndroidManifest,
  platformProjectRoot: string,
): Promise<AndroidManifest> => {
  const baseConfig = { name: 'test', slug: 'test' }
  // ConfigPlugin is typed ExpoConfig → ExpoConfig; the mods it registers live on ExportedConfig.
  const manifestMod = (withTvDreamService(baseConfig) as ExportedConfig).mods?.android?.manifest

  if (!manifestMod) throw new Error('withTvDreamService did not register a manifest mod')

  const result = await manifestMod({
    ...baseConfig,
    modRawConfig: baseConfig,
    modRequest: {
      introspect: false,
      modName: 'manifest',
      platform: 'android',
      platformProjectRoot,
      projectRoot: platformProjectRoot,
    },
    modResults: manifest,
  })

  return result.modResults
}

const runDangerousMod = async (platformProjectRoot: string): Promise<void> => {
  const baseConfig = { name: 'test', slug: 'test' }
  const dangerousMod = (withTvDreamService(baseConfig) as ExportedConfig).mods?.android?.dangerous

  if (!dangerousMod) throw new Error('withTvDreamService did not register a dangerous mod')

  await dangerousMod({
    ...baseConfig,
    modRawConfig: baseConfig,
    modRequest: {
      introspect: false,
      modName: 'dangerous',
      platform: 'android',
      platformProjectRoot,
      projectRoot: platformProjectRoot,
    },
    modResults: {},
  })
}

const servicesOf = (manifest: AndroidManifest) => manifest.manifest.application?.[0].service ?? []

const dreamServicesOf = (manifest: AndroidManifest) =>
  servicesOf(manifest).filter(service =>
    service.$['android:name'].endsWith(`.${SERVICE_CLASS_NAME}`),
  )

const withTempProject = async (
  options: Parameters<typeof createPlatformProjectRoot>[0],
  run: (platformProjectRoot: string) => Promise<void>,
): Promise<void> => {
  const platformProjectRoot = await createPlatformProjectRoot(options)

  try {
    await run(platformProjectRoot)
  } finally {
    await rm(platformProjectRoot, { force: true, recursive: true })
  }
}

const GRADLE_WITH_NAMESPACE = `android {\n    namespace '${NAMESPACE}'\n}\n`

describe('withTvDreamService manifest', () => {
  test('registers the dream service with the full class name, action, category and meta-data', async () => {
    await withTempProject({ gradle: GRADLE_WITH_NAMESPACE }, async platformProjectRoot => {
      const result = await runManifestMod(createManifest(), platformProjectRoot)
      const services = dreamServicesOf(result)

      expect(services).toHaveLength(1)
      expect(services[0]).toEqual({
        $: { 'android:exported': 'true', 'android:name': `${NAMESPACE}.${SERVICE_CLASS_NAME}` },
        'intent-filter': [
          {
            action: [{ $: { 'android:name': DREAM_ACTION } }],
            category: [{ $: { 'android:name': DEFAULT_CATEGORY } }],
          },
        ],
        'meta-data': [
          { $: { 'android:name': DREAM_META_DATA, 'android:resource': DREAM_INFO_REF } },
        ],
      })
    })
  })

  test('is idempotent when prebuild runs again on its own output', async () => {
    await withTempProject({ gradle: GRADLE_WITH_NAMESPACE }, async platformProjectRoot => {
      const once = await runManifestMod(createManifest(), platformProjectRoot)
      const twice = await runManifestMod(once, platformProjectRoot)

      expect(dreamServicesOf(twice)).toHaveLength(1)
      expect(twice).toEqual(once)
    })
  })

  test('prefers the MainActivity package over the template build.gradle namespace', async () => {
    await withTempProject(
      {
        gradle: `android {\n    namespace '${STALE_NAMESPACE}'\n}\n`,
        mainActivityPackage: NAMESPACE,
      },
      async platformProjectRoot => {
        const result = await runManifestMod(createManifest(), platformProjectRoot)

        expect(dreamServicesOf(result)[0].$['android:name']).toBe(
          `${NAMESPACE}.${SERVICE_CLASS_NAME}`,
        )
      },
    )
  })

  test('falls back to the build.gradle namespace when MainActivity.kt is missing', async () => {
    await withTempProject({ gradle: GRADLE_WITH_NAMESPACE }, async platformProjectRoot => {
      const result = await runManifestMod(createManifest(), platformProjectRoot)

      expect(dreamServicesOf(result)[0].$['android:name']).toBe(
        `${NAMESPACE}.${SERVICE_CLASS_NAME}`,
      )
    })
  })

  test('fails fast when no namespace can be resolved', async () => {
    await withTempProject({}, async platformProjectRoot => {
      await expect(runManifestMod(createManifest(), platformProjectRoot)).rejects.toThrow(
        'withTvDreamService: namespace not found',
      )
    })
  })
})

describe('withTvDreamService files', () => {
  test('writes the Kotlin dream service under the resolved namespace package', async () => {
    await withTempProject({ mainActivityPackage: NAMESPACE }, async platformProjectRoot => {
      await runDangerousMod(platformProjectRoot)

      const source = await readFile(join(platformProjectRoot, SERVICE_PATH), 'utf8')

      expect(source).toContain(`package ${NAMESPACE}\n`)
      expect(source).toContain(`class ${SERVICE_CLASS_NAME} : DreamService()`)
      expect(source).toContain('setInteractive(false)')
      expect(source).toContain('setFullscreen(true)')
    })
  })

  test('forces night resources so the dream always renders the dark splash variant', async () => {
    await withTempProject({ gradle: GRADLE_WITH_NAMESPACE }, async platformProjectRoot => {
      await runDangerousMod(platformProjectRoot)

      const source = await readFile(join(platformProjectRoot, SERVICE_PATH), 'utf8')

      expect(source).toContain('Configuration.UI_MODE_NIGHT_MASK')
      expect(source).toContain('Configuration.UI_MODE_NIGHT_YES')
      expect(source).toContain('createConfigurationContext(')
      expect(source).toContain('LayoutInflater.from(nightContext)')
      expect(source).toContain('inflate(R.layout.dream_splash, null)')
      expect(source).toContain('setContentView(')
    })
  })

  test('derives the Kotlin file path from the MainActivity package', async () => {
    await withTempProject(
      { mainActivityPackage: FALLBACK_NAMESPACE },
      async platformProjectRoot => {
        await runDangerousMod(platformProjectRoot)

        const source = await readFile(join(platformProjectRoot, FALLBACK_SERVICE_PATH), 'utf8')

        expect(source).toContain(`package ${FALLBACK_NAMESPACE}\n`)
      },
    )
  })

  test('falls back to the build.gradle namespace for the files', async () => {
    await withTempProject({ gradle: GRADLE_WITH_NAMESPACE }, async platformProjectRoot => {
      await runDangerousMod(platformProjectRoot)

      const source = await readFile(join(platformProjectRoot, SERVICE_PATH), 'utf8')

      expect(source).toContain(`package ${NAMESPACE}\n`)
    })
  })

  test('writes the fullscreen dream layout over the splash background and logo', async () => {
    await withTempProject({ gradle: GRADLE_WITH_NAMESPACE }, async platformProjectRoot => {
      await runDangerousMod(platformProjectRoot)

      const layout = await readFile(join(platformProjectRoot, LAYOUT_PATH), 'utf8')

      expect(layout).toContain('@color/splashscreen_background')
      expect(layout).toContain('@drawable/splashscreen_logo')
      expect(layout).toContain('android:scaleType="fitCenter"')
      expect(layout).toContain('android:layout_width="match_parent"')
      expect(layout).toContain('android:layout_height="match_parent"')
    })
  })

  test('writes the minimal dream_info resource', async () => {
    await withTempProject({ gradle: GRADLE_WITH_NAMESPACE }, async platformProjectRoot => {
      await runDangerousMod(platformProjectRoot)

      const dreamInfo = await readFile(join(platformProjectRoot, DREAM_INFO_PATH), 'utf8')

      expect(dreamInfo).toContain('<dream')
      expect(dreamInfo).toContain('xmlns:android="http://schemas.android.com/apk/res/android"')
    })
  })

  test('writes identical files when prebuild runs again on its own output', async () => {
    await withTempProject({ gradle: GRADLE_WITH_NAMESPACE }, async platformProjectRoot => {
      await runDangerousMod(platformProjectRoot)
      const first = await Promise.all([
        readFile(join(platformProjectRoot, SERVICE_PATH), 'utf8'),
        readFile(join(platformProjectRoot, LAYOUT_PATH), 'utf8'),
        readFile(join(platformProjectRoot, DREAM_INFO_PATH), 'utf8'),
      ])

      await runDangerousMod(platformProjectRoot)
      const second = await Promise.all([
        readFile(join(platformProjectRoot, SERVICE_PATH), 'utf8'),
        readFile(join(platformProjectRoot, LAYOUT_PATH), 'utf8'),
        readFile(join(platformProjectRoot, DREAM_INFO_PATH), 'utf8'),
      ])

      expect(second).toEqual(first)
    })
  })
})
