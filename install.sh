#!/bin/sh
# Install ponder: one checkout, symlinked into every agent harness that can use it.
#
# One-line install from anywhere (installs the latest `main`; set PONDER_REF to pin):
#   curl -fsSL https://raw.githubusercontent.com/Quinnod345/ponder/main/install.sh | sh
#
# Or from a local checkout:
#   git clone https://github.com/Quinnod345/ponder.git && ./ponder/install.sh
#
# Needs Node.js 20+ and nothing else. git is used when it is installed and skipped when it is
# not. The skill folder (skills/ponder) carries the engine, so every harness that loads the
# skill can run it.
#
# Symlinks (never copies) so that pulling the checkout updates Claude Code, Codex, OpenClaw
# and your shell at once. Codex reads ~/.agents/skills, so it needs no link of its own. Re-running is safe: existing ponder symlinks are replaced, real
# directories are never clobbered.

set -eu

REPO_SLUG="Quinnod345/ponder"
REPO_URL="${PONDER_REPO:-https://github.com/$REPO_SLUG.git}"
REPO_REF="${PONDER_REF:-}"
CLAUDE_SKILLS="$HOME/.claude/skills"
AGENTS_SKILLS="$HOME/.agents/skills"
CODEX_SKILLS="$HOME/.codex/skills"
BIN_DIR="$HOME/.local/bin"

say()  { printf '%s\n' "$*"; }
ok()   { printf '  \033[32mok\033[0m    %s\n' "$*"; }
warn() { printf '  \033[33mwarn\033[0m  %s\n' "$*"; }
die()  { printf '  \033[31mfail\033[0m  %s\n' "$*" >&2; exit 1; }

link() {
  target="$1"; dest="$2"; label="$3"
  if [ -L "$dest" ]; then
    rm "$dest"
  elif [ -e "$dest" ]; then
    warn "$label: $dest exists and is not a symlink - leaving it alone."
    warn "      move it aside and re-run if you want ponder linked there."
    return 0
  fi
  mkdir -p "$(dirname "$dest")"
  ln -s "$target" "$dest"
  ok "$label -> $dest"
}

is_checkout() { [ -f "$1/skills/ponder/lib/cli.js" ] || [ -f "$1/lib/cli.js" ]; }

# Node is the one requirement. Say so before downloading anything.
command -v node >/dev/null 2>&1 || die "Node.js 20 or later is required and node is not on PATH. Install it from https://nodejs.org and re-run."
NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)
[ "$NODE_MAJOR" -ge 20 ] 2>/dev/null || die "Node.js 20 or later is required; found $(node -v 2>/dev/null || echo 'an unreadable node')."

# Where the checkout lives: this script's own checkout, PONDER_CHECKOUT, an existing
# ~/code/ponder (where earlier versions of this script cloned), or ~/.local/share/ponder.
SCRIPT_DIR=""
if [ -n "${0:-}" ] && [ -f "$0" ]; then
  SCRIPT_DIR="$(cd "$(dirname "$0")" 2>/dev/null && pwd || true)"
fi

if [ -n "$SCRIPT_DIR" ] && [ -f "$SCRIPT_DIR/skills/ponder/lib/cli.js" ]; then
  REPO="$SCRIPT_DIR"
else
  if [ -n "${PONDER_CHECKOUT:-}" ]; then
    REPO="$PONDER_CHECKOUT"
  elif is_checkout "$HOME/code/ponder"; then
    REPO="$HOME/code/ponder"
  else
    REPO="${XDG_DATA_HOME:-$HOME/.local/share}/ponder"
  fi

  if [ -d "$REPO/.git" ] && command -v git >/dev/null 2>&1; then
    if [ -n "$REPO_REF" ]; then
      say "Checking out pinned ref $REPO_REF at $REPO"
      git -C "$REPO" fetch --quiet --depth 1 origin "$REPO_REF"
      git -C "$REPO" checkout --quiet FETCH_HEAD
    else
      say "Updating existing checkout at $REPO"
      git -C "$REPO" checkout --quiet main 2>/dev/null || true
      git -C "$REPO" pull --quiet --ff-only || warn "git pull --ff-only skipped (working tree has local changes)"
    fi
  elif [ -e "$REPO" ] && ! is_checkout "$REPO"; then
    die "$REPO exists and is not a ponder checkout. Move it aside or set PONDER_CHECKOUT."
  elif command -v git >/dev/null 2>&1; then
    [ -e "$REPO" ] && rm -rf "$REPO"   # a tarball install from an earlier run; git replaces it
    say "Cloning $REPO_URL -> $REPO"
    mkdir -p "$(dirname "$REPO")"
    # Shallow, and without the benchmark evidence under studies/ (most of the repository's
    # size): an install needs the engine and the skill, not the study transcripts. Falls back
    # to a plain shallow clone where partial clone or sparse checkout is unavailable.
    if git clone --quiet --depth 1 --filter=blob:none --no-checkout "$REPO_URL" "$REPO" 2>/dev/null \
      && git -C "$REPO" sparse-checkout set --no-cone '/*' '!/studies/' 2>/dev/null; then
      :
    else
      rm -rf "$REPO"
      git clone --quiet --depth 1 --no-checkout "$REPO_URL" "$REPO"
    fi
    if [ -n "$REPO_REF" ]; then
      say "Checking out pinned ref $REPO_REF"
      git -C "$REPO" fetch --quiet --depth 1 origin "$REPO_REF"
      git -C "$REPO" checkout --quiet FETCH_HEAD
    else
      git -C "$REPO" checkout --quiet "$(git -C "$REPO" symbolic-ref --short HEAD 2>/dev/null || echo main)"
    fi
  else
    # No git: download a tarball. Same files, minus studies/; re-running replaces it.
    command -v curl >/dev/null 2>&1 || die "neither git nor curl is installed - install either and re-run."
    command -v tar >/dev/null 2>&1 || die "tar is not installed - install it and re-run."
    REF="${REPO_REF:-main}"
    say "Downloading $REPO_SLUG@$REF -> $REPO (git not found)"
    rm -rf "$REPO"
    mkdir -p "$REPO"
    curl -fsSL "https://codeload.github.com/$REPO_SLUG/tar.gz/$REF" \
      | tar -xzf - -C "$REPO" --strip-components 1 --exclude '*/studies/*' \
      || die "download failed - check the network and PONDER_REF, then re-run."
  fi
fi

say ""
say "Installing ponder from $REPO"
say ""

SKILL="$REPO/skills/ponder"
[ -f "$SKILL/lib/cli.js" ] || die "no skills/ponder/lib/cli.js - is $REPO a ponder checkout?"
chmod +x "$REPO/bin/ponder" 2>/dev/null || true

say "Skills"
link "$SKILL" "$CLAUDE_SKILLS/ponder" "claude code (~/.claude/skills)"
link "$SKILL" "$AGENTS_SKILLS/ponder" "agents (~/.agents/skills)"
# Codex reads ~/.agents/skills as well as ~/.codex/skills, so a second link there would list
# ponder twice. Older versions of this script made one: remove it, but only if it is a symlink.
if [ -L "$CODEX_SKILLS/ponder" ]; then
  rm "$CODEX_SKILLS/ponder"
  ok "codex reads ~/.agents/skills - removed the duplicate link in ~/.codex/skills"
fi

say ""
say "Binary"
link "$REPO/bin/ponder" "$BIN_DIR/ponder" "ponder"
case ":$PATH:" in
  *":$BIN_DIR:"*) ok "$BIN_DIR is on PATH" ;;
  *) warn "$BIN_DIR is NOT on PATH - add it to your shell profile:"
     warn "      export PATH=\"\$HOME/.local/bin:\$PATH\"" ;;
esac

say ""
say "Checks"
if "$REPO/bin/ponder" version >/dev/null 2>&1; then
  ok "$("$REPO/bin/ponder" version 2>/dev/null | head -1) runs"
else
  die "bin/ponder failed to run - check node with: node -v"
fi
"$REPO/bin/ponder" doctor || true

say ""
say "Done. Open a new agent session, then ask:  ponder the checkout UI"
say "From a shell:                             ponder start \"the UI\" --lens ui"
say ""
