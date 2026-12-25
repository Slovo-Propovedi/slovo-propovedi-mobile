import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from '@jest/globals'
import {
  collectExpoAudioProblems,
  collectFileProblems,
  parsePatchFileName,
  PATCH_PROBES,
  verifyPatch,
} from './check-patches.mjs'

// The fixtures follow the installed package instead of pinning a literal:
// patch-package renames "<package>+<version>.patch" on every dependency bump,
// so a hard-coded version goes stale the moment node_modules moves on.
const PROBED_PACKAGE = 'expo-font'
const NODE_MODULES_DIR = join(__dirname, '..', 'node_modules')

const readInstalledVersion = packageName =>
  JSON.parse(readFileSync(join(NODE_MODULES_DIR, packageName, 'package.json'), 'utf-8')).version

const nextPatchVersion = version => {
  const bumped = version.replace(/(\d+)$/, patch => String(Number(patch) + 1))

  if (bumped === version) throw new Error(`Cannot bump "${version}"`)

  return bumped
}

const INSTALLED_VERSION = readInstalledVersion(PROBED_PACKAGE)
const MISMATCHED_VERSION = nextPatchVersion(INSTALLED_VERSION)
const MATCHING_PATCH = `${PROBED_PACKAGE}+${INSTALLED_VERSION}.patch`
const MISMATCHED_PATCH = `${PROBED_PACKAGE}+${MISMATCHED_VERSION}.patch`
// The version is inert here: the package is absent, so verifyPatch never compares it.
const MISSING_PACKAGE_PATCH = 'missing-package+1.0.0.patch'
const PATCH_MARKER = 'PATCH(patch-package)'
const PACKAGE_JSON_WITH_SOURCE_BUILD = {
  expo: { autolinking: { buildFromSource: ['expo-audio'] } },
}

const PATCHED_SOURCE = `
  // ${PATCH_MARKER}: the loop getter touched the player off the main thread
  Property("loop") { playlist ->
    runOnMain {
      playlist.loopMode.value
    }
  }.set { playlist, mode -> playlist.loopMode = mode }
`

const EXPO_AUDIO_MODULE_PATH =
  'node_modules/expo-audio/android/src/main/java/expo/modules/audio/AudioModule.kt'
const EXPO_AUDIO_SEEK_INTERVAL_PATH =
  'node_modules/expo-audio/android/src/main/java/expo/modules/audio/service/SeekInterval.kt'
// Every expo-audio file the patch touches apart from the two with dedicated checks.
const EXPO_AUDIO_GENERIC_PROBE_FILES = [
  'node_modules/expo-audio/android/src/main/java/expo/modules/audio/AudioPlaylist.kt',
  'node_modules/expo-audio/android/src/main/java/expo/modules/audio/service/AudioControlsService.kt',
  'node_modules/expo-audio/android/src/main/java/expo/modules/audio/service/MetadataInjectingPlayer.kt',
  'node_modules/expo-audio/build/Audio.types.d.ts',
  'node_modules/expo-audio/build/AudioModule.types.d.ts',
  'node_modules/expo-audio/ios/AudioPlaylist.swift',
  'node_modules/expo-audio/src/Audio.types.ts',
  'node_modules/expo-audio/src/AudioModule.types.ts',
]

const PROBE_FILE_PATH = 'node_modules/example/build/Module.js'
const PROBE_FIX_SIGNATURE = 'loadAsync(name, input).catch'
// eslint-disable-next-line quotes -- the clause itself contains single quotes
const LINK_ROLE_CLAUSE = `role === 'link'`
// eslint-disable-next-line quotes -- the signature itself contains single quotes
const NUMBER_TAG_FAST_PATH_SIGNATURE = "typeof component === 'number'"
const MARKED_PROBE_SOURCE = `// ${PATCH_MARKER}: swallow async rejections
return loadAsync(name, input).catch(() => {})`
const UPSTREAM_FIXED_PROBE_SOURCE = 'return loadAsync(name, input).catch(() => {})'
const UNPATCHED_PROBE_SOURCE = 'return loadAsync(name, input)'

const UNWRAPPED_LOOP_GETTER = `
  // ${PATCH_MARKER}: the loop getter touched the player off the main thread
  Property("loop") { playlist ->
    playlist.loopMode.value
  }.set { playlist, mode -> playlist.loopMode = mode }
`

const PLAYER_AND_UNPATCHED_PLAYLIST = `
  Property("loop") { player ->
    runOnMain {
      player.ref.repeatMode == Player.REPEAT_MODE_ONE
    }
  }.set { player, isLooping -> player.ref.repeatMode = isLooping }
  // ${PATCH_MARKER}: the playlist loop getter needs a main-thread hop
  Property("loop") { playlist ->
    playlist.loopMode.value
  }.set { playlist, mode -> playlist.loopMode = mode }
`

const PATCHED_SEEK_INTERVAL_SOURCE = `
  internal fun seekIntervalMs(seconds: Double?): Long {
    // ${PATCH_MARKER}: non-positive values must fall back to the default too
    val resolved = seconds?.takeIf { it.isFinite() && it > 0.0 } ?: DEFAULT_SEEK_INTERVAL_SECONDS
    return (resolved * 1000).toLong().coerceAtLeast(MIN_SEEK_INTERVAL_MS)
  }
`

describe('parsePatchFileName', () => {
  test('splits an unscoped package name and version', () => {
    expect(parsePatchFileName(MATCHING_PATCH)).toEqual({
      packageName: PROBED_PACKAGE,
      version: INSTALLED_VERSION,
    })
  })

  test('restores the scope separator for scoped packages', () => {
    expect(parsePatchFileName('@scope+package+1.2.3.patch')).toEqual({
      packageName: '@scope/package',
      version: '1.2.3',
    })
  })

  test('rejects names without a version separator', () => {
    expect(() => parsePatchFileName('expo-font.patch')).toThrow(/Cannot parse/)
  })
})

describe('verifyPatch', () => {
  test('accepts a patch whose version matches the installed package', () => {
    expect(verifyPatch(MATCHING_PATCH)).toEqual([])
  })

  test('accepts the installed react-native-draggable-flatlist patch', () => {
    const packageName = 'react-native-draggable-flatlist'
    const version = readInstalledVersion(packageName)

    expect(verifyPatch(`${packageName}+${version}.patch`)).toEqual([])
  })

  test('accepts the installed expo-audio patch', () => {
    const packageName = 'expo-audio'
    const version = readInstalledVersion(packageName)

    expect(verifyPatch(`${packageName}+${version}.patch`)).toEqual([])
  })

  test('accepts the installed expo-intent-launcher patch', () => {
    const packageName = 'expo-intent-launcher'
    const version = readInstalledVersion(packageName)

    expect(verifyPatch(`${packageName}+${version}.patch`)).toEqual([])
  })

  test('accepts the installed react-native-web patch', () => {
    const packageName = 'react-native-web'
    const version = readInstalledVersion(packageName)

    expect(verifyPatch(`${packageName}+${version}.patch`)).toEqual([])
  })

  test('accepts the installed react-native patch', () => {
    const packageName = 'react-native'
    const version = readInstalledVersion(packageName)

    expect(verifyPatch(`${packageName}+${version}.patch`)).toEqual([])
  })

  test('reports a version mismatch', () => {
    const errors = verifyPatch(MISMATCHED_PATCH)

    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain(`targets ${MISMATCHED_VERSION}`)
    expect(errors[0]).toContain('is installed')
  })

  test('reports a missing package', () => {
    const errors = verifyPatch(MISSING_PACKAGE_PATCH)

    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('package missing-package not installed')
  })
})

describe('PATCH_PROBES', () => {
  test('generic expo-audio probes cover every patched file without a dedicated check', () => {
    const probedFiles = PATCH_PROBES['expo-audio'].files

    expect(probedFiles).toEqual(
      expect.arrayContaining([EXPO_AUDIO_MODULE_PATH, ...EXPO_AUDIO_GENERIC_PROBE_FILES]),
    )
    expect(probedFiles).not.toContain(EXPO_AUDIO_SEEK_INTERVAL_PATH)
  })

  test('detects a lost patch marker on every generically probed expo-audio file', () => {
    for (const filePath of EXPO_AUDIO_GENERIC_PROBE_FILES)
      expect(collectFileProblems({ filePath, source: '// unpatched upstream source' })).toEqual([
        `${filePath}: patch signature missing — patch did not apply (reinstall or re-create)`,
      ])
  })

  test('expo-intent-launcher probes require all required signatures', () => {
    expect(PATCH_PROBES['expo-intent-launcher'].requiredSignatures).toEqual([
      'toJSSafeBundle',
      'toJSSafeValue',
      'isActivityAvailable',
    ])
  })

  test('react-native probes require the TouchableOpacity memoization and Fragment signatures', () => {
    expect(PATCH_PROBES['react-native'].files).toEqual([
      'node_modules/react-native/Libraries/Components/TV/tagForComponentOrHandle.js',
      'node_modules/react-native/Libraries/Components/Touchable/TouchableOpacity.js',
    ])
    expect(PATCH_PROBES['react-native'].requiredSignatures).toEqual([
      '_accessibilityStateSig',
      'React.Fragment',
    ])
    expect(PATCH_PROBES['react-native'].fileSignatures).toEqual({
      'node_modules/react-native/Libraries/Components/TV/tagForComponentOrHandle.js': [
        NUMBER_TAG_FAST_PATH_SIGNATURE,
      ],
    })
  })

  test('react-native-web probes forbid the native-link assumption', () => {
    expect(PATCH_PROBES['react-native-web'].forbiddenSignatures).toEqual([LINK_ROLE_CLAUSE])
  })
})

describe('collectFileProblems', () => {
  const collect = source =>
    collectFileProblems({
      filePath: PROBE_FILE_PATH,
      fixSignature: PROBE_FIX_SIGNATURE,
      source,
    })

  test('accepts a patched file', () => {
    expect(collect(MARKED_PROBE_SOURCE)).toEqual([])
  })

  test('accepts a patched file even when the upstream fix is present', () => {
    expect(collect(MARKED_PROBE_SOURCE + UPSTREAM_FIXED_PROBE_SOURCE)).toEqual([])
  })

  test('reports an upstream fix applied without a patch marker', () => {
    expect(collect(UPSTREAM_FIXED_PROBE_SOURCE)).toEqual([
      `${PROBE_FILE_PATH}: upstream fix detected without a patch marker — ` +
        'delete the patch if it covers this',
    ])
  })

  test('reports a missing patch signature', () => {
    expect(collect(UNPATCHED_PROBE_SOURCE)).toEqual([
      `${PROBE_FILE_PATH}: patch signature missing — patch did not apply (reinstall or re-create)`,
    ])
  })

  test('reports a missing target file', () => {
    expect(collect(null)).toEqual([
      `${PROBE_FILE_PATH}: target not found — package layout changed, review the patch`,
    ])
  })

  test('reports a missing signature when no fix signature is declared', () => {
    const problems = collectFileProblems({
      filePath: PROBE_FILE_PATH,
      source: UNPATCHED_PROBE_SOURCE,
    })

    expect(problems).toHaveLength(1)
    expect(problems[0]).toContain('patch signature missing')
  })

  test('accepts a patched file that carries every required signature', () => {
    expect(
      collectFileProblems({
        filePath: PROBE_FILE_PATH,
        requiredSignatures: ['toJSSafeBundle', 'toJSSafeValue'],
        source: `// ${PATCH_MARKER}: sanitize third-party extras\nprivate fun Bundle.toJSSafeBundle() = toJSSafeValue()`,
      }),
    ).toEqual([])
  })

  test('reports a required signature missing from a patched file', () => {
    expect(
      collectFileProblems({
        filePath: PROBE_FILE_PATH,
        requiredSignatures: ['toJSSafeBundle', 'toJSSafeValue'],
        source: `// ${PATCH_MARKER}: partial patch\nprivate fun Bundle.toJSSafeBundle() = this`,
      }),
    ).toEqual([
      `${PROBE_FILE_PATH}: required signature "toJSSafeValue" missing from the patched file — ` +
        'patch is partial',
    ])
  })

  test('accepts a patched file without a forbidden signature', () => {
    expect(
      collectFileProblems({
        filePath: PROBE_FILE_PATH,
        forbiddenSignatures: [LINK_ROLE_CLAUSE],
        source: `// ${PATCH_MARKER}: synthesize the press\nconst isNativeInteractiveElement = y`,
      }),
    ).toEqual([])
  })

  test('reports a forbidden signature still present in a patched file', () => {
    expect(
      collectFileProblems({
        filePath: PROBE_FILE_PATH,
        forbiddenSignatures: [LINK_ROLE_CLAUSE],
        source: `// ${PATCH_MARKER}: stale patch\nconst isNativeInteractiveElement = role === 'link' || y`,
      }),
    ).toEqual([
      `${PROBE_FILE_PATH}: forbidden signature "${LINK_ROLE_CLAUSE}" still present — ` +
        'the patch did not remove it',
    ])
  })

  test('keeps the did-not-apply error when the marker is absent', () => {
    expect(
      collectFileProblems({
        filePath: PROBE_FILE_PATH,
        requiredSignatures: ['toJSSafeBundle'],
        source: 'private fun Bundle.toJSSafeBundle() = this',
      }),
    ).toEqual([
      `${PROBE_FILE_PATH}: patch signature missing — patch did not apply (reinstall or re-create)`,
    ])
  })
})

describe('collectExpoAudioProblems', () => {
  const collect = ({ audioModuleSource, packageJson }) =>
    collectExpoAudioProblems({
      audioModuleSource,
      packageJson,
      seekIntervalSource: PATCHED_SEEK_INTERVAL_SOURCE,
    })

  test('accepts a patched source built from source', () => {
    expect(
      collect({
        audioModuleSource: PATCHED_SOURCE,
        packageJson: PACKAGE_JSON_WITH_SOURCE_BUILD,
      }),
    ).toEqual([])
  })

  test('reports a loop getter that is not wrapped in runOnMain', () => {
    const problems = collect({
      audioModuleSource: UNWRAPPED_LOOP_GETTER,
      packageJson: PACKAGE_JSON_WITH_SOURCE_BUILD,
    })

    expect(problems).toHaveLength(1)
    expect(problems[0]).toContain('is not wrapped in runOnMain')
  })

  test('targets the patched playlist getter when an earlier loop property exists', () => {
    const problems = collect({
      audioModuleSource: PLAYER_AND_UNPATCHED_PLAYLIST,
      packageJson: PACKAGE_JSON_WITH_SOURCE_BUILD,
    })

    expect(problems).toHaveLength(1)
    expect(problems[0]).toContain('is not wrapped in runOnMain')
  })

  test('reports a missing patch marker', () => {
    const problems = collect({
      audioModuleSource: PATCHED_SOURCE.replace(PATCH_MARKER, ''),
      packageJson: PACKAGE_JSON_WITH_SOURCE_BUILD,
    })

    expect(problems).toHaveLength(1)
    expect(problems[0]).toContain('patch marker PATCH(patch-package) missing')
  })

  test('reports a missing buildFromSource list', () => {
    const problems = collect({
      audioModuleSource: PATCHED_SOURCE,
      packageJson: { expo: { autolinking: {} } },
    })

    expect(problems).toHaveLength(1)
    expect(problems[0]).toContain('is not in expo.autolinking.buildFromSource')
  })

  test('reports a buildFromSource list without expo-audio', () => {
    const problems = collect({
      audioModuleSource: PATCHED_SOURCE,
      packageJson: { expo: { autolinking: { buildFromSource: ['expo-font'] } } },
    })

    expect(problems).toHaveLength(1)
    expect(problems[0]).toContain('is not in expo.autolinking.buildFromSource')
  })

  test('reports an unreadable package.json', () => {
    const problems = collect({
      audioModuleSource: PATCHED_SOURCE,
      packageJson: null,
    })

    expect(problems).toHaveLength(1)
    expect(problems[0]).toContain('cannot read package.json')
  })

  test('reports a missing AudioModule.kt', () => {
    expect(
      collect({
        audioModuleSource: '',
        packageJson: PACKAGE_JSON_WITH_SOURCE_BUILD,
      }),
    ).toEqual(['expo-audio AudioModule.kt not found — cannot verify the loop-getter patch'])
  })

  test('reports a missing SeekInterval.kt', () => {
    expect(
      collectExpoAudioProblems({
        audioModuleSource: PATCHED_SOURCE,
        packageJson: PACKAGE_JSON_WITH_SOURCE_BUILD,
        seekIntervalSource: '',
      }),
    ).toEqual(['expo-audio SeekInterval.kt not found — cannot verify the seek-interval patch'])
  })

  test('reports a missing patch marker in SeekInterval.kt', () => {
    expect(
      collectExpoAudioProblems({
        audioModuleSource: PATCHED_SOURCE,
        packageJson: PACKAGE_JSON_WITH_SOURCE_BUILD,
        seekIntervalSource: PATCHED_SEEK_INTERVAL_SOURCE.replace(PATCH_MARKER, ''),
      }),
    ).toEqual(['patch marker PATCH(patch-package) missing in SeekInterval.kt'])
  })

  test('reports a seekIntervalMs without the non-positive fallback', () => {
    const problems = collectExpoAudioProblems({
      audioModuleSource: PATCHED_SOURCE,
      packageJson: PACKAGE_JSON_WITH_SOURCE_BUILD,
      seekIntervalSource: PATCHED_SEEK_INTERVAL_SOURCE.replace(' && it > 0.0', ''),
    })

    expect(problems).toHaveLength(1)
    expect(problems[0]).toContain('does not fall back to the default on non-positive input')
  })
})
