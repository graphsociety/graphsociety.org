#!/usr/bin/env bash
set -Eeuo pipefail

BUILD_ONLY=0
case ${1:-} in
    '') ;;
    --build-only) BUILD_ONLY=1; shift ;;
    --help|-h) printf 'Usage: %s [--build-only]\n' "$0"; exit 0 ;;
    *) printf 'Usage: %s [--build-only]\n' "$0" >&2; exit 2 ;;
esac
if (($#)); then printf 'Usage: %s [--build-only]\n' "$0" >&2; exit 2; fi
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"

START=$SECONDS
STAGE=0
HASH='—'
BRANCH='—'
DOMAIN=${DOMAIN:-graphsociety.org}
LOG_DIR=$(mktemp -d /tmp/graphsociety-deploy.XXXXXXXX)
TTY=0 COLOR=0 ALT=0 CHILD='' ERROR='' SOCKET=''
[[ -t 1 && -t 0 && ${TERM:-dumb} != dumb ]] && TTY=1
[[ $TTY == 1 && ! -v NO_COLOR ]] && COLOR=1
# Job control gives each asynchronous task its own process group.
set -m
rgb() { if (( COLOR )); then printf '\033[38;2;%d;%d;%dm' "$@"; fi; }
ORANGE=$(rgb 255 136 0); AMBER=$(rgb 255 206 145)
RUST=$(rgb 166 75 16); MUTED=$(rgb 120 139 151)
GREEN=$(rgb 80 217 160); RED=$(rgb 255 90 100)
YELLOW=$(rgb 250 200 70); CYAN=$(rgb 56 189 248)
RESET=''; BOLD=''
if (( COLOR )); then RESET=$'\e[0m'; BOLD=$'\e[1m'; fi
NAMES=(PREFLIGHT REPOSITORY BUILD DEPLOYMENT COMPLETE)
LINES=(); COLORS=()
ROWS=24 COLS=80
size() { local s; s=$(stty size 2>/dev/null) || s='24 80'; read -r ROWS COLS <<< "$s"; }
restore() { if (( ALT )); then printf '\e[0m\e[?7h\e[?25h\e[?1049l'; ALT=0; fi; }
cleanup() {
    local rc=$?
    trap - EXIT
    if [[ -n $CHILD ]]; then
        kill -TERM -- "-$CHILD" 2>/dev/null || kill -TERM "$CHILD" 2>/dev/null || :
        kill -KILL -- "-$CHILD" 2>/dev/null || :
        wait "$CHILD" 2>/dev/null || :
    fi
    restore
    if [[ -n $SOCKET && -S $SOCKET ]]; then
        ssh -S "$SOCKET" -O exit "$GARDEN_USER@$GARDEN_HOST" >/dev/null 2>&1 || :
    fi
    if (( rc == 0 )); then
        if ((BUILD_ONLY)); then
            printf '%s✓ Built public-deploy/ locally (%ss)%s\n' "$GREEN" "$((SECONDS-START))" "$RESET"
        else
            printf '%s✓ Deployed %s → https://%s (%ss)%s\n' "$GREEN" "$HASH" "$DOMAIN" "$((SECONDS-START))" "$RESET"
        fi
        rm -rf -- "$LOG_DIR"
    else
        printf '%sDeployment failed (exit %d)%s\n' "$RED" "$rc" "$RESET" >&2
        [[ -z $ERROR ]] || printf '%s\n' "$ERROR" >&2
        printf 'Logs: %s\n' "$LOG_DIR" >&2
    fi
    exit "$rc"
}
trap cleanup EXIT
trap 'ERROR="Interrupted"; exit 130' INT
trap 'ERROR="Terminated"; exit 143' TERM
trap '[[ -n $ERROR ]] || ERROR="Unexpected failure at line $LINENO"' ERR


banner() {
    printf '\n%s%s%s' "$(rgb 166  75  16)" \
    '—————————————————————————————————————————————————————————————'
    printf '\n%s%s%s\n' "$(rgb 255 206 145)" \
        '    __   __    .    __        __   __   __  ,  ___ ___' "$RESET"
    printf '%s%s%s\n' "$(rgb 255 121   0)" \
        '   / _` |__)  / \  |__) |__| /__` /  \ /  ` | |__   |  \ /' "$RESET"
    printf '%s%s%s\n' "$(rgb 166  75  16)" \
        '   \__> |  \ /¯¯¯\ |    |  | .__/ \__/ \__, | |___  |   |' "$RESET"
    printf '—————————————————————————————————————————————————————————————\n'
    printf '           %sD E P L O Y M E N T   P I P E L I N E%s\n\n' \
        "$MUTED" "$RESET"
}

# All screen text is clipped before applying color. External log text is sanitized.
line() { local c=$1 t=$2; printf '%s%.*s%s\e[K\n' "$c" "$((COLS-1))" "$t" "$RESET"; }
render() {
    (( TTY )) || return 0
    size
    printf '\e[H'
    if (( ROWS < 12 || COLS < 30 )); then
        line "$ORANGE" "GRAPHSOCIETY / ${NAMES[STAGE-1]}"
        line "$MUTED" "Elapsed: $((SECONDS-START))s"
        printf '\e[J'; return 0
    fi
    banner
    printf '\e[K\n'
    local i c mark nav=''
    for ((i=1;i<=5;i++)); do
        c=$MUTED; mark="$i"
        if ((i<STAGE)); then c=$GREEN; mark='✓'; elif ((i==STAGE)); then c=$ORANGE; fi
        if ((COLS>=68)); then printf '%s[%s %s]%s ' "$c" "$mark" "${NAMES[i-1]}" "$RESET"; else printf '%s[%s]%s ' "$c" "$mark" "$RESET"; fi
    done
    printf '\e[K\n\e[K\n'
    line "$ORANGE$BOLD" "  0$STAGE / ${NAMES[STAGE-1]}"
    line "$MUTED" '  ────────────────────────────────────────'
    local header=8
    (( COLS >= 58 )) || header=6
    local max=$((ROWS-header-3)) first=0
    (( max > 0 )) || max=1
    if ((${#LINES[@]}>max)); then first=$((${#LINES[@]}-max)); fi
    for ((i=first;i<${#LINES[@]};i++)); do line "${COLORS[i]}" "  ${LINES[i]}"; done
    printf '\e[J\e[%d;1H' "$ROWS"
    printf '%s%.*s%s\e[K' "$MUTED" "$((COLS-1))" " $DOMAIN / $BRANCH / $HASH / $((SECONDS-START))s / Ctrl+C abort" "$RESET"
}
add() {
    local c=$1; shift
    LINES+=("$*"); COLORS+=("$c")
    if (( TTY )); then render; else printf '%s\n' "$*"; fi
}
ok() { add "$GREEN" "✓ OK    $*"; }
info() { add "$CYAN" "◆ INFO  $*"; }
warn() { add "$YELLOW" "! WARN  $*"; }
field() { local s; printf -v s '%-12s %s' "$1" "$2"; add "$MUTED" "$s"; }
fail() { ERROR="$*"; add "$RED" "× ERROR $*"; if ((TTY)); then printf '\e[%d;1H%sPress Enter to exit%s\e[K' "$ROWS" "$RED" "$RESET"; read -r _ || :; fi; exit 1; }
stage() { STAGE=$1; LINES=(); COLORS=(); if ((TTY)); then printf '\e[2J\e[H'; render; else printf '\n%02d / %s\n' "$STAGE" "${NAMES[STAGE-1]}"; fi; }
# Show bounded, sanitized log tail. CR progress updates become individual lines.
viewport() {
    local file=$1 label=$2 started=$3 frame=$4
    local -a spin=(⠋ ⠙ ⠹ ⠸ ⠼ ⠴ ⠦ ⠧ ⠇ ⠏) saved=("${LINES[@]}") saved_colors=("${COLORS[@]}")
    LINES+=("${spin[frame%10]} $label [$((SECONDS-started))s]" '── LIVE OUTPUT ──'); COLORS+=("$ORANGE" "$MUTED")
    local n=$((ROWS/3)) text
    ((n>10)) && n=10
    ((n<2)) && n=2
    while IFS= read -r text; do LINES+=("$text"); COLORS+=("$MUTED"); done < <(tail -c 32768 -- "$file" | tr '\r' '\n' | LC_ALL=C sed -E 's/\x1B\[[0-?]*[ -\/]*[@-~]//g; s/[[:cntrl:]]//g' | tail -n "$n")
    render
    LINES=("${saved[@]}"); COLORS=("${saved_colors[@]}")
}
run_task() {
    local label=$1 file=$2; shift 2
    local start=$SECONDS frame=0 rc=0
    # A background process must not request terminal input. SSH is unlocked first.
    "$@" </dev/null >"$file" 2>&1 &
    CHILD=$!
    if ((TTY)); then
        while kill -0 "$CHILD" 2>/dev/null; do viewport "$file" "$label" "$start" "$frame"; frame=$((frame+1)); sleep 0.12; done
    else info "$label"; fi
    wait "$CHILD" 2>/dev/null || rc=$?; CHILD=''
    if ((rc)); then
        ERROR="$label failed (exit $rc)"
        if ((TTY)); then
            viewport "$file" "$ERROR" "$start" "$frame"
            printf '\e[%d;1H%sFailed. Press Enter to exit%s\e[K' "$ROWS" "$RED" "$RESET"; read -r _ || :
        fi
        restore; tail -n 40 -- "$file" >&2; exit "$rc"
    fi
    ok "$label [$((SECONDS-start))s]"
}
commands=(git npm)
if ((!BUILD_ONLY)); then
    [[ -f .env ]] || { ERROR='.env missing; run cp .env.example .env'; exit 1; }
    set -a; source ./.env; set +a
    for v in DOMAIN GARDEN_SSH_KEY GARDEN_USER GARDEN_HOST GARDEN_PATH; do [[ -n ${!v:-} ]] || { ERROR="Missing configuration: $v"; exit 1; }; done
    [[ -f $GARDEN_SSH_KEY && -r $GARDEN_SSH_KEY ]] || { ERROR="Missing or unreadable key: $GARDEN_SSH_KEY"; exit 1; }
    commands+=(rsync ssh)
fi
for cmd in "${commands[@]}"; do command -v "$cmd" >/dev/null || { ERROR="Missing command: $cmd"; exit 1; }; done
if ((TTY)); then printf '\e[?1049h\e[2J\e[H\e[?7l\e[?25l'; ALT=1; fi
stage 1
ok 'Dependencies available'
stage 2
HASH=$(git rev-parse --short HEAD); BRANCH=$(git branch --show-current); BRANCH=${BRANCH:-detached}
field COMMIT "$HASH"; field BRANCH "$BRANCH"
git status --porcelain --untracked-files=all --ignore-submodules=none > "$LOG_DIR/git.log"
if ((!BUILD_ONLY)); then
    [[ ! -s $LOG_DIR/git.log ]] || fail 'Working tree is dirty. Commit changes before deploying.'
    ok 'Working tree is clean'
fi
[[ -s graphcraft/dist/index.js && -s graphcraft/dist/components/index.js ]] ||
    fail 'Graphcraft bundle missing. Initialize the pinned submodule or restore its tracked dist files.'
stage 3
info 'Using the Graphcraft bundle from the checkout'
# Its own output folder: `npm start` serves public/ and rewrites it with the dev server's
# live-reload script, which must never reach production.
OUT=public-deploy
rm -rf -- "$OUT"
run_task 'Generating Quartz site' "$LOG_DIR/quartz.log" npm run quartz -- build --concurrency 8 --output "$OUT"
[[ -d $OUT ]] || fail "Build output missing: $OUT/"
! grep -rqsF --include='*.js' 'document.location.reload(' "$OUT" ||
    fail "Build output contains the dev server's live-reload script"
ok 'Build pipeline complete'
if ((BUILD_ONLY)); then exit 0; fi

# Authenticate after the build, with the terminal available for any prompts.
SOCKET="$LOG_DIR/ssh.sock"
export SOCKET GARDEN_SSH_KEY
restore
printf 'Authenticating SSH for %s...\n' "$DOMAIN"
ssh_opts=()
if ((!TTY)); then ssh_opts+=(-o BatchMode=yes); fi
if ! ssh -E "$LOG_DIR/ssh.log" -i "$GARDEN_SSH_KEY" -o ControlMaster=yes \
    -o ControlPersist=10m -o ConnectTimeout=10 -S "$SOCKET" -MNf \
    "${ssh_opts[@]}" "$GARDEN_USER@$GARDEN_HOST"; then
    ERROR='SSH preflight failed'
    if [[ -s $LOG_DIR/ssh.log ]]; then tail -n 20 -- "$LOG_DIR/ssh.log" >&2; fi
    exit 1
fi
if ((TTY)); then printf '\e[?1049h\e[2J\e[H\e[?7l\e[?25l'; ALT=1; fi
stage 4
ok 'SSH authentication verified'
field SOURCE "./$OUT/"; field DESTINATION "$GARDEN_PATH"; field HOST "$GARDEN_HOST"; warn 'Production deployment'
for i in 3 2 1; do
    if ((TTY)); then LINES+=("Deploying in ${i}s..."); COLORS+=("$ORANGE"); render; sleep 1; unset 'LINES[-1]' 'COLORS[-1]'; fi
done
cat > "$LOG_DIR/ssh" <<'WRAPPER'
#!/usr/bin/env bash
exec ssh -S "$SOCKET" -o BatchMode=yes -i "$GARDEN_SSH_KEY" "$@"
WRAPPER
chmod 700 "$LOG_DIR/ssh"
run_task 'Synchronizing remote filesystem' "$LOG_DIR/rsync.log" rsync -ah --outbuf=L --info=progress2,stats1 -e "$LOG_DIR/ssh" "./$OUT/" "$GARDEN_USER@$GARDEN_HOST:$GARDEN_PATH"
stage 5
ok 'DEPLOYMENT SUCCESSFUL'; field COMMIT "$HASH"; field DURATION "$((SECONDS-START))s"; info "https://$DOMAIN"
if ((TTY)); then
    if ((COLOR)) && [[ ${NO_CONFETTI:-0} != 1 ]]; then
        palette=("$ORANGE" "$AMBER" "$GREEN" "$CYAN" "$YELLOW")
        for ((f=0;f<20;f++)); do
            size
            if ((ROWS<20 || COLS<30)); then break; fi
            for ((p=0;p<30;p++)); do
                y=$((ROWS-7+RANDOM%6)); x=$((2+RANDOM%(COLS-3)))
                printf '\e[%d;%dH%s✦%s' "$y" "$x" "${palette[RANDOM%5]}" "$RESET"
            done
            sleep 0.055
            render
        done
    fi
    printf '\e[%d;1H%sPress Enter to return to terminal%s\e[K' "$ROWS" "$ORANGE" "$RESET"
    read -r _ || :
fi
