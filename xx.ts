// github edit  : https://github.com/stopsopa/xx/edit/main/templates/xx.ts

// in order to run any xx command with custom export env var:
// (shopt -s expand_aliases; export ENVFILE=.env.ci; xx "docker up")

// 🚀 -
// ✅ -
// ⚙️  -
// 🗑️  -
// 🛑 -
// to call other xx commands from inside any xx command use:
//    shopt -s expand_aliases && source ~/.bashrc
// after that just do:
//   xx <command_name>
const S = "\\";
const GRAY = "\x1b[38;5;244m",
  BLACK = "\x1b[30m",
  RED = "\x1b[31m",
  GREEN = "\x1b[32m",
  YELLOW = "\x1b[33m",
  BLUE = "\x1b[34m",
  MAGENTA = "\x1b[35m",
  CYAN = "\x1b[36m",
  WHITE = "\x1b[37m",
  BOLD = "\x1b[1m",
  REVERSE = "\x1b[7m",
  RESET = "\x1b[0m";

const enter = `printf '\n${GREEN}Press Enter to continue (any other key exits)...${RESET}\n';old=$(stty -g);stty -icanon -echo
IFS= read -r -n1 k 2>/dev/null||IFS= read -r k;stty "$old"
[ -n "$k" ]&&exit 0;`;

const esc = `printf '\n${GREEN}Press any key to continue (Esc to exit)...${RESET}\n';old=$(stty -g);stty -icanon -echo
IFS= read -r -n1 k 2>/dev/null||IFS= read -r k;stty "$old"
[ "$k" = "$(printf '\\033')" ]&&exit 0;`;

type Command = {
  // required. Shell script, written to xx_generated.sh and executed with /bin/bash
  command: string;
  // default: name of the command. Shown under the menu for the selected row
  description?: string;
  // default: false = run straight away
  // true = ask "Run command?" first (XX_CONFIRM=false skips the question)
  confirm?: boolean;
  // default: false = executed with /bin/bash as a separate process
  // true = sourced in the current shell (cd, export, source venv/bin/activate stay after it ends)
  source?: boolean;
  // default: 0. Lower goes first: negative = top, positive = bottom
  // commands with the same order stay in the order of this file
  order?: number;
};

type Commands = Record<string, Command>;

type Ctx = {
  // arguments given after the name of the command: xx <name> [args]
  args: string[];
  // directory xx was called in. The script of the command is executed there,
  // also when this file lives somewhere else (xx --config <path>, XX_CONFIG)
  cwd: string;
  // absolute path of this file
  configPath: string;
  // absolute path of the directory of this file, to reach files living next to it:
  //   command: `/bin/bash "${ctx.configDir}/xx/tool.sh" "\${@}"`
  configDir: string;
};

// Loads .env (ports of this clone, committed, no secrets) to the script of a command, every variable exported.
// First lines of every command which needs a port. Node scripts get the same file through: node --env-file=.env
const env = `if [ ! -f .env ]; then
  printf '\n${RED}file .env does not exist${RESET} (it is committed to the repository: git checkout .env)\n\n'
  exit 1
fi
set -a
source .env
set +a
export NODE_OPTIONS=""`;

export default (setup: Commands, ctx: Ctx): Commands => {
  return {
    help: {
      command: `
set -e
${env}

cat <<EEE

  🐙 GitHub: $(git ls-remote --get-url origin | awk '{\$1=\$1};1' | tr -d '\\n' | sed -E 's/git@github\\.com:([^/]+)\\/(.+)\\.git/https:\\/\\/github.com\\/\\1\\/\\2/g')

  published demos (GitHub Pages):
    https://stopsopa.github.io/keys/

  while working keep these running (restarted when they die, output also in var/log/*.log):
    xx all            all three below in one terminal
    xx dev            vite dev server      http://localhost:\${DEV_PORT}/     var/log/dev.log
    xx transpile      *.ts -> *.js watch                                 var/log/transpile.log
    xx "type watch"   typecheck watch                                    var/log/type.log

  one shot:
    xx build          transpile + typecheck + vite build to dist/
    xx type           typecheck of the whole project
    xx unit           unit tests (node)
    xx e2e            Playwright, headed (build first). Headless: pnpm e2e
    xx test           everything CI runs: build, unit, e2e headless

  ports: .env   (DEV_PORT=\${DEV_PORT}, E2E_PORT=\${E2E_PORT})

  design of the project: PLAN.md, decisions: DECIDED.md

EEE
`,
      description: `links and notes about this project`,
    },
    [`all`]: {
      command: `
${env}

# three supervised processes in one terminal, each with its own log in var/log/
KEEP_PORT="\${DEV_PORT}" /bin/bash bash/keep.sh dev node --env-file=.env node_modules/vite/bin/vite.js &
PID_DEV="\${!}"

/bin/bash bash/keep.sh transpile node node_modules/typescript/bin/tsc -p tsconfig.build.json --watch --preserveWatchOutput &
PID_TRANSPILE="\${!}"

/bin/bash bash/keep.sh type node node_modules/typescript/bin/tsc -b --watch --preserveWatchOutput &
PID_TYPE="\${!}"

# background processes of a script don't get ctrl+c from the terminal: pass it on as TERM
function stop {
  trap - INT TERM HUP
  kill -TERM "\${PID_DEV}" "\${PID_TRANSPILE}" "\${PID_TYPE}" 2> /dev/null
  wait
  exit 0
}

trap stop INT TERM HUP

wait
`,
      description: `vite dev server + transpile watch + typecheck watch in one terminal, each restarted when it dies, logs in var/log/  [bash/keep.sh]`,
    },
    [`dev`]: {
      command: `
${env}

KEEP_PORT="\${DEV_PORT}" /bin/bash bash/keep.sh dev node --env-file=.env node_modules/vite/bin/vite.js "\${@}"
`,
      description: `vite dev server on DEV_PORT serving the root of the project, restarted when it dies, output also in var/log/dev.log  [bash/keep.sh]`,
    },
    [`transpile`]: {
      command: `
${env}

/bin/bash bash/keep.sh transpile node node_modules/typescript/bin/tsc -p tsconfig.build.json --watch --preserveWatchOutput
`,
      description: `watch: keys/*.ts, demo/vanilla/**/*.ts and demo/shared/**/*.ts -> *.js next to them, restarted when it dies, output also in var/log/transpile.log  [bash/keep.sh]`,
    },
    [`type watch`]: {
      command: `
${env}

/bin/bash bash/keep.sh type node node_modules/typescript/bin/tsc -b --watch --preserveWatchOutput
`,
      description: `watch: typecheck of the whole project, restarted when it dies, output also in var/log/type.log  [bash/keep.sh]`,
    },
    [`build`]: {
      command: `
set -e
${env}

# transpile (keys/keys.ts -> keys.js + keys.d.ts, demo/vanilla) + typecheck + vite build (homepage, React demos) to dist/
pnpm run build

cat <<EEE

  ${GREEN}build: done${RESET} - dist/ and transpiled *.js are ready

EEE
`,
      description: `transpile all ts to js (keys/keys.ts -> keys/keys.js) + typecheck + vite build of the site to dist/`,
    },
    [`type`]: {
      command: `
set -e
export NODE_OPTIONS=""

# tsconfig.json -> tsconfig.app.json  (browser code: keys/, demo/)
#               -> tsconfig.node.json (node code: scripts/, tests/, e2e/, configs)
node node_modules/typescript/bin/tsc -b "\${@}"

cat <<EEE

  ${GREEN}type: ok${RESET}

EEE
`,
      description: `typecheck of the whole project: library, demos (vanilla + React), scripts, tests, e2e, configs  (extra arguments go to tsc -b)`,
    },
    [`unit`]: {
      command: `
set -e
export NODE_OPTIONS=""

pnpm run unit
`,
      description: `all unit tests: node --test tests/*.test.ts`,
    },
    [`e2e`]: {
      command: `
set -e
${env}

# tests run against the built site: xx build first
pnpm run e2e --headed "\${@}"
`,
      description: `all Playwright tests, headed (run xx build first). Arguments go to playwright: xx e2e smoke.e2e.ts -g "react". Headless: pnpm e2e`,
    },
    [`test`]: {
      command: `
set -e
${env}

# the same steps as .github/workflows/tests.yml: build, unit, e2e headless
pnpm run ci

cat <<EEE

  ${GREEN}🎉 All tests passed${RESET}

EEE
`,
      description: `everything CI runs, in the same order: build (transpile, typecheck, vite), unit tests, Playwright headless`,
    },
    [`style:check`]: {
      command: `
set -e
./node_modules/.bin/prettier --config prettier.config.ts --check .
      `,
      description: `prettier: check formatting of all files, change nothing`,
    },
    [`style:fix`]: {
      command: `
set -e

cat <<EEE

./node_modules/.bin/prettier --config prettier.config.ts --write .

EEE
./node_modules/.bin/prettier --config prettier.config.ts --write .
`,
      description: `prettier: format all files in place`,
    },
    [`style:list`]: {
      command: `
set -e
./node_modules/.bin/prettier --config prettier.config.ts --list-different .
`,
      description: `prettier: list files which are not formatted`,
    },
    ...setup,
  };
};
