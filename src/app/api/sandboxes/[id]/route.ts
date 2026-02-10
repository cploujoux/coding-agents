import { createOrGetSandbox, Framework, getFrameworkFromSandbox, FRAMEWORKS, configureExpo, configureBunVolumeOptimization } from "@/lib/sandboxes";
import { SandboxInstance } from "@blaxel/core";
import { NextRequest, NextResponse } from "next/server";

// GET - Get a single sandbox by name
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: "Invalid project name" }, { status: 400 });
    }

    // Get sandbox instance
    const sandboxInstance = await SandboxInstance.get(id);
    const framework = getFrameworkFromSandbox(sandboxInstance) || "nextjs";
    const config = FRAMEWORKS[framework];

    // CORS headers for preview
    const responseHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS, PATCH",
      "Access-Control-Allow-Headers":
        "Content-Type, Authorization, X-Requested-With, X-Blaxel-Workspace, X-Blaxel-Preview-Token, X-Blaxel-Authorization",
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Expose-Headers": "Content-Length, X-Request-Id",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin",
    };

    console.log("Framework:", framework);
    // Run preview creation and session creation in parallel
    const [preview, session, configurePromise] = await Promise.all([
      sandboxInstance.previews.createIfNotExists({
        metadata: { name: "preview" },
        spec: {
          port: config.port,
          public: true,
          responseHeaders,
        },
      }),
      sandboxInstance.sessions.createIfExpired({
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24),
        responseHeaders,
      }),
      (async () => {
        try {
          if (framework === "bun-volume-optimization") {
            console.log("Configuring bun-volume-optimization");
            const result = await configureBunVolumeOptimization(sandboxInstance)
            console.log("Configure result:", result);
          }
        } catch (error) {
          console.error("Error configuring framework:", error);
        }
        return null;
      })(),
    ]);

    console.log("Configuring framework:", framework);
    // Run token creation and framework configuration in parallel
    const configurePromises: Promise<unknown>[] = [
      preview.tokens.create(new Date(Date.now() + 1000 * 60 * 60 * 24)),
    ];
    if (framework === "expo" && preview.spec?.url) {
      configurePromises.push(configureExpo(sandboxInstance, preview.spec.url));
    }

    const [token] = await Promise.all(configurePromises);

    return NextResponse.json({
      metadata: sandboxInstance.metadata,
      status: sandboxInstance.status,
      session: session,
      preview_url: `${preview.spec?.url}?bl_preview_token=${(token as { value: string }).value}`,
      framework: framework,
      config: config,
    });
  } catch (error) {
    console.error("Error getting sandbox:", error);
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}

// DELETE - Delete a sandbox by name
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: "Invalid project name" }, { status: 400 });
    }

    await SandboxInstance.delete(id);

    return NextResponse.json({
      success: true,
      message: "Project deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting project:", error);
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}

