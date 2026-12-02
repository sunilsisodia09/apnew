
import { NextResponse } from "next/server";
import { z } from "zod";
import mongoose from "mongoose";

import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { CATEGORIES } from "@/lib/categories";
import News from "@/models/News";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  title: z.string().trim().min(5).max(180),
  summary: z.string().trim().min(10).max(350),
  content: z.string().trim().min(20),
  category: z.string(),
  coverImage: z.string().url().or(z.literal("")),
  coverImagePublicId: z.string().max(300).optional(),
  videoUrl: z.string().url().or(z.literal("")),
  author: z.string().trim().max(100).default("न्यूज़ डेस्क"),
  status: z.enum(["draft", "published"]),
  isBreaking: z.boolean().default(false),
});

function createShortSlug(title: string) {
  const words = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) {
    return `news-${Date.now().toString(36)}`;
  }

  return words.slice(0, 5).join("-");
}

async function getUniqueSlug(title: string, excludeId?: string) {
  const baseSlug = createShortSlug(title);
  let slug = baseSlug;
  let suffix = 2;

  while (
    await (News as any).exists({
      slug,
      ...(excludeId
        ? { _id: { $ne: excludeId } }
        : {}),
    })
  ) {
    slug = `${baseSlug}-${suffix++}`;
  }

  return slug;
}

// PATCH: Update news
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();

    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { error: "गलत खबर ID" },
        { status: 400 }
      );
    }

    const result = schema.safeParse(await request.json());

    if (!result.success) {
      return NextResponse.json(
        { error: "कृपया सभी आवश्यक फ़ील्ड जाँचें।" },
        { status: 400 }
      );
    }

    const body = result.data;

    if (!CATEGORIES.some((c) => c.slug === body.category)) {
      return NextResponse.json(
        { error: "गलत न्यूज़ कैटेगरी" },
        { status: 400 }
      );
    }

    await connectDB();

    const old = await (News as any).findById(id);

    if (!old) {
      return NextResponse.json(
        { error: "खबर नहीं मिली" },
        { status: 404 }
      );
    }

    let slug = old.slug;

    if (body.title !== old.title) {
      slug = await getUniqueSlug(body.title, id);
    }

    const publishedAt =
      body.status === "published"
        ? old.publishedAt || new Date()
        : null;

    Object.assign(old, body, {
      slug,
      publishedAt,
    });

    await old.save();

    return NextResponse.json({
      success: true,
      message: "खबर अपडेट हो गई।",
      news: old,
    });
  } catch (error: any) {
    console.error("Admin News PATCH Error:", error);

    return NextResponse.json(
      {
        error:
          error?.message === "UNAUTHORIZED"
            ? "लॉगिन आवश्यक है"
            : error?.message || "खबर अपडेट नहीं हुई",
      },
      {
        status: error?.message === "UNAUTHORIZED" ? 401 : 500,
      }
    );
  }
}

// DELETE: Delete news
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();

    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { error: "गलत खबर ID" },
        { status: 400 }
      );
    }

    await connectDB();

    const item = await (News as any).findByIdAndDelete(id);

    if (!item) {
      return NextResponse.json(
        { error: "खबर नहीं मिली" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "खबर डिलीट हो गई।",
    });
  } catch (error: any) {
    console.error("Admin News DELETE Error:", error);

    return NextResponse.json(
      {
        error:
          error?.message === "UNAUTHORIZED"
            ? "लॉगिन आवश्यक है"
            : error?.message || "खबर डिलीट नहीं हुई",
      },
      {
        status: error?.message === "UNAUTHORIZED" ? 401 : 500,
      }
    );
  }
}
