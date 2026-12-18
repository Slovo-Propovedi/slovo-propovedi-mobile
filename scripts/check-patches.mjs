#!/usr/bin/env node

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const PATCHES_DIR = 'patches'
const EXPO_AUDIO = 'expo-audio'
const EXPO_AUDIO_MODULE_PATH =
  'node_modules/expo-audio/android/src/main/java/expo/modules/audio/AudioModule.kt'
const EXPO_AUDIO_PLAYLIST_PATH =
  'node_modules/expo-audio/android/src/main/java/expo/modules/audio/AudioPlaylist.kt'
const EXPO_AUDIO_CONTROLS_SERVICE_PATH =
  'node_modules/expo-audio/android/src/main/java/expo/modules/audio/service/AudioControlsService.kt'
const EXPO_AUDIO_METADATA_PLAYER_PATH =
  'node_modules/expo-audio/android/src/main/java/expo/modules/audio/service/MetadataInjectingPlayer.kt'
const EXPO_AUDIO_SEEK_INTERVAL_PATH =
  'node_modules/expo-audio/android/src/main/java/expo/modules/audio/service/SeekInterval.kt'
const EXPO_INTENT_LAUNCHER_MODULE_PATH =
  'node_modules/expo-intent-launcher/android/src/main/java/expo/modules/intentlauncher/IntentLauncherModule.kt'
const PACKAGE_JSON_PATH = 'package.json'
const PATCH_MARKER = 'PATCH(patch-package)'
const LOOP_PROPERTY = 'Property("loop")'
const SEEK_INTERVAL_HARDENING_SIGNATURE = 'it > 0.0'
const RN_WEB_MODAL_FOCUS_TRAP_FILES = [
  'node_modules/react-native-web/dist/cjs/exports/Modal/ModalFocusTrap.js',
  'node_modules/react-native-web/dist/exports/Modal/ModalFocusTrap.js',
  'node_modules/react-native-web/src/exports/Modal/ModalFocusTrap.js',
]
const RN_WEB_MODAL_FOCUS_TRAP_SIGNATURE = 'active &&'

// Per-package probes for the tri-state check. `fixSignature` is the upstream
// equivalent of the patched code: seeing it without the marker means the
// package fixed the issue itself and the patch must be deleted.
// `requiredSignatures` proves a marker-carrying file actually received every
// patched symbol — a marker alone cannot tell a full apply from a partial one.
// `forbiddenSignatures` proves the patch actually REMOVED code, which presence
// checks alone cannot express. A package maps to an array when its patch covers
// hunks with different signatures (react-native-web: PressResponder + ModalFocusTrap).
export const PATCH_PROBES = {
  'expo-audio': {
    files: [
      EXPO_AUDIO_MODULE_PATH,
      EXPO_AUDIO_PLAYLIST_PATH,
      EXPO_AUDIO_CONTROLS_SERVICE_PATH,
      EXPO_AUDIO_METADATA_PLAYER_PATH,
      'node_modules/expo-audio/build/Audio.types.d.ts',
      'node_modules/expo-audio/build/AudioModule.types.d.ts',
      'node_modules/expo-audio/ios/AudioPlaylist.swift',
      'node_modules/expo-audio/src/Audio.types.ts',
      'node_modules/expo-audio/src/AudioModule.types.ts',
    ],
  },
  'expo-font': {
    files: ['node_modules/expo-font/build/FontLoader.web.js'],
    fixSignature: 'ExpoFontLoader.loadAsync(name, input).catch',
  },
  'expo-intent-launcher': {
    files: [EXPO_INTENT_LAUNCHER_MODULE_PATH],
    requiredSignatures: ['toJSSafeBundle', 'toJSSafeValue', 'isActivityAvailable'],
    requiresSourceBuild: true,
  },
  'react-native-draggable-flatlist': {
    files: [
      'node_modules/react-native-draggable-flatlist/src/components/DraggableFlatList.tsx',
      'node_modules/react-native-draggable-flatlist/lib/module/components/DraggableFlatList.js',
      'node_modules/react-native-draggable-flatlist/lib/commonjs/components/DraggableFlatList.js',
    ],
    fixSignature: 'requestAnimationFrame(',
  },
  'react-native-gesture-handler': {
    files: [
      'node_modules/react-native-gesture-handler/src/web/tools/PointerEventManager.ts',
      'node_modules/react-native-gesture-handler/lib/module/web/tools/PointerEventManager.js',
    ],
    fixSignature: 'catch',
  },
  'react-native-web': [
    {
      files: [
        'node_modules/react-native-web/dist/cjs/modules/usePressEvents/PressResponder.js',
        'node_modules/react-native-web/dist/modules/usePressEvents/PressResponder.js',
        'node_modules/react-native-web/src/modules/usePressEvents/PressResponder.js',
      ],
      requiredSignatures: ['upstream #2926'],
      forbiddenSignatures: ["role === 'link'"],
    },
    {
      files: RN_WEB_MODAL_FOCUS_TRAP_FILES,
      requiredSignatures: [RN_WEB_MODAL_FOCUS_TRAP_SIGNATURE],
    },
  ],
}

const GREEN = '\x1b[32m'
const RED = '\x1b[31m'
const RESET = '\x1b[0m'

const fail = message => {
  console.error(`${RED}✗ ${message}${RESET}`)
  process.exit(1)
}

// patch-package encodes scoped package names as "@scope+name+version.patch",
// so split on the last "+" and turn the scope separator back into "/".
export const parsePatchFileName = fileName => {
  const base = fileName.slice(0, -'.patch'.length)
  const lastPlus = base.lastIndexOf('+')

  if (lastPlus === -1) {
    throw new Error(`Cannot parse "${fileName}" (expected "<package>+<version>.patch")`)
  }

  const rawName = base.slice(0, lastPlus)
  const version = base.slice(lastPlus + 1)
  const packageName = rawName.startsWith('@') ? rawName.replace('+', '/') : rawName

  return { packageName, version }
}

const readInstalledVersion = packageName => {
  const manifestPath = join('node_modules', packageName, 'package.json')

  if (!existsSync(manifestPath)) {
    return null
  }

  try {
    return JSON.parse(readFileSync(manifestPath, 'utf-8')).version
  } catch {
    return null
  }
}

const sliceBetween = (source, startMarker, endMarker) => {
  const start = source.indexOf(startMarker)
  const end = source.indexOf(endMarker, start + 1)

  if (start === -1 || end === -1) {
    return null
  }

  return source.slice(start, end)
}

const findLoopGetter = source => {
  const markerIndex = source.indexOf(PATCH_MARKER)
  const loopIndex =
    markerIndex === -1
      ? source.lastIndexOf(LOOP_PROPERTY)
      : source.indexOf(LOOP_PROPERTY, markerIndex)

  return loopIndex === -1 ? null : sliceBetween(source.slice(loopIndex), LOOP_PROPERTY, '.set')
}

const readFileOrNull = path => {
  try {
    return readFileSync(path, 'utf-8')
  } catch {
    return null
  }
}

const readJsonOrNull = path => {
  try {
    return JSON.parse(readFileOrNull(path))
  } catch {
    return null
  }
}

export const collectFileProblems = ({
  filePath,
  source,
  fixSignature,
  requiredSignatures,
  forbiddenSignatures,
}) => {
  if (!source) {
    return [`${filePath}: target not found — package layout changed, review the patch`]
  }

  if (!source.includes(PATCH_MARKER)) {
    if (fixSignature && source.includes(fixSignature)) {
      return [
        `${filePath}: upstream fix detected without a patch marker — delete the patch if it covers this`,
      ]
    }

    return [`${filePath}: patch signature missing — patch did not apply (reinstall or re-create)`]
  }

  const missingSignatures = (requiredSignatures ?? [])
    .filter(signature => !source.includes(signature))
    .map(
      signature =>
        `${filePath}: required signature "${signature}" missing from the patched file — ` +
        'patch is partial',
    )

  const leftoverSignatures = (forbiddenSignatures ?? [])
    .filter(signature => source.includes(signature))
    .map(
      signature =>
        `${filePath}: forbidden signature "${signature}" still present — ` +
        'the patch did not remove it',
    )

  return [...missingSignatures, ...leftoverSignatures]
}

const collectSeekIntervalProblems = seekIntervalSource => {
  if (!seekIntervalSource) {
    return ['expo-audio SeekInterval.kt not found — cannot verify the seek-interval patch']
  }

  const problems = []

  if (!seekIntervalSource.includes(PATCH_MARKER)) {
    problems.push('patch marker PATCH(patch-package) missing in SeekInterval.kt')
  }

  if (!seekIntervalSource.includes(SEEK_INTERVAL_HARDENING_SIGNATURE)) {
    problems.push(
      'seekIntervalMs does not fall back to the default on non-positive input — ' +
        'the patch did not apply',
    )
  }

  return problems
}

/**
 * A node_modules patch only reaches the APK when the package is built from
 * source; otherwise autolinking pulls the prebuilt AAR and the patch is inert.
 */
const collectSourceBuildProblems = ({ packageJson, packageName }) => {
  if (!packageJson) {
    return ['cannot read package.json — cannot verify the source-build invariant']
  }

  const buildFromSource = packageJson.expo?.autolinking?.buildFromSource

  if (!Array.isArray(buildFromSource) || !buildFromSource.includes(packageName)) {
    return [
      `${packageName} is not in expo.autolinking.buildFromSource — the patch is inert (prebuilt AAR)`,
    ]
  }

  return []
}

export const collectExpoAudioProblems = ({
  audioModuleSource,
  seekIntervalSource,
  packageJson,
}) => {
  if (!audioModuleSource) {
    return ['expo-audio AudioModule.kt not found — cannot verify the loop-getter patch']
  }

  const problems = []

  if (!audioModuleSource.includes(PATCH_MARKER)) {
    problems.push('patch marker PATCH(patch-package) missing in AudioModule.kt')
  }

  // AudioModule.kt has two "loop" properties; anchor to the patched AudioPlaylist one
  // when the marker is present so the earlier player getter cannot mask a regression.
  const loopGetter = findLoopGetter(audioModuleSource)

  if (!loopGetter?.includes('runOnMain')) {
    problems.push('Property("loop") getter is not wrapped in runOnMain — the patch did not apply')
  }

  problems.push(...collectSeekIntervalProblems(seekIntervalSource))
  problems.push(...collectSourceBuildProblems({ packageJson, packageName: EXPO_AUDIO }))

  return problems
}

export const verifyPatch = file => {
  let parsed

  try {
    parsed = parsePatchFileName(file)
  } catch (error) {
    return [error.message]
  }

  const { packageName, version: patchVersion } = parsed
  const installedVersion = readInstalledVersion(packageName)

  if (!installedVersion) {
    return [
      `package ${packageName} not installed or unreadable; patch ${file} is stale — ` +
        `reinstall deps or remove the patch`,
    ]
  }

  if (installedVersion !== patchVersion) {
    return [
      `Patch ${file} targets ${patchVersion} but ${installedVersion} is installed. ` +
        `If upstream fixed the issue, delete the patch and run: yarn patch-package ${packageName}  ` +
        `(recreate only if still needed). See docs/debt.md.`,
    ]
  }

  const probeEntry = PATCH_PROBES[packageName]
  const probes =
    probeEntry === undefined ? [] : Array.isArray(probeEntry) ? probeEntry : [probeEntry]
  const probeProblems = probes.flatMap(probe =>
    probe.files.flatMap(filePath =>
      collectFileProblems({
        filePath,
        source: readFileOrNull(filePath),
        fixSignature: probe.fixSignature,
        requiredSignatures: probe.requiredSignatures,
        forbiddenSignatures: probe.forbiddenSignatures,
      }),
    ),
  )

  for (const probe of probes) {
    if (!probe.requiresSourceBuild) continue
    probeProblems.push(
      ...collectSourceBuildProblems({
        packageJson: readJsonOrNull(PACKAGE_JSON_PATH),
        packageName,
      }),
    )
  }

  if (packageName !== EXPO_AUDIO) {
    return probeProblems
  }

  return [
    ...probeProblems,
    ...collectExpoAudioProblems({
      audioModuleSource: readFileOrNull(EXPO_AUDIO_MODULE_PATH),
      seekIntervalSource: readFileOrNull(EXPO_AUDIO_SEEK_INTERVAL_PATH),
      packageJson: readJsonOrNull(PACKAGE_JSON_PATH),
    }).map(problem => `${file}: ${problem}`),
  ]
}

const main = () => {
  if (!existsSync(PATCHES_DIR)) {
    fail(`patches directory "${PATCHES_DIR}" not found`)
  }

  const patchFiles = readdirSync(PATCHES_DIR)
    .filter(name => name.endsWith('.patch'))
    .sort()
  const errors = patchFiles.flatMap(verifyPatch)

  if (errors.length > 0) {
    for (const error of errors) {
      console.error(`${RED}✗ ${error}${RESET}`)
    }
    process.exit(1)
  }

  console.log(`${GREEN}✓ patches OK (${patchFiles.length} patch(es) verified)${RESET}`)
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url

if (isMain) {
  main()
}
