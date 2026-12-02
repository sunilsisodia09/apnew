
import { NextResponse } from "next/server";
import { z } from "zod";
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

async function getUniqueSlug(title: string) {
  const baseSlug = createShortSlug(title);
  let slug = baseSlug;
  let suffix = 2;

  while (await (News as any).exists({ slug })) {
    slug = `${baseSlug}-${suffix++}`;
  }

  return slug;
}

// GET: Admin news list
export async function GET() {
  try {
    await requireAdmin();
    await connectDB();

    const news = await (News as any)
      .find({})
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ news });
  } catch (error: any) {
    console.error("Admin News GET Error:", error);

    return NextResponse.json(
      {
        error:
          error?.message === "UNAUTHORIZED"
            ? "लॉगिन आवश्यक है"
            : "खबरों की सूची प्राप्त नहीं हुई",
      },
      {
        status: error?.message === "UNAUTHORIZED" ? 401 : 500,
      }
    );
  }
}

// POST: Create new news
export async function POST(request: Request) {
  try {
    await requireAdmin();

    await connectDB();

    const json = await request.json();
    const result = schema.safeParse(json);

    if (!result.success) {
      return NextResponse.json(
        {
          error: "कृपया सभी आवश्यक फ़ील्ड सही भरें।",
          details: result.error.flatten(),
        },
        { status: 400 }
      );
    }

    const body = result.data;

    if (!CATEGORIES.some((c) => c.slug === body.category)) {
      return NextResponse.json(
        { error: "गलत न्यूज़ कैटेगरी चुनी गई है।" },
        { status: 400 }
      );
    }

    const slug = await getUniqueSlug(body.title);

    const publishedAt =
      body.status === "published" ? new Date() : null;

    const news = await News.create({
      ...body,
      slug,
      publishedAt,
    });

    return NextResponse.json(
      {
        success: true,
        message:
          body.status === "published"
            ? "खबर सफलतापूर्वक पब्लिश हो गई।"
            : "खबर ड्राफ्ट में सेव हो गई।",
        news,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Admin News POST Error:", error);

    if (error?.message === "UNAUTHORIZED") {
      return NextResponse.json(
        { error: "लॉगिन आवश्यक है। दोबारा लॉगिन करें।" },
        { status: 401 }
      );
    }

    if (error?.name === "ZodError") {
      return NextResponse.json(
        { error: "खबर की जानकारी सही नहीं है।" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error:
          error?.message ||
          "खबर सेव नहीं हुई। MongoDB connection जाँचें।",
      },
      { status: 500 }
    );
  }
}
