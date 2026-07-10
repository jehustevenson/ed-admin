import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { STATUSES, PRIORITIES } from "@/lib/constants";
import { sendResolvedEmail } from "@/lib/mail";

// GET /api/requests/[id] — admin only
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const request = await prisma.request.findUnique({
    where: { id: params.id },
    include: { attachments: true },
  });
  if (!request) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ request });
}

// PATCH /api/requests/[id] — admin only. Update status / priority.
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const data: Record<string, string> = {};

  if (typeof body.status === "string") {
    if (!(STATUSES as readonly string[]).includes(body.status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    data.status = body.status;
  }
  if (typeof body.priority === "string") {
    if (!(PRIORITIES as readonly string[]).includes(body.priority)) {
      return NextResponse.json({ error: "Invalid priority" }, { status: 400 });
    }
    data.priority = body.priority;
  }

  const resolutionNote =
    typeof body.resolutionNote === "string" ? body.resolutionNote.trim() : undefined;

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });
  }

  // Look up the prior state so we can detect a transition into "Resolved".
  const before = await prisma.request.findUnique({ where: { id: params.id } });
  if (!before) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await prisma.request.update({
    where: { id: params.id },
    data,
    include: { attachments: true },
  });

  // Fire the email only when status transitions INTO "Resolved" — not on every PATCH.
  let emailResult: { ok: boolean; skipped?: boolean; error?: string } | undefined;
  if (
    data.status === "Resolved" &&
    before.status !== "Resolved" &&
    updated.requesterEmail
  ) {
    emailResult = await sendResolvedEmail({
      to: updated.requesterEmail,
      requesterName: updated.requesterName,
      requestType: updated.requestType,
      requestId: updated.id,
      resolutionNote,
    });
  }

  return NextResponse.json({ request: updated, email: emailResult });
}
