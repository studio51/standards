# Studio51 Solutions App (Go) Standard · v1

> What a Studio51 Solutions **Go** service looks like: HTTP services, workers and
> command-line operators built as one Go binary, deployed on Railway. Extends the
> [Common Standard v2](../../common/v2/STANDARD.md); it never relaxes it.
>
> **Reference implementation:**
> [sensorium](https://github.com/studio51/sensorium), a multi-tenant
> observability platform: one Go binary whose subcommands are its ingest, API,
> worker, probe and status-page services, with a Next.js dashboard beside it.

## When to use this standard

- Reach for **App (Go)** when the repo's primary runtime is Go: an API, an
  ingest pipeline, a worker, or anything that must be fast and cheap to run.
- A Go service with a web dashboard in the same repo stays here; the dashboard
  under `apps/` follows the [App (Next.js) Standard](../../app-nextjs/v2/STANDARD.md)
  inside its own directory.
- A Rails app that calls a Go service stays on the
  [App (Rails) Standard](../../app-rails/v2/STANDARD.md). The repo's primary runtime
  decides.
- The `go` stack (`npx @studio51/create --stack go`) scaffolds the tooling for this
  standard; `--type app` or `--type service` derives `app-go` automatically.

## Inherits

- **Common Standard v2** in full: repository skeleton, Navigation README, docs
  suite, code-documentation rules, agent files, workflow conventions, currency
  policy, and Railway, Cloudflare and R2.
- **Stack conventions** from the scaffolded `AGENTS.md` (`go`).

## Repository skeleton

Everything the Common Standard requires, with these Go-specific expectations:

- **`README.md`** stays minimal and declares `App (Go) Standard v1` in its
  **Navigation**.
- **`docs/`**: `ARCHITECTURE.md` names the services (one per subcommand), the
  data stores, the package layout and the key decisions; `INSTALL.md` the Go
  version (from `go.mod`), local services and dev commands; `USAGE.md` every
  subcommand and every environment variable. Subsystem guides live under
  `docs/<area>/`.
- **`.github/`**: `ci.yml` (gofmt, `go vet`, `go test -race`, and a Docker build),
  `standards.yml`, `dependabot.yml` (`gomod`, `docker`, `github-actions`, and `npm`
  when there is a JavaScript workspace).

## Project layout

```
cmd/<binary>/main.go     the one binary; every service and operator command is a subcommand
internal/<package>/      everything else, one concern per package
internal/migrations/sql/ embedded SQL migrations, applied by a `migrate` subcommand
apps/, packages/         an npm workspace, when the service has a dashboard or browser code
Dockerfile               multi-stage: build a static binary, run it on a small image
.railway/railway.ts      the Railway project, as code
```

- **One binary, many subcommands.** `ingest`, `api`, `worker`, `migrate` and the
  rest are subcommands of the same binary, built once into one image. Railway runs
  each service from that image with its own start command.
- **`internal/` only.** Nothing is exported outside the module unless the repo
  ships a library on purpose.
- **Modules plug in through small hooks** (for example `RegisterAPI(s)`,
  `Jobs(d)`) listed in `main.go`, so adding a feature never means editing another
  feature's code.
- **Configuration comes from the environment**, read in one place per module, and
  documented in `.env.example`.

## Go

- **Latest stable Go**, declared only in `go.mod` (`go 1.x.y`). CI reads it with
  `setup-go`'s `go-version-file`; the Dockerfile builds on `golang:alpine` so it
  never repeats the number.
- **The standard library first:** `net/http` routing with method patterns,
  `log/slog` for structured JSON logs to stdout, `encoding/json/v2` for JSON.
  Reach for a module when it earns its place (a database driver, a protocol), and
  say why in the commit.
- **`context.Context` is the first parameter** of anything that does I/O, and every
  request, query and job honours cancellation.
- **Errors carry their package as context** (`fmt.Errorf("billing: charge: %w", err)`)
  and are compared with `errors.Is` / `errors.As`; sentinel errors are exported
  variables.
- **No global mutable state** beyond what a process genuinely shares (a cache, a
  pool); pass dependencies explicitly in a small struct.
- **Identifiers that cannot be bound** (a database or table name built from data)
  are validated against a strict pattern before they are quoted into SQL, every
  time. Everything else is bound.
- **Concurrency is bounded:** worker pools have a size, queues have a length,
  caches have a limit, and every network call has a timeout.

## Doc comments (godoc)

- Every exported identifier has a doc comment that starts with its name, one
  sentence per line.
- Functions list their parameters after a blank `//` line, then say what they
  return:

  ```go
  // Provision creates a tenant with its own databases and migrates both.
  // It is idempotent: running it again resumes a provisioning that stopped half way.
  //
  //   - ctx: cancels the provisioning.
  //   - slug: the tenant's slug.
  //
  // Returns the active tenant, or an error naming the step that failed.
  ```

- Struct fields and grouped constants take trailing comments. Group related
  members under `// --- Section ---` dividers. `gofmt` removes a trailing blank
  comment line, so Go doc blocks do not end with one.

## HTTP services

- Listen on `$PORT`; answer `GET /healthz` (the process is up) and `GET /readyz`
  (its dependencies answer). Railway's health check uses `/readyz` for services
  with dependencies.
- Set server timeouts (read header, read, write, idle) and shut down gracefully on
  `SIGTERM`, giving in-flight requests time to finish.
- Limit request bodies, decompress safely (cap the decompressed size), and
  rate-limit anything public.
- Log one structured line per request; never log secrets, tokens or personal data.

## Data

- **Migrations are embedded** in the binary and applied by a `migrate` subcommand,
  which Railway runs as the pre-deploy step. A shipped migration is never edited;
  a change is a new file.
- Multi-tenant services keep each tenant's data apart by construction (a database
  per tenant, or a tenant key on every query), and test that one tenant can never
  read another's.

## Testing & CI

- `gofmt -l .` prints nothing, `go vet ./...` is clean and `go test -race ./...`
  passes on every push.
- **Integration tests run against the real databases**, provisioned as service
  containers in CI and as local services in development, behind environment
  variables (`<APP>_TEST_DATABASE_URL`, ...) so a plain `go test` without them
  still runs the unit tests. Each test package uses its own throwaway data, so
  packages run in parallel safely.
- HTTP handlers are tested through `httptest` at the route level, including
  authorisation (who may and may not call it).
- CI builds the Docker image, so a broken Dockerfile never reaches a deploy.

## Deployment, domains & storage

Per the Common Standard, with these Go specifics:

- **Docker:** a multi-stage `Dockerfile` building a static binary
  (`CGO_ENABLED=0 go build -trimpath -ldflags="-s -w"`) onto `alpine` as a non-root
  user, with a `.dockerignore`.
- **Railway as code:** Railway has deprecated per-service `railway.json` for new
  services, so the whole project (services, databases, volumes, variables, regions)
  is described in `.railway/railway.ts`, previewed with `railway config plan` and
  applied with `railway config apply`. Secrets are set with `railway variable set`
  and appear in the file only as `preserve()`. The SDK the file imports is installed
  in `.railway/` on its own, apart from any app workspace.
- **R2:** an S3 client (`minio-go` or the AWS SDK) pointed at the app's own bucket,
  with keys filed in a browsable folder tree as the Common Standard describes.

## Runtime currency policy

- The latest stable Go in `go.mod`; `go get <module>@latest` for dependencies;
  `go.sum` holds the exact versions and Dependabot (`gomod`) keeps them moving.
- Nothing is held back without an issue linked beside the constraint.
