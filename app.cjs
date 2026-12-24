// Compatibility launcher for old Node shortcuts. All HTTP and database logic lives in Python.
const {spawnSync} = require('node:child_process')
const {existsSync} = require('node:fs')
const local = process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python'
const python = existsSync(local) ? local : process.platform === 'win32' ? 'python' : 'python3'
const result = spawnSync(python, ['app.py', ...process.argv.slice(2)], {stdio:'inherit', cwd:__dirname})
if (result.error) console.error('Install Python and follow README.md.')
process.exitCode = result.status ?? 1
