#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CORE_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
CODEX_ROOT="${CORE_ROOT}/codex/vibooks"
CLAUDE_ROOT="${CORE_ROOT}/claude/vibooks"

# Both wrappers carry real copies: Codex installs only the plugin source path, and
# the Claude plugin directory rejects symlinks and files outside the plugin folder.
for target_root in "${CODEX_ROOT}" "${CLAUDE_ROOT}"; do
  for dir in assets docs runtime skills; do
    source_dir="${CORE_ROOT}/${dir}"
    target_dir="${target_root}/${dir}"
    if [[ ! -d "${source_dir}" ]]; then
      echo "Missing portable plugin core directory: ${source_dir}" >&2
      exit 1
    fi
    rm -rf "${target_dir}"
    mkdir -p "$(dirname "${target_dir}")"
    cp -R "${source_dir}" "${target_dir}"
  done
done

for target_root in "${CODEX_ROOT}" "${CLAUDE_ROOT}"; do
  cp "${CORE_ROOT}/LICENSE" "${target_root}/LICENSE"
done

# The Claude plugin directory reads the listing icon from .claude-plugin/icon.png.
cp "${CORE_ROOT}/assets/logo.png" "${CLAUDE_ROOT}/.claude-plugin/icon.png"

echo "Synced platform wrapper copies from the portable Vibooks plugin core."
