import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, test } from '@jest/globals'

const SCRIPT_PATH = join(__dirname, 'detect-native-changes.sh')
const GIT_ENV = {
  ...process.env,
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_AUTHOR_NAME: 'test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'test',
}
// eslint-disable-next-line quotes -- the literal itself contains single quotes
const RUNTIME_CONFIG = `const RUNTIME_VERSION = '1.0.0'\n`
const JS_PATCH = `diff --git a/node_modules/react-native/Libraries/Components/Touchable/TouchableOpacity.js b/node_modules/react-native/Libraries/Components/Touchable/TouchableOpacity.js
--- a/node_modules/react-native/Libraries/Components/Touchable/TouchableOpacity.js
+++ b/node_modules/react-native/Libraries/Components/Touchable/TouchableOpacity.js
@@ -1 +1 @@
-old
+new
`
const NATIVE_PATCH_SECTION = `diff --git a/node_modules/expo-audio/android/src/main/java/expo/modules/audio/AudioModule.kt b/node_modules/expo-audio/android/src/main/java/expo/modules/audio/AudioModule.kt
--- a/node_modules/expo-audio/android/src/main/java/expo/modules/audio/AudioModule.kt
+++ b/node_modules/expo-audio/android/src/main/java/expo/modules/audio/AudioModule.kt
@@ -1 +1 @@
-old
+new
`
const PATCH_PATH = 'patches/react-native+0.88.2-0.patch'

const git = (dir, ...args) =>
  execFileSync('git', args, { cwd: dir, encoding: 'utf8', env: GIT_ENV })

const writeRepoFile = (dir, path, content) => {
  const fullPath = join(dir, path)
  mkdirSync(dirname(fullPath), { recursive: true })
  writeFileSync(fullPath, content)
}

const commit = (dir, message) => {
  git(dir, 'add', '-A')
  git(dir, 'commit', '-m', message)
  return git(dir, 'rev-parse', 'HEAD').trim()
}

const detect = (dir, prev, cur) => {
  const stdout = execFileSync('bash', [SCRIPT_PATH, prev, cur], {
    cwd: dir,
    encoding: 'utf8',
    env: GIT_ENV,
    stdio: 'pipe',
  })
  return Object.fromEntries(
    stdout
      .trim()
      .split('\n')
      .map(line => line.split('=')),
  )
}

const setupRepo = patch => {
  const dir = mkdtempSync(join(tmpdir(), 'detect-native-changes-'))
  git(dir, 'init', '-q')
  writeRepoFile(dir, 'ota.config.ts', RUNTIME_CONFIG)
  writeRepoFile(dir, 'src/app.ts', 'export const a = 1\n')
  writeRepoFile(dir, PATCH_PATH, patch)
  return { dir, prev: commit(dir, 'base') }
}

const withRepo = (patch, body) => {
  const { dir, prev } = setupRepo(patch)
  try {
    return body(dir, prev)
  } finally {
    rmSync(dir, { force: true, recursive: true })
  }
}

describe('detect-native-changes.sh patch classification', () => {
  test('classifies a patch whose hunks all touch JS/TS files as JS-only', () => {
    withRepo(JS_PATCH, (dir, prev) => {
      writeRepoFile(dir, PATCH_PATH, `${JS_PATCH}// tweak\n`)
      const cur = commit(dir, 'update js patch')

      expect(detect(dir, prev, cur).native).toBe('false')
    })
  })

  test('classifies a patch touching a Kotlin/Java file as native', () => {
    withRepo(JS_PATCH, (dir, prev) => {
      writeRepoFile(dir, PATCH_PATH, `${JS_PATCH}${NATIVE_PATCH_SECTION}`)
      const cur = commit(dir, 'add native hunk')

      expect(detect(dir, prev, cur).native).toBe('true')
    })
  })
})
