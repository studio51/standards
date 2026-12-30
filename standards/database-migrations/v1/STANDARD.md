# Studio51 Solutions Database Migrations Standard · v1

> What may change a database while a release goes out, and what waits until the
> release is live. Extends the [Common Standard v2](../../common/v2/STANDARD.md),
> which runs migrations as the pre-deploy step. It applies to every repo with a
> database, in any language and wherever it deploys.

## The rule

**A deploy changes the shape of the database, never the data in it, and never
waits for anything slow.**

- **A migration changes the schema only:** tables, columns, indexes and
  constraints. It doesn't fill in, correct, recalculate, move or delete rows, and
  it doesn't queue jobs that do. A small table is no exception: a migration can't
  tell how big its table is in production.
- **A migration is quick.** All of a release's migrations together take under a
  minute on production's data. A schema change that takes longer runs by itself,
  outside the deploy.
- **Data changes once the release is live,** in a backfill that somebody starts.
  The deploy doesn't start it and doesn't wait for it.

Until the last migration is done, the old code runs against a database that is
half changed, and everything in the release waits, fixes included. Where the
database can't roll a schema change back (MySQL), a migration that stops halfway
leaves it that way, and every retry starts from there.

## Changing data

A change that needs its data changed too takes two releases, with the backfill
between them:

1. **The first release adds.** The new column or table goes in empty, and the old
   one stays. The code writes the new one from then on, and works for a row that
   isn't filled in yet.
2. **The backfill runs** once that release is live, and is checked.
3. **The second release tightens.** It adds the `NOT NULL` or the unique index,
   and drops the old column and the code that read it.

A release never assumes that a backfill has run.

```ruby
# good: the deploy adds the column, and a backfill fills it once the release is live
def change
  add_reference :reviews, :collection
end

# bad: the deploy waits for every review there is
def up
  add_reference :reviews, :collection
  execute "UPDATE reviews JOIN collections ON collections.review_id = reviews.id SET ..."
end
```

## Backfills

- **Started on its own,** by a person or a schedule. Never from a migration, the
  pre-deploy step, or the app as it boots.
- **In small batches,** each its own short transaction, so the app keeps working
  beside it.
- **Safe to stop and to run again.** It carries on from where it was and changes
  nothing twice. A deploy or a restart in the middle of it is normal.
- **Says how far it is:** how many rows are done, how many are left, and what went
  wrong.
- **Timed before it runs in full,** on one batch. A heavy one runs in the app's
  quiet hours.
- **Written down with the release:** what to run, when, and how long it takes, so
  that it isn't forgotten.
- It is ordinary code with tests, kept with the app's other tasks or jobs, and
  removed once it has run everywhere.

## Slow schema changes

An index or a changed column on a big table can take as long as a backfill. Time
it on a table the size of production's. When it takes too long for a deploy:

1. Run it by itself before the release that needs it, in a way that doesn't lock
   the table: `CREATE INDEX CONCURRENTLY` in PostgreSQL, `ALGORITHM=INPLACE,
   LOCK=NONE` in MySQL, or a tool such as gh-ost.
2. Ship a migration that makes the same change only where it is missing
   (`if_not_exists: true`). In production it has nothing to do, and development
   and CI still get it.

## Before a release

- [ ] Every new migration changes the schema only
- [ ] Together they take under a minute on production's data
- [ ] The code works before any backfill has run
- [ ] Each backfill is written down with the release

A migration that has shipped is never edited. One that changes data and hasn't
shipped yet has that part taken out and made a backfill first.
