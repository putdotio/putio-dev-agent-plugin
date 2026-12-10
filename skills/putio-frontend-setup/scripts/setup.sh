#!/usr/bin/env bash
set -euo pipefail

mode="${1:-check}"
case "$mode" in
  check | fix) ;;
  *)
    echo "usage: setup.sh [check|fix]" >&2
    exit 2
    ;;
esac

script_path="$(cd "$(dirname "$0")" && pwd)/setup.sh"
registry_url="https://raw.githubusercontent.com/putdotio/putio-dev-agent-plugin/main/skills/putio-frontend-dev/repos.json"
font_base="https://static.put.io/fonts"
os="$(uname -s)"
mise_shims="${MISE_DATA_DIR:-$HOME/.local/share/mise}/shims"
export PATH="$mise_shims:$PATH"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
rows="$work/rows.tsv"
: >"$rows"

row() {
  printf '%s\t%s\t%s\n' "$1" "$2" "${3:--}" >>"$rows"
}

have() {
  command -v "$1" >/dev/null 2>&1
}

fonts_table() {
  cat <<'EOF'
gt-america-standard-thin.otf	gt-america/desktop/otf	6b24c77c0a04f6580b47652f6d65fc297f4ca5d8dbbf0adf2978dfec1d55e9f2	GT America	Thin
gt-america-standard-light.otf	gt-america/desktop/otf	2ef4bc806ec543074806d2e49643dd1aac191d08f5e7d8a35c5df7c0d802583f	GT America	Light
gt-america-standard-light-italic.otf	gt-america/desktop/otf	c9cdeace02ee8253409174429be4fe07676e3bc5afdf3efc4304713ed32e16d8	GT America	Light Italic
gt-america-standard-regular.otf	gt-america/desktop/otf	6b1eb2a461e5c827ac615bc8aca268ec6b67250d61fc87f100671aca3db82515	GT America	Regular
gt-america-standard-regular-italic.otf	gt-america/desktop/otf	7e81000138621c53250aeec210f97792d6a12aacaf89ea9a34856e17f43f3593	GT America	Regular Italic
gt-america-standard-medium.otf	gt-america/desktop/otf	9938e387bbf094e02daf2f8f577f39537e2ff1133da5746be190c1ec4a43d73d	GT America	Medium
gt-america-standard-medium-italic.otf	gt-america/desktop/otf	a77febc477f6f1d78cce2c1410dc8eb366e67d85b31f543a8943a2e079a8a74a	GT America	Medium Italic
gt-america-standard-bold.otf	gt-america/desktop/otf	988b273ddc1d85ad9d2065e40999611f477cc6c855062a2c1f2aa665bc6e6a8c	GT America	Bold
gt-america-standard-bold-italic.otf	gt-america/desktop/otf	5a9727f19114f5c9aeafd236f71e40ada426a9e31995d6f1562ee2ee32eac547	GT America	Bold Italic
gt-america-standard-black.otf	gt-america/desktop/otf	f7aac29fad864d90f2acd39169a39c75be12db5447a5f2f5024a1820ac325e9e	GT America	Black
berkeley-mono-variable.ttf	berkeley-mono/variable/ttf	d4c4b5e787dcdc45596a250a1269cf96949ef385d1da9fd7269e132a7bfba126	Berkeley Mono	*
EOF
}

font_dir() {
  if [ "$os" = Darwin ]; then
    echo "$HOME/Library/Fonts"
  else
    echo "$HOME/.local/share/fonts/putio"
  fi
}

mac_font_styles() {
  osascript -l JavaScript -e '
    ObjC.import("AppKit");
    const m = $.NSFontManager.sharedFontManager;
    const out = [];
    for (const f of ["GT America", "Berkeley Mono", "Berkeley Mono Variable"]) {
      const mem = m.availableMembersOfFontFamily(f);
      if (mem.isNil()) continue;
      for (const x of ObjC.deepUnwrap(mem)) out.push((f.startsWith("Berkeley") ? "Berkeley Mono" : f) + "\t" + x[1]);
    }
    out.join("\n");
  '
}

registered_styles() {
  if [ "$os" = Darwin ]; then
    mac_font_styles
  elif have fc-list; then
    fc-list : family style | awk -F: '
      {
        n = split($1, fams, ",")
        sub(/^style=/, "", $2)
        m = split($2, styles, ",")
        for (i = 1; i <= n; i++) {
          f = fams[i]
          if (f == "Berkeley Mono Variable") f = "Berkeley Mono"
          if (f != "GT America" && f != "Berkeley Mono") continue
          for (j = 1; j <= m; j++) print f "\t" styles[j]
        }
      }'
  fi
}

style_registered() {
  local family="$1" style="$2" list="$3"
  if [ "$style" = "*" ]; then
    grep -q "^${family}	" "$list"
  else
    grep -qx "${family}	${style}" "$list"
  fi
}

opentype_magic() {
  head -c 4 "$1" | od -An -tx1 | tr -d ' \n'
}

install_font() {
  local file="$1" dir="$2" sum="$3" dest tmp got magic
  dest="$(font_dir)"
  tmp="$work/fonts/$file"
  mkdir -p "$work/fonts" "$dest"
  curl -fsSL --retry 2 -o "$tmp" "$font_base/$dir/$file"
  got="$(shasum -a 256 "$tmp" | awk '{print $1}')"
  if [ "$got" != "$sum" ]; then
    echo "sha256 mismatch for $file: got $got" >&2
    return 1
  fi
  magic="$(opentype_magic "$tmp")"
  case "$file:$magic" in
    *.otf:4f54544f | *.ttf:00010000) ;;
    *)
      echo "unexpected OpenType header for $file: $magic" >&2
      return 1
      ;;
  esac
  install -m 0644 "$tmp" "$dest/$file"
  echo "installed $dest/$file"
}

missing_styles() {
  local list="$work/styles.tsv" file dir sum family style
  registered_styles >"$list" || : >"$list"
  while IFS='	' read -r file dir sum family style; do
    style_registered "$family" "$style" "$list" || printf '%s\t%s\t%s\t%s\t%s\n' "$file" "$dir" "$sum" "$family" "$style"
  done < <(fonts_table)
}

check_fonts() {
  local missing="$work/missing-fonts.tsv" file dir sum family style tries gt
  if [ "$os" != Darwin ] && ! have fc-list; then
    row "font GT America" missing "install fontconfig"
    row "font Berkeley Mono" missing "install fontconfig"
    return
  fi
  missing_styles >"$missing"
  if [ "$mode" = fix ] && [ -s "$missing" ]; then
    while IFS='	' read -r file dir sum family style; do
      install_font "$file" "$dir" "$sum" || true
    done <"$missing"
    [ "$os" = Darwin ] || fc-cache -f "$(font_dir)" >/dev/null
    tries=0
    while [ "$tries" -lt 10 ]; do
      missing_styles >"$missing"
      [ -s "$missing" ] || break
      tries=$((tries + 1))
      sleep 1
    done
  fi
  gt="$(awk -F '\t' '$4 == "GT America" {printf "%s%s", sep, $5; sep = ", "}' "$missing")"
  if [ -n "$gt" ]; then
    row "font GT America" missing "$script_path fix (missing: $gt)"
  else
    row "font GT America" ok
  fi
  if grep -q '	Berkeley Mono	' "$missing"; then
    row "font Berkeley Mono" missing "$script_path fix"
  else
    row "font Berkeley Mono" ok
  fi
}

check_tools() {
  local tool missing=""
  if have mise; then
    row "tool mise" ok
  else
    row "tool mise" missing "install mise: https://mise.jdx.dev/getting-started.html"
  fi
  for tool in gh jq age sops putio; do
    have "$tool" || missing="$missing $tool"
  done
  if [ -n "$missing" ] && [ "$mode" = fix ] && have mise; then
    mise use -g gh jq age sops github:putdotio/putio-cli
    missing=""
    for tool in gh jq age sops putio; do
      have "$tool" || missing="$missing $tool"
    done
  fi
  for tool in gh jq age sops putio; do
    case " $missing " in
      *" $tool "*) row "tool $tool" missing "mise use -g gh jq age sops github:putdotio/putio-cli" ;;
      *) row "tool $tool" ok ;;
    esac
  done
  if ! have gh; then
    row "gh put.io account" missing "install gh first"
  elif ! gh auth status >/dev/null 2>&1; then
    row "gh put.io account" missing "gh auth login --web"
  elif [ "$(gh api user/memberships/orgs/putdotio --jq .state 2>/dev/null)" = active ]; then
    row "gh put.io account" ok
  else
    row "gh put.io account" missing "gh auth login --web with the put.io GitHub account"
  fi
}

check_repos() {
  local registry total=0 cloned=0 repo checkout visibility target
  if ! have jq || ! have gh; then
    row "repos" missing "install jq and gh first"
    return
  fi
  if [ -n "${PUTIO_REPOS_JSON:-}" ]; then
    registry="$PUTIO_REPOS_JSON"
  else
    registry="$work/repos.json"
    if ! curl -fsSL --retry 2 -o "$registry" "$registry_url"; then
      row "repos" missing "fetch $registry_url"
      return
    fi
  fi
  while IFS='	' read -r repo checkout visibility; do
    total=$((total + 1))
    target="${checkout/#\~/$HOME}"
    if [ "$visibility" = private ] && ! gh api "repos/$repo" --silent >/dev/null 2>&1; then
      row "repo $repo" manual "ask a put.io GitHub admin for access"
      continue
    fi
    if [ -d "$target/.git" ]; then
      cloned=$((cloned + 1))
      continue
    fi
    if [ "$mode" = fix ] && gh repo clone "$repo" "$target" >/dev/null 2>&1; then
      cloned=$((cloned + 1))
      continue
    fi
    row "repo $repo" missing "gh repo clone $repo $checkout"
  done < <(jq -r '.[][] | [.repo, .path, .visibility] | @tsv' "$registry")
  if [ "$cloned" -eq "$total" ]; then
    row "repos cloned ($cloned/$total)" ok
  else
    row "repos cloned ($cloned/$total)" missing "see repo rows"
  fi
}

check_mcps() {
  local code list="" name pattern
  code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 https://mcp.paper.design || true)"
  case "$code" in
    2?? | 401 | 403) row "mcp Paper endpoint" ok ;;
    *) row "mcp Paper endpoint" missing "check network access to https://mcp.paper.design (HTTP $code)" ;;
  esac
  if have claude; then
    list="$(claude mcp list 2>/dev/null || true)"
  fi
  for name in Paper Notion Sentry Slack; do
    case "$name" in
      Paper) pattern='paper' ;;
      Notion) pattern='notion' ;;
      Sentry) pattern='sentry' ;;
      Slack) pattern='slack' ;;
    esac
    if [ -z "$list" ]; then
      row "mcp $name" manual "agent: list this harness's MCP connections"
    elif awk -v p="$pattern" 'tolower($0) ~ p && /Connected/ { f = 1 } END { exit !f }' <<<"$list"; then
      row "mcp $name" ok
    elif grep -qi "$pattern" <<<"$list"; then
      row "mcp $name" missing "claude: run /mcp and authenticate $name"
    else
      row "mcp $name" manual "agent: list gateway connections (executor), else add the $name MCP"
    fi
  done
  row "mcp Paper team put.io" manual "agent: Paper list_resources; teamName is put.io"
}

check_manual() {
  row "Paper team invite" manual "human: accept the put.io Paper team invite"
  row "Paper local fonts" manual "human: allow local fonts for Paper in the browser"
}

check_tools
check_repos
check_fonts
check_mcps
check_manual

{
  printf 'item\tstatus\tfix\n'
  cat "$rows"
} | column -t -s '	'

if grep -q '	missing	' "$rows"; then
  exit 1
fi
