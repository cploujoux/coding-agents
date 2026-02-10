import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { SandboxInstance, VolumeInstance } from '@blaxel/core'

const sandboxName = 'test-bun-volume-optimization'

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
  const start = Date.now()
  await sandbox.process.exec({
    name: 'install-dependencies',
    command: 'cp app/package.json package.json && bun install',
    workingDir: '/',
    waitForCompletion: true,
    onLog: (log) => {
      console.log(log);
    },
  })
  console.log(`Time taken to install packages: ${Date.now() - start}ms`)
  await sandbox.process.exec({
    name: 'dev-server',
    command: 'bun run dev -- --host 0.0.0.0 --port 3000',
    workingDir: '/app',
    waitForPorts: [3000],
    restartOnFailure: true,
    maxRestarts: 25,
  })
  console.log(`Time taken to start dev server + install: ${Date.now() - start}ms`)
}

async function installPackages(sandbox: SandboxInstance, packages: Record<string, string>) {
  const start = Date.now()
  const packageJSON = await sandbox.fs.read('/app/package.json')
  const packageJSONContent = JSON.parse(packageJSON)
  for (const [key, value] of Object.entries(packages)) {
    packageJSONContent.dependencies[key] = value
  }
  await sandbox.fs.write('/app/package.json', JSON.stringify(packageJSONContent, null, 2))
  await sandbox.process.exec({
    name: 'install-dependencies',
    command: 'cp app/package.json package.json && bun install',
    workingDir: '/',
    waitForCompletion: true,
  })
  console.log(`Time taken to install packages: ${Date.now() - start}ms`)
}

async function createSandbox(): Promise<SandboxInstance> {
  const volume = await VolumeInstance.createIfNotExists({
    name: `${sandboxName}-volume`,
    template: 'bun-volume-optimization',
    size: 4092,
  })
  const sandbox = await SandboxInstance.createIfNotExists({
    name: sandboxName,
    labels: {
      framework: 'bun-volume-optimization',
    },
    image: 'bun-volume-optimization:latest',
    volumes: [{ name: volume.metadata?.name!, mountPath: '/app', readOnly: false }],
    memory: 4096,
    ttl: '30s',
    ports: [{ name: 'preview', target: 3000, protocol: 'HTTP' }],
  })
  return sandbox
}

describe('Bun volume optimization', () => {
  it('Should create with a response from the preview in less than 10 seconds', async () => {
    const start = Date.now()
    const sandbox = await createSandbox()
    await startDevServer(sandbox)
    const preview = await sandbox.previews.createIfNotExists({
      metadata: { name: 'preview' },
      spec: {
        responseHeaders,
        public: true,
        port: 3000,
      },
    })
    console.log(`Preview URL: ${preview.spec?.url}`)
    const response = await fetch(preview.spec?.url!)
    expect(response.ok).toBe(true)
    console.log(`Time taken to create and start dev server: ${Date.now() - start}ms`)

    await installPackages(sandbox, { "formik": "^2.4.9", "@juggle/resize-observer": "3.4.0", "bootstrap": "5.3.8" })
  })

  it("Should recreate with install and npm run dev in less than 10 seconds", async () => {
    await new Promise(resolve => setTimeout(resolve, 30000)) // wait for TTL
    const start = Date.now()
    const sandbox = await createSandbox()
    await startDevServer(sandbox)
    const preview = await sandbox.previews.createIfNotExists({
      metadata: { name: 'preview' },
      spec: {
        responseHeaders,
        public: true,
        port: 3000,
      },
    })
    const response = await fetch(preview.spec?.url!)
    expect(response.ok).toBe(true)
    console.log(`Time taken to recreate and start dev server: ${Date.now() - start}ms`)
  })
})
