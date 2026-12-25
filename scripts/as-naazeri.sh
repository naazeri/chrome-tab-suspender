#!/bin/bash
# Runs one command with gh (and git over https) logged in as naazeri,
# then switches back to the account that was active before.
#   scripts/as-naazeri.sh git push
set -euo pipefail

ACCOUNT=naazeri
[[ $# -gt 0 ]] || { echo "Usage: $0 <command> [args...]" >&2; exit 2; }

previous=$(gh auth status --hostname github.com --active --json hosts --jq '.hosts["github.com"][0].login')
[[ -n $previous ]] || { echo "Could not read the active gh account." >&2; exit 1; }

if [[ $previous != "$ACCOUNT" ]]; then
  trap 'gh auth switch --hostname github.com --user "$previous"' EXIT
  trap 'exit 130' INT TERM HUP
  gh auth switch --hostname github.com --user "$ACCOUNT"
fi

"$@"
