// Verbatim Gradle snippets injected by withMavenCentralMirror. Kept in their own
// module because gradleSnippets.ts already sits at the 130-line ESLint ceiling.

// Maven Central is throttled from Russia: the CI runner timed out downloading the
// react-android AAR. Aliyun mirrors both google() and Maven Central and is fast
// from RU, so these repositories are injected ahead of google() — unless the env
// var MAVEN_ALIYUN_MIRROR=false disables the mirror (GitHub-hosted runners, where
// Aliyun 502s from US IPs).
export const MAVEN_MIRROR_MARKER = 'withMavenCentralMirror'

export const MAVEN_MIRROR_BLOCK = `    // withMavenCentralMirror: Aliyun proxies google()/mavenCentral(), fast from RU.
    // MAVEN_ALIYUN_MIRROR=false disables it (GitHub-hosted runners: Aliyun 502s
    // from US IPs; google()/mavenCentral() serve everything directly).
    // io.github.react-native-tvos is excluded: Aliyun's lazy sync misses huge
    // -debug.aar artifacts on first fetch (2026-12-25 incident), Gradle pins
    // modules to the first repo that serves metadata and never falls through.
    if (System.getenv('MAVEN_ALIYUN_MIRROR') != 'false') {
      maven {
        url 'https://maven.aliyun.com/repository/google'
        content {
          excludeGroup 'io.github.react-native-tvos'
        }
      }
      maven {
        url 'https://maven.aliyun.com/repository/central'
        content {
          excludeGroup 'io.github.react-native-tvos'
        }
      }
      // Huawei relay for the RN tvos group only: it serves Central-identical
      // artifacts and covers networks where mavenCentral() is unreachable (self-hosted
      // NAS runner). includeGroup keeps it out of resolution for everything else; if
      // Huawei lacks a version's metadata, Gradle falls through to mavenCentral()
      // (pinning happens only once metadata is found). Disabled together with the
      // Aliyun mirrors on GitHub-hosted runners (MAVEN_ALIYUN_MIRROR=false): from
      // US IPs Huawei's WAF is flaky and Central is directly reachable.
      // mirrors.huaweicloud.com is used; repo.huaweicloud.com throttles (WAF).
      maven {
        url 'https://mirrors.huaweicloud.com/repository/maven/'
        content {
          includeGroup 'io.github.react-native-tvos'
        }
      }
    }
`

// Anchors end right after the opening `repositories {` line, so the mirror block
// lands immediately before the first `google()` in each of the two blocks.
export const MAVEN_BUILDSCRIPT_REPOSITORIES = `buildscript {
  repositories {
`

export const MAVEN_ALLPROJECTS_REPOSITORIES = `allprojects {
  repositories {
`
