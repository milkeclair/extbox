#!/bin/bash
set -euo pipefail

source "$(dirname "$0")/files.sh"
release_files "$1"
sha256sum "${packages[@]}" "${uploads[@]}" > SHA256SUMS
