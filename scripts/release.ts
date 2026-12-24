import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { argv } from 'node:process'
import { fileURLToPath } from 'node:url'

import pkg from '../package.json'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const manifest = resolve(root, 'src-tauri/Cargo.toml')
const lock = resolve(root, 'Cargo.lock')
const toml = readFileSync(manifest, 'utf8')
const crate = toml.match(/^\[package\]\s+name\s*=\s*"([\w-]+)"/m)?.[1]
if (!crate)
  throw new Error('Cannot identify the app crate in src-tauri/Cargo.toml')

// Validate both entries before writing either file. The npm and Cargo names differ.
const entry = new RegExp(`^(name\\s*=\\s*"${crate}"\\s+version\\s*=\\s*")[^"]+"`, 'gm')
const files = [
  { path: manifest, content: toml },
  { path: lock, content: readFileSync(lock, 'utf8') },
]

const changes = files.map(({ path, content }) => {
  if (content.match(entry)?.length !== 1)
    throw new Error(`Expected exactly one version for ${crate} in ${path}`)

  const updated = content.replace(entry, (_, prefix) => `${prefix}${pkg.version}"`)
  return { path, content, updated }
}).filter(({ content, updated }) => content !== updated)

if (argv.includes('--check') && changes.length)
  throw new Error(`Expected ${pkg.version} in ${changes.map(file => file.path).join(', ')}`)

for (const { path, updated } of changes)
  writeFileSync(path, updated)
