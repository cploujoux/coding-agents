import { createOrGetSandbox, Framework, FRAMEWORKS } from "@/lib/sandboxes";
import { SandboxInstance } from "@blaxel/core";
import { NextRequest, NextResponse } from "next/server";

function getName(name: string) {
  // Sanitize name for sandbox
  return name
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 32);
}

// GET - List all sandboxes
export async function GET() {
  try {
    const sandboxesInstances = await SandboxInstance.list();
    const sandboxes = sandboxesInstances
      .filter((sandbox) => sandbox.metadata?.labels?.framework)
      .map((sandbox) => ({
        metadata: {
          name: sandbox.metadata?.name,
          labels: sandbox.metadata?.labels,
        },
        status: sandbox.status,
      }));
    return NextResponse.json({ sandboxes });
  } catch (error) {
    console.error("Error listing sandboxes:", error);
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}

// POST - Create a new sandbox
export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    const { name, framework } = data;

    if (!name) {
      return NextResponse.json(
        { error: "Project name is required" },
        { status: 400 }
      );
    }

    // Validate framework
    const fw = (framework || "nextjs") as Framework;
    if (!(fw in FRAMEWORKS)) {
      return NextResponse.json(
        { error: "Invalid framework" },
        { status: 400 }
      );
    }

    const sandboxName = getName(name);
    const sandboxCreated = await createOrGetSandbox({
      sandboxName,
      framework: fw,
    });

    return NextResponse.json({
      sandbox: sandboxCreated,
      sandboxName,
    });
  } catch (error) {
    console.error("Error creating sandbox:", error);
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 }
    );
  }
}

