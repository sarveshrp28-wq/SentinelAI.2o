import { spawn } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import http from 'node:http'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')
const viteBin = resolve(here, 'node_modules', 'vite', 'bin', 'vite.js')
const backendPort = process.env.PORT || '5000'
const healthUrl = `http://127.0.0.1:${backendPort}/api/dashboard/health`

const children = []

function startProcess(name, command, args, cwd) {
  const child = spawn(command, args, { cwd, stdio: 'inherit' })
  children.push(child)
  child.on('exit', (code) => {
    if (code && code !== 0) console.error(`[safe-link-sentinel] ${name} exited with code ${code}`)
  })
  return child
}

function checkBackend() {
  return new Promise((resolveCheck) => {
    const request = http.get(healthUrl, (res) => {
      res.resume()
      resolveCheck(res.statusCode === 200)
    })
    request.setTimeout(1000, () => {
      request.destroy()
      resolveCheck(false)
    })
    request.on('error', () => resolveCheck(false))
  })
}

async function waitForBackend() {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (await checkBackend()) return true
    await new Promise((done) => setTimeout(done, 500))
  }
  return false
}

function shutdown() {
  for (const child of children) {
    if (!child.killed) child.kill()
  }
  process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

const backendAlreadyRunning = await checkBackend()

if (backendAlreadyRunning) {
  console.log(`[safe-link-sentinel] Backend already running on port ${backendPort}`)
} else {
  console.log(`[safe-link-sentinel] Starting Flask backend on port ${backendPort}`)
  startProcess('backend', process.env.PYTHON || 'python', ['app.py'], root)
  const ready = await waitForBackend()
  if (!ready) {
    console.error(`[safe-link-sentinel] Backend did not become ready on port ${backendPort}. Scans will fail until it is running.`)
  }
}

const viteArgs = ['--host', '0.0.0.0']
if (process.env.VITE_PORT) viteArgs.push('--port', process.env.VITE_PORT)

startProcess('frontend', process.execPath, [viteBin, ...viteArgs], here)
