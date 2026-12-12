#!/bin/bash
set -euo pipefail

# Restore the user's global Claude Code git conventions if this session's
# container doesn't have them yet (e.g. after a fresh/reset container).
# Only creates the file when missing, so it never clobbers preferences the
# user has since added to it directly.

CLAUDE_MD="$HOME/.claude/CLAUDE.md"

if [ -f "$CLAUDE_MD" ]; then
  exit 0
fi

mkdir -p "$HOME/.claude"

cat > "$CLAUDE_MD" << 'EOF'
# Git conventions (all repos)

- Commit messages and pull request descriptions: never add `Co-Authored-By`, `Claude-Session:`, "Generated with Claude Code" or any other Claude attribution or session link (see AGENTS.md).
- Commit author: `git config user.name MadPatrick` and `git config user.email 81873830+MadPatrick@users.noreply.github.com` before the first commit (an author named Claude makes GitHub add a co-author line to squash merges).
- Branch names: prefix new branches with `fixes/` (e.g. `fixes/short-description`).
- Never commit or push directly to `master` or `beta`; always use a branch and a pull request.
EOF
