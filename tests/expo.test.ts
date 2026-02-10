import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { SandboxInstance } from '@blaxel/core'

const sandboxName = 'test-expo-sandbox'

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

async function addRouterOriginToAppJson(
  sandbox: SandboxInstance,
  previewUrl: string
) {
  const appJsonPath = '/app/app.json'
  const appJsonContent = await sandbox.fs.read(appJsonPath)
  const appJson = JSON.parse(appJsonContent)

  appJson.expo = {
    ...appJson.expo,
    extra: {
      ...(appJson.expo.extra || {}),
      router: {
        ...(appJson.expo.extra?.router || {}),
        origin: previewUrl,
      },
    },
  }

  await sandbox.fs.write(appJsonPath, JSON.stringify(appJson, null, 2))
}

async function configureExpoProxyUrl(
  sandbox: SandboxInstance,
  previewUrl: string
): Promise<boolean> {
  const baseUrl = previewUrl.replace(/\/$/, '')

  let envContent = ''
  try {
    envContent = await sandbox.fs.read('/app/.env')
  } catch {
    // File doesn't exist
  }

  const expectedEnvLine = `EXPO_PACKAGER_PROXY_URL=${baseUrl}`

  if (envContent.includes(expectedEnvLine)) {
    return false
  }

  const lines = envContent
    .split('\n')
    .filter((line) => !line.startsWith('EXPO_PACKAGER_PROXY_URL='))
  lines.push(expectedEnvLine)

  await sandbox.fs.write('/app/.env', lines.join('\n'))
  return true
}

async function startDevServer(sandbox: SandboxInstance) {
  await sandbox.process.exec({
    name: 'dev-server',
    command: 'npx expo start --web --port 8081 --scheme exp',
    workingDir: '/app',
    waitForPorts: [8081],
    restartOnFailure: true,
    maxRestarts: 25,
  })
}

async function configureExpo(sandbox: SandboxInstance, previewUrl: string) {
  await addRouterOriginToAppJson(sandbox, previewUrl)
  await configureExpoProxyUrl(sandbox, previewUrl)
  await startDevServer(sandbox)
}

describe('Expo Sandbox', () => {
  let sandbox: SandboxInstance
  let webUrl: string
  let expoUrl: string

  beforeAll(async () => {
    sandbox = await SandboxInstance.createIfNotExists({
      name: sandboxName,
      labels: {
        framework: 'expo',
      },
      image: 'expo-template:latest',
      memory: 8192,
      ports: [{ name: 'preview', target: 8081, protocol: 'HTTP' }],
    })

    const preview = await sandbox.previews.createIfNotExists({
      metadata: { name: 'preview' },
      spec: {
        responseHeaders,
        public: false,
        port: 8081,
      },
    })

    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24)
    const token = await preview.tokens.create(expiresAt)

    await configureExpo(sandbox, preview.spec?.url!)

    const processes = await sandbox.process.list()
    if (!processes.find((p) => p.name === 'dev-server')) {
      await sandbox.process.exec({
        name: 'dev-server',
        command: 'npx expo start --web --port 8081 --scheme exp',
        workingDir: '/app',
        waitForPorts: [8081],
        restartOnFailure: true,
        maxRestarts: 25,
      })
    }

    webUrl = `${preview.spec?.url}?bl_preview_token=${token.value}`
    expoUrl = webUrl.replace('https://', 'exp://')

    console.log(`Web Preview URL: ${webUrl}`)
    console.log(`Expo Mobile URL: ${expoUrl}`)
  })

  afterAll(async () => {
    if (sandbox) {
      await SandboxInstance.delete(sandboxName)
    }
  })

  it('should have a valid web preview URL', () => {
    expect(webUrl).toBeDefined()
    expect(webUrl).toContain('bl_preview_token')
  })

  it('should have a valid expo URL', () => {
    expect(expoUrl).toBeDefined()
    expect(expoUrl).toMatch(/^exp:\/\//)
  })

  it('should have dev server running', async () => {
    const processes = await sandbox.process.list()
    const devServer = processes.find((p) => p.name === 'dev-server')
    expect(devServer).toBeDefined()
  })

  it('should respond to HTTP requests', async () => {
    const response = await fetch(webUrl)
    expect(response.ok).toBe(true)
  })
})
