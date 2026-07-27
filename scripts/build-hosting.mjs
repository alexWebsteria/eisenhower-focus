import { cp, mkdir, rm } from 'node:fs/promises'
import { resolve } from 'node:path'

const root = process.cwd()
const serverDirectory = resolve(root, 'dist/server')

await rm(serverDirectory, { recursive: true, force: true })
await mkdir(serverDirectory, { recursive: true })
await cp(resolve(root, 'worker/index.js'), resolve(serverDirectory, 'index.js'))
