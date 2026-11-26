// Practice snippets. Indentation is two spaces and is filled in automatically after Enter.

export interface Snippet {
  title: string
  code: string
}

const s = (title: string, code: string): Snippet => ({ title, code: code.replace(/^\n|\n\s*$/g, '') })

export const REACT_SNIPPETS: Snippet[] = [
  s('counter', `
import { useState } from 'react';

export default function Counter() {
  const [count, setCount] = useState(0);
  return (
    <button onClick={() => setCount((c) => c + 1)}>
      Clicked {count} times
    </button>
  );
}`),
  s('fetch on mount', `
useEffect(() => {
  let ignore = false;
  fetch(\`/api/users/\${id}\`)
    .then((res) => res.json())
    .then((data) => {
      if (!ignore) setUser(data);
    });
  return () => {
    ignore = true;
  };
}, [id]);`),
  s('todo list', `
const TodoList = ({ todos, onToggle }) => (
  <ul className="todos">
    {todos.map(({ id, text, done }) => (
      <li key={id} className={done ? 'done' : ''}>
        <input type="checkbox" checked={done} onChange={() => onToggle(id)} />
        {text}
      </li>
    ))}
  </ul>
);`),
  s('controlled form', `
function SignupForm({ onSubmit }) {
  const [form, setForm] = useState({ email: '', password: '' });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(form); }}>
      <input name="email" value={form.email} onChange={handleChange} />
      <input name="password" type="password" onChange={handleChange} />
    </form>
  );
}`),
  s('custom hook', `
export function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    const saved = localStorage.getItem(key);
    return saved !== null ? JSON.parse(saved) : initial;
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
}`),
  s('reducer', `
function reducer(state, action) {
  switch (action.type) {
    case 'add':
      return { ...state, items: [...state.items, action.item] };
    case 'remove':
      return { ...state, items: state.items.filter((i) => i.id !== action.id) };
    default:
      throw new Error(\`Unknown action: \${action.type}\`);
  }
}`),
  s('context provider', `
const ThemeContext = createContext('dark');

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState('dark');
  const toggle = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  return (
    <ThemeContext.Provider value={{ theme, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}`),
  s('async handler', `
const handleSave = async () => {
  setStatus('saving');
  try {
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, body }),
    });
    if (!res.ok) throw new Error(res.statusText);
    setStatus('saved');
  } catch (err) {
    setStatus(\`error: \${err.message}\`);
  }
};`),
  s('conditional render', `
export const UserCard = ({ user, loading }) => {
  if (loading) return <Spinner />;
  if (!user) return null;
  return (
    <article className="card">
      <h2>{user.name ?? 'Anonymous'}</h2>
      {user.isAdmin && <Badge>admin</Badge>}
      <p>{user.bio?.trim() || 'No bio yet.'}</p>
    </article>
  );
};`),
  s('debounce hook', `
export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}`),
  s('array helpers', `
const totals = orders
  .filter((o) => o.status === 'paid')
  .map(({ price, qty }) => price * qty)
  .reduce((sum, n) => sum + n, 0);

const byId = Object.fromEntries(users.map((u) => [u.id, u]));
const [first, second, ...others] = sortedScores;`),
  s('class names', `
const classes = [
  'btn',
  \`btn-\${variant}\`,
  size === 'lg' && 'btn-lg',
  disabled ? 'is-disabled' : null,
].filter(Boolean).join(' ');

return <button className={classes} disabled={disabled}>{label}</button>;`),
  s('memo and callback', `
const visible = useMemo(
  () => items.filter((item) => item.name.toLowerCase().includes(query)),
  [items, query],
);

const handleSelect = useCallback((id) => {
  setSelected((prev) => (prev === id ? null : id));
}, []);`),
  s('router', `
import { BrowserRouter, Routes, Route } from 'react-router-dom';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/posts/:id" element={<Post />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}`),
  s('ref focus', `
function SearchBox({ autoFocus = false }) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  return <input ref={inputRef} type="search" placeholder="Search..." />;
}`),
  s('keyboard shortcut', `
useEffect(() => {
  const onKey = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      setOpen((o) => !o);
    }
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}, []);`),
  s('pagination', `
const pageCount = Math.ceil(items.length / perPage);
const pageItems = items.slice((page - 1) * perPage, page * perPage);

<nav>
  <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>&lt;</button>
  <span>{page} / {pageCount}</span>
  <button disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)}>&gt;</button>
</nav>`),
  s('error boundary', `
class ErrorBoundary extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) return <p>Something went wrong.</p>;
    return this.props.children;
  }
}`),
  s('modules', `
import React, { useState, useEffect } from 'react';
import * as api from './api';
import { formatDate as fmt } from '@/utils/date';
import './styles.css';

export { default as Header } from './Header';
export * from './hooks';`),
  s('grouping', `
const grouped = posts.reduce((acc, post) => {
  const key = post.tags[0] ?? 'misc';
  (acc[key] ||= []).push(post);
  return acc;
}, {});

Object.entries(grouped).forEach(([tag, list]) => {
  console.log(\`#\${tag}: \${list.length}\`);
});`),
]

export const BASH_SNIPPETS: Snippet[] = [
  s('strict header', `
#!/usr/bin/env bash
set -euo pipefail
IFS=$'\\n\\t'

readonly SCRIPT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)"
readonly LOG_FILE="\${LOG_FILE:-/tmp/\${0##*/}.log}"`),
  s('usage and args', `
usage() {
  echo "Usage: \${0##*/} [-v] [-o output] <input>" >&2
  exit 1
}

while getopts ":vo:" opt; do
  case "$opt" in
    v) verbose=1 ;;
    o) output="$OPTARG" ;;
    *) usage ;;
  esac
done
shift $((OPTIND - 1))
[[ $# -eq 1 ]] || usage`),
  s('loop files', `
for file in ./images/*.{jpg,png}; do
  [[ -e "$file" ]] || continue
  name="\${file##*/}"
  base="\${name%.*}"
  convert "$file" -resize 50% "./thumbs/\${base}_small.jpg"
done`),
  s('trap cleanup', `
tmp="$(mktemp -d)"
cleanup() {
  rm -rf "$tmp"
}
trap cleanup EXIT INT TERM

curl -fsSL "$url" -o "$tmp/archive.tar.gz"
tar -xzf "$tmp/archive.tar.gz" -C "$tmp"`),
  s('read lines', `
count=0
while IFS= read -r line || [[ -n "$line" ]]; do
  [[ -z "$line" || "$line" == \\#* ]] && continue
  count=$((count + 1))
  printf '%3d: %s\\n' "$count" "$line"
done < "\${1:-/dev/stdin}"`),
  s('arrays', `
packages=(git curl jq ripgrep)
missing=()

for pkg in "\${packages[@]}"; do
  if ! command -v "$pkg" &>/dev/null; then
    missing+=("$pkg")
  fi
done

echo "Missing \${#missing[@]}: \${missing[*]:-none}"`),
  s('associative array', `
declare -A ports=(
  [web]=8080
  [api]=3000
  [db]=5432
)

for name in "\${!ports[@]}"; do
  printf '%-6s -> %s\\n' "$name" "\${ports[$name]}"
done`),
  s('retry', `
retry() {
  local -r max="$1"; shift
  local n=1
  until "$@"; do
    (( n >= max )) && return 1
    echo "Attempt $n failed, retrying in $((n * 2))s..." >&2
    sleep $((n * 2))
    ((n++))
  done
}

retry 5 curl -fs http://localhost:8080/health`),
  s('pipes', `
journalctl -u nginx --since today \\
  | grep -E 'error|warn' \\
  | awk '{print $5}' \\
  | sort | uniq -c | sort -rn \\
  | head -n 10`),
  s('heredoc', `
cat > "$HOME/.config/app/config.toml" <<EOF
# generated on $(date +%F)
[server]
host = "\${HOST:-127.0.0.1}"
port = \${PORT:-8080}
EOF`),
  s('case menu', `
case "\${1:-}" in
  start|up)
    docker compose up -d ;;
  stop|down)
    docker compose down ;;
  logs)
    docker compose logs -f "\${2:-app}" ;;
  -h|--help|"")
    usage ;;
  *)
    echo "unknown command: $1" >&2; exit 2 ;;
esac`),
  s('string ops', `
path="/home/user/projects/app/src/main.ts"
echo "\${path##*/}"      # main.ts
echo "\${path%/*}"       # /home/user/projects/app/src
echo "\${path/user/$USER}"
ext="\${path##*.}"
upper="\${ext^^}"
[[ $path =~ ^/home/([^/]+) ]] && echo "user: \${BASH_REMATCH[1]}"`),
  s('arithmetic', `
total=0
for n in "$@"; do
  (( total += n ))
done
avg=$(( total / $# ))
rem=$(( total % $# ))
(( avg > 100 )) && echo "big" || echo "small"
echo "avg=$avg rem=$rem"`),
  s('find and xargs', `
find . -type f -name '*.log' -mtime +7 -print0 \\
  | xargs -0 -r rm -v

find src/ -name '*.js' -exec sed -i 's/var /let /g' {} \\;
fd -e md | xargs -I {} wc -w {} | sort -n`),
  s('functions', `
log() { printf '[%s] %s\\n' "$(date +%T)" "$*" >&2; }
die() { log "error: $*"; exit 1; }

require() {
  for cmd in "$@"; do
    command -v "$cmd" >/dev/null || die "$cmd not found"
  done
}

require git jq
log "starting \${0##*/} with $# args"`),
  s('git helpers', `
branch="$(git rev-parse --abbrev-ref HEAD)"
if [[ "$branch" == "main" ]]; then
  echo "refusing to run on main" >&2
  exit 1
fi
git fetch origin && git rebase "origin/main" || {
  git rebase --abort
  exit 1
}`),
  s('backup', `
src="\${1:?source dir required}"
dest="\${2:-$HOME/backups}"
stamp="$(date +%Y-%m-%d_%H%M)"

mkdir -p "$dest"
tar -czf "$dest/\${src##*/}_\${stamp}.tar.gz" -C "$(dirname "$src")" "\${src##*/}"
ls -1t "$dest"/*.tar.gz | tail -n +6 | xargs -r rm --`),
  s('process substitution', `
diff <(sort -u old.txt) <(sort -u new.txt) > changes.diff
while read -r pid cmd; do
  echo "$pid => $cmd"
done < <(ps -eo pid=,comm= | grep -i "\${1:-node}")
exec 3>&1 1>>"$LOG_FILE" 2>&1`),
  s('select menu', `
PS3="Pick an environment: "
select env in dev staging prod quit; do
  case "$env" in
    quit) break ;;
    "") echo "invalid choice" ;;
    *) ./deploy.sh --env="$env" && break ;;
  esac
done`),
  s('json with jq', `
curl -s "https://api.github.com/repos/$owner/$repo/releases" \\
  | jq -r '.[] | select(.prerelease == false) | "\\(.tag_name)\\t\\(.published_at)"' \\
  | head -n 5

version="$(jq -r '.version' package.json)"
echo "v\${version}"`),
]
