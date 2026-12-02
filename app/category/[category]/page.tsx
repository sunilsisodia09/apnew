
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import News from "@/models/News";
import { CATEGORIES, categoryLabel } from "@/lib/categories";
import NewsCard from "@/components/NewsCard";

export const dynamic = "force-dynamic";

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;

  if (!CATEGORIES.some((c) => c.slug === category)) {
    notFound();
  }

  let news: any[] = [];
  let loadFailed = false;
  try {
    await connectDB();
    news = await (News as any)
      .find({ category, status: "published" })
      .sort({ publishedAt: -1, createdAt: -1 })
      .limit(60)
      .lean();
  } catch (error) {
    loadFailed = true;
    console.error("Category news loading error:", error);
  }

  return (
    <div className="container page-wrap">
      <h1 className="page-title">
        {categoryLabel(category)} की खबरें
      </h1>

      {loadFailed ? (
        <div className="empty-state">खबरें अभी लोड नहीं हो सकीं। कृपया कुछ देर बाद दोबारा प्रयास करें।</div>
      ) : news.length > 0 ? (
        <div className="news-grid">
          {news.map((n: any) => (
            <NewsCard
              key={n._id.toString()}
              news={n}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          इस श्रेणी में अभी कोई खबर प्रकाशित नहीं हुई है।
        </div>
      )}
    </div>
  );
}
