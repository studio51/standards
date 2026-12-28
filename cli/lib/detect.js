// Best-effort detection of stack / visibility / existing copyright year from the
// target directory. All detection is advisory; the user confirms before writing.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { execSync } from 'node:child_process';

function has(dir, name) {
  return existsSync(join(dir, name));
}

function anyFileMatches(dir, ext) {
  try {
    return readdirSync(dir).some((f) => f.endsWith(ext));
  } catch {
    return false;
  }
}

export function detectStack(dir) {
  // Order matters: most specific first.

  // Swift / Apple apps: an Xcode project or workspace, a Swift Package, or any
  // .swift source at the root is definitional.
  if (
    anyFileMatches(dir, '.xcodeproj') ||
    anyFileMatches(dir, '.xcworkspace') ||
    has(dir, 'Package.swift') ||
    anyFileMatches(dir, '.swift')
  )
    return 'swift';

  // Go services: go.mod is definitional, and wins over a package.json beside it
  // (a Go service with a JavaScript dashboard in an npm workspace is a Go repo).
  if (has(dir, 'go.mod')) return 'go';

  // Rails apps: config/application.rb is definitional. Hotwire if Stimulus
  // controllers, Vite, or importmap are present (JS tooling is the maintainer's
  // choice, so any of the three counts).
  if (has(dir, 'config/application.rb')) {
    if (
      has(dir, join('app', 'javascript', 'controllers')) ||
      has(dir, 'config/vite.json') ||
      has(dir, 'config/importmap.rb')
    )
      return 'rails-hotwire';
    return 'rails';
  }

  // Ruby gem / library: a gemspec, or a bundler/Rake project that isn't a Rails app.
  if (anyFileMatches(dir, '.gemspec') || has(dir, 'Gemfile') || has(dir, 'Rakefile'))
    return 'ruby-gem';

  // Python: project metadata, or any .py at the root.
  if (
    has(dir, 'pyproject.toml') ||
    has(dir, 'requirements.txt') ||
    has(dir, 'setup.py') ||
    has(dir, 'Pipfile') ||
    anyFileMatches(dir, '.py')
  )
    return 'python';

  if (has(dir, 'package.json')) {
    try {
      const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
      const deps = { ...pkg.dependencies, ...pkg.devDependencies };
      if (deps.react || deps.next) return 'js-react';
    } catch {
      /* ignore */
    }
    if (anyFileMatches(dir, '.jsx') || anyFileMatches(dir, '.tsx')) return 'js-react';
    if (has(dir, 'tsconfig.json')) return 'typescript';
    // A package with no page of its own is a Node command, server or library.
    if (!has(dir, 'index.html')) return 'js-node';
  }
  if (anyFileMatches(dir, '.jsx') || anyFileMatches(dir, '.tsx')) return 'js-react';
  if (has(dir, 'index.html') || anyFileMatches(dir, '.js')) return 'js-vanilla';
  return null;
}

export function detectDockerAddon(dir) {
  return has(dir, 'Dockerfile') || has(dir, 'compose.yaml') || has(dir, 'docker-compose.yml');
}

// Try to read the earliest copyright year from an existing LICENSE/COPYRIGHT.
export function detectExistingYear(dir) {
  for (const name of ['LICENSE', 'LICENSE.txt', 'LICENSE.md', 'COPYRIGHT']) {
    if (!has(dir, name)) continue;
    try {
      const text = readFileSync(join(dir, name), 'utf8');
      const m = text.match(/(?:Copyright(?:\s*\(c\))?\s*)(\d{4})/i);
      if (m) return m[1];
    } catch {
      /* ignore */
    }
  }
  return null;
}

// The GitHub owner (user or org) the repo's origin remote points at, if any.
export function detectRepoOwner(dir) {
  try {
    const url = execSync('git -C "' + dir + '" remote get-url origin', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
    return /github\.com[:/]([^/]+)\//.exec(url)?.[1] || null;
  } catch {
    return null;
  }
}

// Detect repo name from git remote or directory name.
export function detectRepoName(dir) {
  try {
    const url = execSync('git -C "' + dir + '" remote get-url origin', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim();
    const m = url.match(/([^/:]+?)(?:\.git)?$/);
    if (m) return m[1];
  } catch {
    /* ignore */
  }
  return dir.split('/').filter(Boolean).pop() || 'project';
}
