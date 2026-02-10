import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { SandboxInstance } from '@blaxel/core'

const sandboxName = 'test-nextjs-sandbox'

const responseHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS, PATCH',
  'Access-Control-Allow-Headers':
    'Content-Type, Authorization, X-Requested-With, X-Blaxel-Workspace, X-Blaxel-Preview-Token, X-Blaxel-Authorization',
  'Access-Control-Allow-Credentials': 'true',
  'Access-Control-Expose-Headers': 'Content-Length, X-Request-Id',
  'Access-Control-Max-Age': '86400',
  Vary: 'Origin',
}

async function startDevServer(sandbox: SandboxInstance) {
  await sandbox.process.exec({
    name: 'dev-server',
    command: 'npm run dev -- --port 3000',
    workingDir: '/app',
    waitForPorts: [3000],
    restartOnFailure: true,
    maxRestarts: 25,
  })
}

describe('Next.js Sandbox', () => {
  let sandbox: SandboxInstance
  let previewUrl: string

  beforeAll(async () => {
    sandbox = await SandboxInstance.createIfNotExists({
      name: sandboxName,
      labels: {
        framework: 'nextjs',
      },
      image: 'nextjs-template:latest',
      memory: 4096,
      ports: [{ name: 'preview', target: 3000, protocol: 'HTTP' }],
    })

    const preview = await sandbox.previews.createIfNotExists({
      metadata: { name: 'preview' },
      spec: {
        responseHeaders,
        public: false,
        port: 3000,
      },
    })

    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24)
    const token = await preview.tokens.create(expiresAt)

    const processes = await sandbox.process.list()
    if (!processes.find((p) => p.name === 'dev-server')) {
      await startDevServer(sandbox)
    }

    previewUrl = `${preview.spec?.url}?bl_preview_token=${token.value}`
    console.log(`Next.js Preview URL: ${previewUrl}`)
  })

  afterAll(async () => {
    if (sandbox) {
      await SandboxInstance.delete(sandboxName)
    }
  })

  it('should have a valid preview URL', () => {
    expect(previewUrl).toBeDefined()
    expect(previewUrl).toContain('bl_preview_token')
  })

  it('should have dev server running', async () => {
    const processes = await sandbox.process.list()
    const devServer = processes.find((p) => p.name === 'dev-server')
    expect(devServer).toBeDefined()
  })

  it('should respond to HTTP requests', async () => {
    const response = await fetch(previewUrl)
    expect(response.ok).toBe(true)
  })
})
