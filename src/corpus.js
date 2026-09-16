const LANGS=[['ts','TypeScript'],['bash','Shell'],['sql','SQL'],['yaml','YAML'],['json','JSON'],['css','CSS'],['md','Markdown'],['py','Python'],['go','Go'],['rs','Rust'],['php','PHP']];
const CODE_ITEMS=[]; const NAV_ITEMS=[];
function addLines(lang,lines){ lines.forEach((text,i)=>CODE_ITEMS.push({id:lang+':'+i,lang,text})); }
function addNav(lang,text){ NAV_ITEMS.push({lang,text}); }

addLines('ts',[
"const total = items.reduce((sum, item) => sum + item.price, 0);",
"export async function loadUser(id: string): Promise<User | null> {",
"if (!response.ok) throw new Error(`HTTP ${response.status}`);",
"const { data, error } = await db.from('users').select('*').eq('id', id);",
"type Handler<T> = (event: T, ctx: Context) => Promise<void>;",
"return entries.filter(([key, value]) => value !== undefined && !key.startsWith('_'));",
"const ratio = Math.round((done / total) * 100) / 100;",
"for (const [index, row] of rows.entries()) { if (row.id === target) return index; }",
"export const schema = z.object({ id: z.string().uuid(), tags: z.array(z.string()).default([]) });",
"const [state, setState] = useState<Record<string, number>>({});",
"expect(result).toEqual({ ok: true, items: [{ id: 1 }, { id: 2 }] });",
"const byId = new Map(users.map((user) => [user.id, user] as const));",
"if (typeof value !== 'string' || !/^[a-z0-9_-]{3,32}$/i.test(value)) return null;",
"export type Result<T, E = Error> = { ok: true; value: T } | { ok: false; error: E };",
"const sorted = [...rows].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));",
"const url = new URL(`/v1/charts/${encodeURIComponent(id)}`, baseUrl); url.searchParams.set('include', 'data');",
"await Promise.allSettled(ids.map((id) => fetch(`${api}/items/${id}`).then((r) => r.json())));",
"export const handler: Handler<Event> = async (event, { signal }) => { if (signal.aborted) return; };",
"label.textContent = `${count} item${count === 1 ? '' : 's'} · ${(bytes / 1024).toFixed(1)} KB`;",
"const { stdout } = await execa('gh', ['pr', 'list', '--json', 'number,title', '--limit', '50']);",
"declare const brand: unique symbol; type UserId = string & { readonly [brand]: 'UserId' };",
"const [first = 'none', ...rest] = line.split(/\\s+/).filter(Boolean);",
"router.post('/webhooks/:provider', verifySignature({ secret: env.WEBHOOK_SECRET }), handleWebhook);",
"const nextTick = () => new Promise<void>((resolve) => queueMicrotask(resolve));",
"assert.deepStrictEqual(parse('a=1&b[]=2&b[]=3'), { a: '1', b: ['2', '3'] });",
"const percent = Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));",
"export default defineConfig({ plugins: [react()], resolve: { alias: { '@': '/src' } } });",
"if (!(error instanceof HttpError) || error.status >= 500) { throw error; }",
"let x = 0; while (x < 10) { x += 2; } // x === 10",
]);
addLines('bash',[
"git rebase -i HEAD~3 && git push --force-with-lease",
"pnpm --filter @acme/date-utils exec vitest run src/format.spec.ts",
"grep -rn \"TODO\" src/ | awk -F: '{print $1}' | sort -u",
"docker compose up -d --build && docker logs -f api",
"curl -s 'https://api.example.com/v1/items?limit=20' | jq '.[] | .name'",
"ssh -i ~/.ssh/id_ed25519 deploy@10.0.0.12 'systemctl restart api'",
"kubectl get pods -n prod | grep -v Running | awk '{print $1}' | xargs kubectl delete pod -n prod",
"git log --oneline --since='2 weeks ago' --author=\"$(git config user.name)\" | wc -l",
"find . -name '*.log' -mtime +7 -not -path './node_modules/*' -delete",
"tar -czf backup-$(date +%F).tar.gz --exclude='*.tmp' ./data",
"psql \"$DATABASE_URL\" -c \"SELECT id, email FROM users WHERE created_at > now() - interval '1 day';\"",
"lsof -iTCP:3000 -sTCP:LISTEN -n -P | awk 'NR>1 {print $2}' | xargs -r kill -9",
"npx tsc --noEmit -p tsconfig.json 2>&1 | grep -E 'error TS[0-9]+' | head -20",
"export DATABASE_URL='postgres://app:s3cr3t@localhost:5432/app?sslmode=disable'",
"for f in *.png; do magick \"$f\" -resize 50% \"thumbs/${f%.png}@0.5x.png\"; done",
"rsync -avz --delete -e 'ssh -p 2222' ./dist/ deploy@host:/var/www/app/",
"[[ -z \"${CI:-}\" ]] && exec \"$SHELL\" -l || echo 'running in CI'",
"gh pr create --base main --title 'fix: tick offset' --body-file .github/PR.md",
"history | awk '{print $2}' | sort | uniq -c | sort -rn | head -10",
"sed -n '120,140p' src/index.ts | cat -A | less",
]);
addLines('sql',[
"ALTER TABLE charts ADD COLUMN archived_at timestamptz NULL DEFAULT NULL;",
"WITH ranked AS (SELECT *, row_number() OVER (PARTITION BY user_id ORDER BY created_at DESC) AS rn FROM charts)",
"SELECT u.email, COUNT(*) FILTER (WHERE c.deleted_at IS NULL) AS live FROM users u JOIN charts c ON c.user_id = u.id GROUP BY 1;",
"INSERT INTO events (id, kind, payload) VALUES (gen_random_uuid(), 'chart.created', '{\"id\": 42}'::jsonb) ON CONFLICT DO NOTHING;",
"UPDATE users SET plan = 'team', updated_at = now() WHERE id = ANY($1::uuid[]) RETURNING id;",
"CREATE INDEX CONCURRENTLY idx_charts_user_created ON charts (user_id, created_at DESC) WHERE deleted_at IS NULL;",
"SELECT date_trunc('week', created_at) AS wk, count(*) FROM charts GROUP BY wk ORDER BY wk DESC LIMIT 12;",
"DELETE FROM sessions WHERE expires_at < now() - interval '30 days';",
"SELECT coalesce(json_agg(t ORDER BY t.rank), '[]'::json) FROM (SELECT * FROM results WHERE run_id = $1) t;",
"EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM charts WHERE user_id = 'a1b2' AND created_at > '2026-01-01';",
]);
addLines('yaml',[
"    - run: pnpm install --frozen-lockfile",
"  DATABASE_URL: ${{ secrets.DATABASE_URL }}",
"    ports: [\"3000:3000\", \"9229:9229\"]",
"  depends_on: { db: { condition: service_healthy } }",
"on: { push: { branches: [main] }, pull_request: {} }",
"    if: github.event_name == 'push' && startsWith(github.ref, 'refs/tags/v')",
"  - name: Cache pnpm store",
"    with: { node-version: 20, cache: 'pnpm' }",
]);
addLines('json',[
"  \"exports\": { \".\": { \"import\": \"./dist/index.js\", \"types\": \"./dist/index.d.ts\" } },",
"{ \"id\": 42, \"tags\": [\"chart\", \"bar\"], \"meta\": { \"width\": 640, \"ratio\": 1.5 } }",
"  \"scripts\": { \"test\": \"TZ=utc vitest run\", \"lint\": \"eslint . --max-warnings 0\" },",
"[{ \"x\": \"2026-01-01\", \"y\": 12.5 }, { \"x\": \"2026-01-02\", \"y\": null }]",
"  \"compilerOptions\": { \"strict\": true, \"noUncheckedIndexedAccess\": true, \"target\": \"ES2022\" }",
]);
addLines('css',[
".toolbar > button:not(:last-child)::after { content: '|'; margin: 0 0.5rem; opacity: 0.4; }",
".grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem; }",
"@media (prefers-color-scheme: dark) { :root { --bg: #121316; --ink: #e7e8ec; } }",
".card:has(> img[loading='lazy']):hover { transform: translateY(-2px); transition: transform 150ms ease-out; }",
"h1 { font: 600 clamp(1.5rem, 2vw + 1rem, 3rem) / 1.1 'IBM Plex Sans', sans-serif; text-wrap: balance; }",
"@container (min-width: 40rem) { .panel { grid-template-columns: 1fr 2fr; } }",
]);
addLines('md',[
"- [ ] bump version in `package.json` and run `pnpm changeset version`",
"| Mode | Prompt | Scored on |",
"## What changes",
"See [ADR-042](docs/adr/042-command-api.md) for the reasoning; the `--dry-run` flag stays.",
"> **Note:** `date-utils@2.4.x` drops Node 18. Pin `engines.node >= 20`.",
"```bash\npnpm --filter @acme/web build\n```",
]);
addLines('py',[
"def chunk(items: list[T], size: int) -> Iterator[list[T]]:",
"    return [row for row in rows if row.get('status') != 'deleted']",
"with open(path, encoding='utf-8') as fh: data = json.load(fh)",
"totals = {key: sum(v['amount'] for v in group) for key, group in groupby(rows, key=itemgetter('user'))}",
"@dataclass(frozen=True, slots=True)",
"    raise ValueError(f'unexpected status {resp.status_code}: {resp.text[:200]}')",
"if __name__ == '__main__': sys.exit(main(sys.argv[1:]))",
"result = subprocess.run(['git', 'rev-parse', '--short', 'HEAD'], capture_output=True, text=True, check=True)",
"df = df[df['created_at'] >= '2026-01-01'].groupby('plan')['revenue'].agg(['sum', 'mean'])",
"async with httpx.AsyncClient(timeout=10.0) as client: resp = await client.get(url, params={'limit': 20})",
]);
addLines('go',[
"func (s *Server) handleGet(w http.ResponseWriter, r *http.Request) {",
"if err := json.NewDecoder(r.Body).Decode(&req); err != nil { return nil, fmt.Errorf(\"decode: %w\", err) }",
"ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second); defer cancel()",
"for i, item := range items { if item.ID == target { return i, true } }",
"results := make(chan Result, len(jobs)); var wg sync.WaitGroup",
"type Store interface { Get(ctx context.Context, id string) (*Chart, error) }",
"log.Printf(\"listening on %s (env=%s)\", addr, os.Getenv(\"APP_ENV\"))",
"sort.Slice(rows, func(a, b int) bool { return rows[a].Score > rows[b].Score })",
]);
addLines('rs',[
"let total: u64 = items.iter().map(|item| item.price).sum();",
"pub fn parse(input: &str) -> Result<Config, Box<dyn std::error::Error>> {",
"match value { Some(v) if v > 0 => Ok(v), Some(_) => Err(Error::Negative), None => Err(Error::Missing) }",
"let counts: HashMap<&str, usize> = words.iter().fold(HashMap::new(), |mut m, w| { *m.entry(w).or_insert(0) += 1; m });",
"#[derive(Debug, Clone, PartialEq, serde::Deserialize)]",
"impl<'a, T: Display + ?Sized> Fmt for Wrapper<'a, T> { fn fmt(&self) -> String { format!(\"[{}]\", self.0) } }",
"let file = File::open(&path).with_context(|| format!(\"opening {}\", path.display()))?;",
"tokio::spawn(async move { while let Some(msg) = rx.recv().await { handle(msg).await; } });",
]);
addLines('php',[
"public function handle(Request $request): JsonResponse",
"$users = User::where('plan', 'team')->whereNull('deleted_at')->orderByDesc('created_at')->get();",
"return array_filter($rows, fn($row) => ($row['status'] ?? null) !== 'deleted');",
"if (!isset($_SERVER['HTTP_AUTHORIZATION'])) { throw new UnauthorizedException('missing token'); }",
"$stmt = $pdo->prepare('SELECT id, email FROM users WHERE id = :id'); $stmt->execute(['id' => $id]);",
"echo json_encode(['ok' => true, 'items' => $items], JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES);",
"namespace App\\Http\\Controllers; use Illuminate\\Http\\Request;",
"foreach ($groups as $key => $group) { $totals[$key] = array_sum(array_column($group, 'amount')); }",
]);

addNav('ts',`export function groupBy<T, K extends string>(items: T[], keyOf: (item: T) => K): Record<K, T[]> {
  const groups = {} as Record<K, T[]>;
  for (const item of items) {
    const key = keyOf(item);
    (groups[key] ??= []).push(item);
  }
  return groups;
}`);
addNav('ts',`app.get('/api/charts/:id', async (ctx) => {
  const chart = await repo.findById(ctx.params.id);
  if (!chart) {
    return ctx.json({ error: 'not found' }, 404);
  }
  return ctx.json({ chart, cached: false });
});`);
addNav('ts',`const useDebounced = <T,>(value: T, delay = 250): T => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
};`);
addNav('bash',`#!/usr/bin/env bash
set -euo pipefail
for pkg in packages/*/; do
  name=$(jq -r .name "$pkg/package.json")
  pnpm --filter "$name" build || echo "failed: $name" >&2
done`);
addNav('json',`{
  "name": "@acme/date-utils",
  "version": "2.4.1",
  "exports": {
    ".": { "import": "./dist/index.js", "types": "./dist/index.d.ts" },
    "./node": { "import": "./dist/index-node.js" }
  }
}`);
addNav('sql',`SELECT u.email, COUNT(c.id) AS charts, MAX(c.created_at) AS last_seen
FROM users u
LEFT JOIN charts c ON c.user_id = u.id
WHERE u.plan IN ('pro', 'team') AND c.deleted_at IS NULL
GROUP BY u.email
HAVING COUNT(c.id) > 5
ORDER BY last_seen DESC;`);
addNav('yaml',`services:
  api:
    build: ./apps/agents-api
    ports: ["3000:3000"]
    environment:
      DATABASE_URL: postgres://app:app@db:5432/app
    depends_on: [db, redis]`);
addNav('md',`## Release checklist
- [ ] bump version in package.json
- [ ] run \`pnpm changeset version\`
- [x] typecheck + lint green
- [ ] tag: git tag v2.4.1 && git push --tags`);
addNav('css',`.card {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.5rem 1rem;
  padding: 1rem;
}
.card:hover .actions { opacity: 1; }
@media (max-width: 600px) { .card { grid-template-columns: 1fr; } }`);
addNav('py',`def load_rows(path: Path) -> list[dict[str, str]]:
    with path.open(encoding="utf-8") as fh:
        reader = csv.DictReader(fh)
        return [row for row in reader if row.get("status") != "deleted"]


if __name__ == "__main__":
    print(len(load_rows(Path(sys.argv[1]))))`);
addNav('go',`func (s *Server) handleGet(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	chart, err := s.store.Get(r.Context(), id)
	if err != nil {
		http.Error(w, err.Error(), http.StatusNotFound)
		return
	}
	json.NewEncoder(w).Encode(chart)
}`);
addNav('rs',`pub fn parse(input: &str) -> Result<Config, ParseError> {
    let mut config = Config::default();
    for (line_no, line) in input.lines().enumerate() {
        let Some((key, value)) = line.split_once('=') else {
            return Err(ParseError::Malformed { line: line_no + 1 });
        };
        config.set(key.trim(), value.trim())?;
    }
    Ok(config)
}`);
addNav('php',`public function store(Request $request): JsonResponse
{
    $data = $request->validate([
        'title' => ['required', 'string', 'max:120'],
        'tags' => ['array'],
    ]);
    $chart = Chart::create([...$data, 'user_id' => $request->user()->id]);
    return response()->json($chart, 201);
}`);
