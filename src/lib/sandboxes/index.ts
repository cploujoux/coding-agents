import { SandboxInstance, VolumeInstance } from "@blaxel/core";

export type Framework = "astro" | "nextjs" | "vite" | "expo" | "bun-volume-optimization";

export interface FrameworkConfig {
  name: string;
  displayName: string;
  description: string;
  icon: string;
  port: number;
  image: string;
  devCommand: string;
  workingDir: string;
  memory: number;
  env?: { name: string; value: string }[];
}

export const FRAMEWORKS: Record<Framework, FrameworkConfig> = {
  astro: {
    name: "astro",
    displayName: "Astro",
    description: "The web framework for content-driven websites",
    icon: "🚀",
    port: 4321,
    image: "astro-template:latest",
    devCommand: "bun run dev",
    workingDir: "/app",
    memory: 8192,
  },
  nextjs: {
    name: "nextjs",
    displayName: "Next.js",
    description: "The React framework for production",
    icon: "▲",
    port: 3000,
    image: "nextjs-template:latest",
    devCommand: "npm run dev -- --port 3000",
    workingDir: "/app",
    memory: 8192,
  },
  vite: {
    name: "vite",
    displayName: "Vite",
    description: "Next generation frontend tooling",
    icon: "⚡",
    port: 5173,
    image: "vite-template:latest",
    devCommand: "bun run dev",
    workingDir: "/app",
    memory: 8192,
  },
  expo: {
    name: "expo",
    displayName: "Expo",
    description: "Build native apps with React",
    icon: "📱",
    port: 8081,
    image: "expo-template:latest",
    devCommand: "npx expo start --web --port 8081 --scheme exp",
    workingDir: "/app",
    memory: 8192,
  },
  'bun-volume-optimization': {
    name: "bun-volume-optimization",
    displayName: "Bun Volume Optimization",
    description: "Build websites with Bun and volume optimization",
    icon: "🌐",
    port: 3000,
    image: "bun-volume-optimization:latest",
    devCommand: "bun run dev -- --host 0.0.0.0 --port 3000",
    workingDir: "/app",
    memory: 8192,
  },
};

export async function createOrGetSandbox({
  sandboxName,
  framework,
}: {
  sandboxName: string;
  framework: Framework;
}) {
  const config = FRAMEWORKS[framework];
  let volume = null;
  if (framework === "bun-volume-optimization") {
    volume = await VolumeInstance.createIfNotExists({
      name: `${sandboxName}-volume`,
      template: "bun-volume-optimization",
      size: 4092,
    })
  }
  const sandboxModel = {
    metadata: {
      name: sandboxName,
      labels: {
        framework: framework,
      },
    },
    spec: {
      ...(volume && { volumes: [{ name: volume.metadata?.name!, mountPath: "/app", readOnly: false }] }),
      runtime: {
        image: config.image,
        memory: config.memory,
        ...(config.env && { env: config.env }),
        ports: [
          {
            name: "sandbox-api",
            target: 8080,
            protocol: "HTTP",
          },
          {
            name: "preview",
            target: config.port,
            protocol: "HTTP",
          },
        ],
      },
    },
  };

  const sandbox = await SandboxInstance.createIfNotExists(sandboxModel);
  return sandbox;
}

export function getFrameworkFromSandbox(
  sandbox: SandboxInstance
): Framework | null {
  const labels = sandbox.metadata?.labels;
  if (labels && typeof labels === "object" && "framework" in labels) {
    const fw = labels.framework as string;
    if (fw in FRAMEWORKS) {
      return fw as Framework;
    }
  }
  return null;
}

export async function addRouterOriginToAppJson(sandbox: SandboxInstance, previewUrl: string) {
  const appJsonPath = "/app/app.json";

  try {
    // Read the current app.json file
    const appJsonContent = await sandbox.fs.read(appJsonPath);

    // Parse the JSON
    const appJson = JSON.parse(appJsonContent);

    // Add the router origin configuration
    appJson.expo = {
      ...appJson.expo,
      extra: {
        ...(appJson.expo.extra || {}),
        router: {
          ...(appJson.expo.extra?.router || {}),
          origin: previewUrl,
        },
      },
    };

    // Write the updated app.json back to the file
    await sandbox.fs.write(appJsonPath, JSON.stringify(appJson, null, 2));
    console.log(`Configured Expo router origin: ${previewUrl}`);
  } catch (error) {
    console.error(`Failed to update app.json: ${error}`);
    throw error;
  }
}

export async function configureExpoProxyUrl(sandbox: SandboxInstance, previewUrl: string) {
  const baseUrl = previewUrl.replace(/\/$/, ''); // Remove trailing slash if present

  // Check if the .env file already has the correct proxy URL
  let envContent = '';
  try {
    envContent = await sandbox.fs.read('/app/.env');
  } catch {
    // File doesn't exist yet, that's fine
  }

  const expectedEnvLine = `EXPO_PACKAGER_PROXY_URL=${baseUrl}`;

  if (envContent.includes(expectedEnvLine)) {
    console.log("Expo proxy URL already configured correctly, skipping...");
    return false; // No changes made
  }

  // Remove any existing EXPO_PACKAGER_PROXY_URL line and add the new one
  const lines = envContent.split('\n').filter(line => !line.startsWith('EXPO_PACKAGER_PROXY_URL='));
  lines.push(expectedEnvLine);

  await sandbox.fs.write('/app/.env', lines.join('\n'));
  console.log(`Configured Expo to use proxy URL: ${baseUrl}`);
  return true; // Changes were made
}

export async function restartDevServer(sandbox: SandboxInstance) {
  const config = FRAMEWORKS.expo;

  try {
    // Kill the existing dev server
    console.log("Stopping existing dev server...");
    await sandbox.process.kill("dev-server");
  } catch {
    // Server might not be running, that's fine
  }

  // Wait a moment for the process to fully stop
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Start a new dev server with the updated environment
  console.log("Starting dev server with updated configuration...");
  await sandbox.process.exec({
    name: "dev-server",
    command: config.devCommand,
    workingDir: config.workingDir,
    waitForPorts: [config.port],
    restartOnFailure: true,
    maxRestarts: 25,
  });
}

export async function configureExpo(sandbox: SandboxInstance, previewUrl: string) {
  await addRouterOriginToAppJson(sandbox, previewUrl);
  const proxyUrlChanged = await configureExpoProxyUrl(sandbox, previewUrl);

  // Restart dev server if the proxy URL was changed
  if (proxyUrlChanged) {
    await restartDevServer(sandbox);
  }
}

export async function configureBunVolumeOptimization(sandbox: SandboxInstance) {
  try {
    // Kill the existing dev server
    console.log("Stopping existing dev server...");
    await sandbox.process.kill("dev-server");
  } catch {
    // Server might not be running, that's fine
  }
  await new Promise(resolve => setTimeout(resolve, 50));


  const config = FRAMEWORKS['bun-volume-optimization'];
  console.log("Starting dev server with updated configuration...");
  await sandbox.process.exec({
    name: "install-dependencies",
    command: "cp app/package.json package.json && bun install",
    workingDir: "/",
    waitForCompletion: true,
    onLog: (log) => {
      console.log(log);
    },
  })
  await sandbox.process.exec({
    name: "dev-server",
    command: config.devCommand,
    workingDir: config.workingDir,
    waitForPorts: [config.port],
    restartOnFailure: true,
    maxRestarts: 25,
  });
}