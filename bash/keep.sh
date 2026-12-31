
#
# Keeps one long running command of the dev environment alive, forever, with its output also in a log file.
#
# Purpose:
#   While working on this project three processes run all the time: vite dev server, typescript -> javascript
#   transpilation in watch mode and typecheck in watch mode (see xx.ts: dev, transpile, type watch, all).
#   Each of them can die (crash on broken code, killed by accident) and nothing would start it again.
#   This script supervises one of them: the moment the command dies it is started again.
#   Everything the command prints goes to the terminal AND to var/log/<name>.log (tee), so an AI agent
#   working on the project can read the live output from the file while the human keeps the terminal open.
#   The log is emptied on every start of this script (not on restarts of the command).
#
#   The command runs in its own process group (set -m), so stopping it means killing the whole group:
#   node and everything it spawned. PID of the group + its command line are kept in var/run/<name>.pid,
#   by which a process left by a previous run of this script (killed with -9, closed terminal) is found
#   and killed before each start.
#
# Steps:
#   1. check node version against .nvmrc
#   2. empty var/log/<name>.log, from now all output goes there too
#   3. kill the command left from previous runs
#   4. if KEEP_PORT is given: check if the port is free (somebody else's process there is an error, not something to kill)
#   5. start the command in background and wait for it
#   6. when it exits: report, wait a second, go to 3
#   7. on ctrl+c / TERM / closing terminal: kill the command and exit
#
# Usage (from any directory, normally through xx):
#
#   /bin/bash bash/keep.sh transpile node node_modules/typescript/bin/tsc -p tsconfig.build.json --watch
#     runs the command in the root of the project, restarts it when it dies, output in var/log/transpile.log
#
#   KEEP_PORT=4480 /bin/bash bash/keep.sh dev node --env-file=.env node_modules/vite/bin/vite.js
#     the same, but before each start makes sure nobody else listens on port 4480
#
#   ctrl+c
#     stops the command and the script
#
#   tail -f var/log/dev.log
#     live output from another terminal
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

NAME="${1}"

if [[ "${NAME}" == "" || "${#}" -lt 2 ]]; then

  echo "${0} error: usage: /bin/bash ${_0} <name> <command> [arguments...], given NAME=>${NAME}< and number of arguments >${#}<"

  exit 1
fi

shift

cd "${_ROOT}"

LOG="${_ROOT}/var/log/${NAME}.log"

PIDFILE="${_ROOT}/var/run/${NAME}.pid"

RESTART_DELAY="1"

NODE_EXPECTED="$(cat "${_ROOT}/.nvmrc")"

NODE_CURRENT="$(node --version)"

if [[ "${NODE_CURRENT}" != "${NODE_EXPECTED}" ]]; then

  echo "${0} error: wrong node version NODE_CURRENT=>${NODE_CURRENT}<, .nvmrc expects NODE_EXPECTED=>${NODE_EXPECTED}<"

  exit 1
fi

mkdir -p "${_ROOT}/var/log" "${_ROOT}/var/run"

: > "${LOG}"

# -i: tee ignores ctrl+c, so the last messages of this script still reach the terminal and the file
exec > >(tee -i -a "${LOG}") 2>&1

# job control: the command started with & gets its own process group, PGID = its PID
set -m

export NODE_OPTIONS=""

function cleanup {

  if [[ -f "${PIDFILE}" ]]; then

    OLD_PID="$(sed -n '1p' "${PIDFILE}")"

    OLD_COMMAND="$(sed -n '2p' "${PIDFILE}")"

    # PID might have been given to another process since: kill only if it is still our command.
    # Compared without the first word: "node" is a shim (asdf), ps shows the full path of the real binary
    if [[ "${OLD_PID}" =~ ^[0-9]+$ && "$(ps -p "${OLD_PID}" -o command= 2> /dev/null)" == *" ${OLD_COMMAND#* }" ]]; then

      kill -TERM -- "-${OLD_PID}" 1> /dev/null 2> /dev/null
    fi

    rm -f "${PIDFILE}"
  fi
}

function stop {
  trap - EXIT

  cleanup

  cat <<EEE

${_0} [${NAME}]: stopped

EEE

  exit 0
}

trap cleanup EXIT

trap stop INT TERM HUP

while true; do

  cleanup

  # give killed command a moment to release the port
  sleep 0.3

  if [[ "${KEEP_PORT}" != "" ]]; then

    PORT_OWNER="$(lsof -nP -iTCP:"${KEEP_PORT}" -sTCP:LISTEN 2> /dev/null)"

    if [[ "${PORT_OWNER}" != "" ]]; then

      cat <<EEE

${0} error: port KEEP_PORT=>${KEEP_PORT}< is already used by another process:

${PORT_OWNER}

stop that process or change the port in .env

EEE

      exit 1
    fi
  fi

  cat <<EEE

${_0} [${NAME}] $(date '+%Y-%m-%d %H:%M:%S'): starting
  ${*}
  log: ${LOG}

EEE

  # stdin from /dev/null: a background process group reading the terminal would be stopped by the system
  "${@}" < /dev/null &

  PID="${!}"

  printf '%s\n%s\n' "${PID}" "${*}" > "${PIDFILE}"

  wait "${PID}"

  CODE="${?}"

  cat <<EEE

${_0} [${NAME}] $(date '+%Y-%m-%d %H:%M:%S'): command PID=>${PID}< ended with exit code CODE=>${CODE}<
restarting in ${RESTART_DELAY}s (ctrl+c to stop)

EEE

  sleep "${RESTART_DELAY}"
done
