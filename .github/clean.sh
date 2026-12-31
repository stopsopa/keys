
#
# Removes from the checkout everything which must not be published to GitHub Pages or only adds weight.
#
# Purpose:
#   The site published to GitHub Pages is the repository itself after the build (PLAN.md section 8):
#   pages.yml builds, copies dist/ over the root, runs this script and uploads the whole directory.
#   What is left after this script is what gets public.
#   .git and other dot files are not removed here: the upload of the artifact skips them by itself.
#
#   Destructive (node_modules gone, dist gone), so it refuses to run outside of CI unless forced.
#
# Usage (from any directory):
#
#   /bin/bash .github/clean.sh
#     in GitHub Actions (CI=true): removes the directories listed below
#     locally: prints an error and exits with 1, nothing removed
#
#   /bin/bash .github/clean.sh --force
#     removes also locally. After it: pnpm install && xx build
#

_SHELL="$(ps -p $$ -o comm=)"; # bash || sh || zsh
_SHELL="$(basename ${_SHELL//-/})"
case ${_SHELL} in
  zsh)
    _DIR="$( cd "$( dirname "${(%):-%x}" )" && pwd -P )"
    _0="$( basename "${(%):-%N}" )"
    _SCRIPT="${(%):-%N}"
    _BINARY="/bin/zsh"
    ;;
  sh)
    # be carefull this will not work when sourcing this file in sh shell
    # will though work when called /bin/sh my_script.sh from any shell
    _DIR="$( cd "$( dirname "${0}" )" && pwd -P )"
    _0="$( basename "${0}" )"
    _SCRIPT="${0}"
    _BINARY="/bin/sh"
    ;;
  *)
    _DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd -P )"
    _0="$( basename "${BASH_SOURCE[0]}" )"
    _SCRIPT="${BASH_SOURCE[0]}"
    _BINARY="/bin/bash"
    ;;
esac
_PWD="$(pwd)"

_ROOT="$(cd "${_DIR}/.." && pwd)"

if [[ "${CI}" != "true" && "${1}" != "--force" ]]; then

  echo "${0} error: not in CI (CI=>${CI}<), refusing to remove node_modules and dist from _ROOT=>${_ROOT}<. Use --force if you mean it"

  exit 1
fi

cd "${_ROOT}"

for TARGET in node_modules dist __linked var playwright-report test-results; do

  if [[ -e "${TARGET}" || -L "${TARGET}" ]]; then

    rm -rf "${TARGET}"

    echo "${_0}: removed ${TARGET}"
  else

    echo "${_0}: not present ${TARGET}"
  fi
done
