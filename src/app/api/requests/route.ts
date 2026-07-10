import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  PRIORITIES,
  REQUEST_TYPES,
  STATUSES,
  MAX_UPLOAD_BYTES,
  MAX_UPLOADS_PER_REQUEST,
} from "@/lib/constants";

// POST /api/requests
// Public endpoint — anyone can submit a new ed-admin request.
// Accepts multipart/form-data so we can take attachments alongside the fields.
export async function POST(req: NextRequest) {
  const contentType = req.headers.get("content-type") || "";

  let requesterName = "";
  let requesterEmail = "";
  let requestType = "";
  let description = "";
  let priority = "Medium";
  const files: File[] = [];

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    requesterName = String(form.get("requesterName") ?? "").trim();
    requesterEmail = String(form.get("requesterEmail") ?? "").trim();
    requestType = String(form.get("requestType") ?? "").trim();
    description = String(form.get("description") ?? "").trim();
    priority = String(form.get("priority") ?? "Medium").trim();

    const rawFiles = form.getAll("attachments");
    for (const f of rawFiles) {
      if (f instanceof File && f.size > 0) files.push(f);
    }
  } else {
    const body = await req.json().catch(() => ({}));
    requesterName = String(body?.requesterName ?? "").trim();
    requesterEmail = String(body?.requesterEmail ?? "").trim();
    requestType = String(body?.requestType ?? "").trim();
    description = String(body?.description ?? "").trim();
    priority = String(body?.priority ?? "Medium").trim();
  }

  // ---- validation ----
  if (!requesterName || !requesterEmail || !requestType || !description) {
    return NextResponse.json(
      { error: "Name, email, request type, and description are required." },
      { status: 400 }
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requesterEmail)) {
    return NextResponse.json({ error: "Invalid email address." }, { status: 400 });
  }
  if (!(REQUEST_TYPES as readonly string[]).includes(requestType)) {
    return NextResponse.json({ error: "Invalid request type." }, { status: 400 });
  }
  if (!(PRIORITIES as readonly string[]).includes(priority)) {
    priority = "Medium";
  }
  if (files.length > MAX_UPLOADS_PER_REQUEST) {
    return NextResponse.json(
      { error: `You can attach up to ${MAX_UPLOADS_PER_REQUEST} files.` },
      { status: 400 }
    );
  }
  for (const f of files) {
    if (f.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: `"${f.name}" exceeds the ${MAX_UPLOAD_BYTES / 1024 / 1024}MB limit.` },
        { status: 400 }
      );
    }
  }

  // ---- save attachments to disk ----
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadsDir, { recursive: true });

  const attachmentsToCreate: {
    filename: string;
    storedName: string;
    mimeType: string;
    size: number;
  }[] = [];

  for (const f of files) {
    const ext = path.extname(f.name) || "";
    const safeExt = ext.replace(/[^A-Za-z0-9.]/g, "").slice(0, 10);
    const storedName = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${safeExt}`;
    const buf = Buffer.from(await f.arrayBuffer());
    await writeFile(path.join(uploadsDir, storedName), buf);
    attachmentsToCreate.push({
      filename: f.name,
      storedName,
      mimeType: f.type || "application/octet-stream",
      size: f.size,
    });
  }

  const created = await prisma.request.create({
    data: {
      requesterName,
      requesterEmail: requesterEmail.toLowerCase(),
      requestType,
      description,
      priority,
      status: "Pending",
      attachments: {
        create: attachmentsToCreate,
      },
    },
    include: { attachments: true },
  });

  return NextResponse.json({ ok: true, request: created }, { status: 201 });
}

// GET /api/requests — admin only. Supports ?status= &type= &q= &page= &pageSize=
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") ?? undefined;
  const type = searchParams.get("type") ?? undefined;
  const q = (searchParams.get("q") ?? "").trim();
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(
    100,
    Math.max(1, parseInt(searchParams.get("pageSize") ?? "25", 10) || 25)
  );

  const where: any = {};
  if (status && (STATUSES as readonly string[]).includes(status)) where.status = status;
  if (type && (REQUEST_TYPES as readonly string[]).includes(type)) where.requestType = type;
  if (q) {
    where.OR = [
      { requesterName: { contains: q } },
      { requesterEmail: { contains: q } },
      { description: { contains: q } },
    ];
  }

  const [items, total, statsByStatus] = await Promise.all([
    prisma.request.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { attachments: true },
    }),
    prisma.request.count({ where }),
    prisma.request.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
  ]);

  const stats = { Pending: 0, "In Progress": 0, Resolved: 0, total: 0 } as Record<
    string,
    number
  >;
  for (const row of statsByStatus) {
    stats[row.status] = row._count._all;
    stats.total += row._count._all;
  }

  return NextResponse.json({
    items,
    total,
    page,
    pageSize,
    stats,
  });
}
