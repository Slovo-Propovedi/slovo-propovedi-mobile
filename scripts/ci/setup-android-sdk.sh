#!/usr/bin/env bash
# Install the Android SDK command-line tools and the packages CI needs.
#
# Extracted from the "Setup Android SDK" step of .forgejo/workflows/ci.yml so the
# same logic is shared by the Forgejo workflow and the GitHub-hosted composite
# actions. Idempotent: a cache-restored SDK skips the download/install.
#
# Required env:
#   ANDROID_SDK_ROOT      target SDK directory (e.g. /opt/android-sdk)
#   ANDROID_SDK_PACKAGES  space-separated sdkmanager package list, e.g.
#                         "platform-tools build-tools;36.0.0 platforms;android-37.0"
#
# Supports one extra behavior over the inline workflow step: when the SDK
# parent directory is not writable (GitHub-hosted runners create /opt as root),
# it escalates to `sudo install -d` + `sudo chown` instead of failing.
# Also self-heals a flaked setup-java env propagation: if JAVA_HOME/java are
# missing, the JDK that setup-java installed into the runner tool cache is
# located and re-exported (persisted via GITHUB_ENV/GITHUB_PATH for later
# steps, e.g. apksigner).

set -euo pipefail

: "${ANDROID_SDK_ROOT:?ANDROID_SDK_ROOT is required}"
: "${ANDROID_SDK_PACKAGES:?ANDROID_SDK_PACKAGES is required}"

# setup-java installs the JDK into the runner tool cache and exports
# JAVA_HOME/PATH via GITHUB_ENV/GITHUB_PATH — but the Forgejo runner has been
# observed to flake that propagation from composite-action steps (live run:
# "Installed distributions" printed, the next step still had no java). The
# JDK FILES are on disk regardless, so re-locate and re-export here; fail
# loud if nothing is found, before sdkmanager prints its cryptic
# "JAVA_HOME is not set".
ensure_java() {
  # java on PATH but JAVA_HOME empty: derive it and persist for later steps.
  if [ -z "${JAVA_HOME:-}" ] && command -v java >/dev/null 2>&1; then
    JAVA_HOME="$(dirname "$(dirname "$(command -v java)")")"
    export JAVA_HOME
    [ -n "${GITHUB_ENV:-}" ] && echo "JAVA_HOME=$JAVA_HOME" >> "$GITHUB_ENV"
  fi

  [ -n "${JAVA_HOME:-}" ] && return 0

  local tool_cache="${RUNNER_TOOL_CACHE:-/opt/hostedtoolcache}"
  local jdk_bin
  jdk_bin=$(find "$tool_cache" -maxdepth 6 -type f -path '*/bin/java' 2>/dev/null | sort -V | tail -1 || true)
  if [ -z "$jdk_bin" ]; then
    echo "::error::No JDK found although setup-java reported success (neither JAVA_HOME exported nor a JDK under $tool_cache) — the runner dropped the env propagation; re-run the job, and if it repeats, replace setup-java with a direct JDK download" >&2
    exit 1
  fi

  JAVA_HOME="$(dirname "$(dirname "$jdk_bin")")"
  export JAVA_HOME
  export PATH="$JAVA_HOME/bin:$PATH"
  [ -n "${GITHUB_ENV:-}" ] && echo "JAVA_HOME=$JAVA_HOME" >> "$GITHUB_ENV"
  [ -n "${GITHUB_PATH:-}" ] && echo "$JAVA_HOME/bin" >> "$GITHUB_PATH"
  echo "note: JAVA_HOME was empty after setup-java — self-healed from the runner tool cache: $JAVA_HOME" >&2
}

ensure_java

ensure_sdk_root() {
  if mkdir -p "$ANDROID_SDK_ROOT" 2>/dev/null && [ -w "$ANDROID_SDK_ROOT" ]; then
    return 0
  fi

  # Parent not writable or an existing directory owned by another user: use
  # passwordless sudo (GitHub-hosted runners) and hand the directory back to
  # the current user. The Forgejo runner can already write /opt, so this branch
  # never runs there.
  if command -v sudo >/dev/null 2>&1 && sudo -n true 2>/dev/null; then
    echo "Creating $ANDROID_SDK_ROOT with sudo (not writable by $(id -u))" >&2
    sudo install -d "$ANDROID_SDK_ROOT"
    sudo chown "$(id -u):$(id -g)" "$ANDROID_SDK_ROOT"
    return 0
  fi

  echo "::error::$ANDROID_SDK_ROOT is not writable and passwordless sudo is unavailable" >&2
  exit 1
}

ensure_sdk_root

mkdir -p "$ANDROID_SDK_ROOT/cmdline-tools"
# Skip download/unzip/mv when the SDK was restored from cache; `mv` would
# otherwise fail because cmdline-tools/latest already exists.
[ -d "$ANDROID_SDK_ROOT/cmdline-tools/latest" ] || (
  curl -q -sSL --retry 3 --retry-delay 5 -o cmdline-tools.zip https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip
  unzip -q cmdline-tools.zip -d "$ANDROID_SDK_ROOT/cmdline-tools"
  mv "$ANDROID_SDK_ROOT/cmdline-tools/cmdline-tools" "$ANDROID_SDK_ROOT/cmdline-tools/latest"
  rm cmdline-tools.zip
)

echo "$ANDROID_SDK_ROOT/cmdline-tools/latest/bin" >> "$GITHUB_PATH"
echo "$ANDROID_SDK_ROOT/platform-tools" >> "$GITHUB_PATH"
echo "ANDROID_SDK_ROOT=$ANDROID_SDK_ROOT" >> "$GITHUB_ENV"
echo "ANDROID_HOME=$ANDROID_SDK_ROOT" >> "$GITHUB_ENV"

# `yes` never exits on its own — it gets SIGPIPE once sdkmanager stops reading,
# and CI steps run with `bash -o pipefail`, so that expected SIGPIPE (141)
# would otherwise fail this script even though sdkmanager itself succeeds.
yes | "$ANDROID_SDK_ROOT/cmdline-tools/latest/bin/sdkmanager" --licenses > /dev/null || true
# shellcheck disable=SC2086 # word splitting of the package list is intended
# Output kept (no-op when restored) so a slow cold download is visible.
"$ANDROID_SDK_ROOT/cmdline-tools/latest/bin/sdkmanager" $ANDROID_SDK_PACKAGES
