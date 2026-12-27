import React, { useEffect, useState } from "react";
import { AlertTriangle, Bell, Info, Newspaper, Search } from "lucide-react";
import { apiRequest, formatDate } from "../lib/api";
import { Button } from "../components/Button";
import { Card, CardBody, Section, SectionTitle } from "../components/UI";
import { ModalDialog } from "../components/ModalDialog";
import { StatusBadge } from "../components/StatusBadge";
import type { NewsArticle } from "../types";

const CATEGORIES = [
  { value: "", label: "All News" },
  { value: "announcement", label: "Announcements" },
  { value: "update", label: "Updates" },
  { value: "emergency", label: "Emergency" },
  { value: "general", label: "General" },
];

export const NewsPage: React.FC = () => {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<NewsArticle | null>(null);
  const [email, setEmail] = useState("");
  const [subMsg, setSubMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (search.trim()) params.set("search", search.trim());
    apiRequest<{ articles: NewsArticle[] }>(`/api/news?${params.toString()}`)
      .then((res) => setArticles(res.articles))
      .catch(() => setArticles([]))
      .finally(() => setLoading(false));
  }, [category, search]);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubMsg(null);
    try {
      const res = await apiRequest<{ message: string }>("/api/newsletter", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setSubMsg({ type: "ok", text: res.message });
      setEmail("");
    } catch (err) {
      setSubMsg({ type: "err", text: err instanceof Error ? err.message : "Subscription failed." });
    }
  };

  const renderIcon = (cat: string) => {
    switch (cat) {
      case "announcement":
        return <Bell className="w-4 h-4 mr-1.5" />;
      case "emergency":
        return <AlertTriangle className="w-4 h-4 mr-1.5" />;
      case "update":
        return <Info className="w-4 h-4 mr-1.5" />;
      default:
        return <Newspaper className="w-4 h-4 mr-1.5" />;
    }
  };

  return (
    <main>
      <section
        className="relative pt-32 pb-20 bg-cover bg-center"
        style={{
          backgroundImage:
            "linear-gradient(to bottom, rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.7)), url(https://images.pexels.com/photos/518543/pexels-photo-518543.jpeg)",
        }}
      >
        <div className="container-custom relative z-10 text-white">
          <div className="max-w-3xl">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">Village News &amp; Updates</h1>
            <p className="text-xl text-gray-200">
              Stay informed about announcements, road updates, community milestones, and weather advisories.
            </p>
          </div>
        </div>
      </section>

      <Section bgColor="bg-gray-50">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-8">
          <SectionTitle
            title="Latest News"
            subtitle="Keep up with village announcements and official bulletins."
            center={false}
            className="mb-0"
          />
          <search className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <label htmlFor="news-search" className="visually-hidden">Search news</label>
              <input
                id="news-search"
                type="search"
                placeholder="Search articles…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-input pl-9 min-w-[200px]"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c.value || "all"}
                  type="button"
                  onClick={() => setCategory(c.value)}
                  className={`px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
                    category === c.value
                      ? "bg-primary-500 text-white"
                      : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-200"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </search>
        </div>

        {loading ? (
          <div className="py-16 text-center text-gray-500">Loading news…</div>
        ) : (
          <div className="space-y-6">
            {articles.map((art) => (
              <Card
                key={art.id}
                className={`overflow-hidden ${art.isActiveAlert ? "ring-2 ring-red-400" : ""}`}
              >
                <CardBody className="p-6">
                  <div className="md:flex gap-6">
                    {art.image && (
                      <div className="md:w-1/3 mb-4 md:mb-0 shrink-0">
                        <img
                          src={art.image}
                          alt={art.title}
                          className="w-full h-48 md:h-full object-cover rounded-lg"
                        />
                      </div>
                    )}
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                          <span className="inline-flex items-center">
                            {renderIcon(art.category)}
                            <StatusBadge value={art.category} />
                          </span>
                          {art.isActiveAlert && (
                            <span className="bg-red-600 text-white px-2.5 py-0.5 rounded-full text-xs font-semibold">
                              Active Site Alert
                            </span>
                          )}
                          <span className="text-gray-300">•</span>
                          <time className="text-sm text-gray-500">{formatDate(art.publishedDate)}</time>
                          <span className="text-gray-300">•</span>
                          <span className="text-xs text-gray-500">{art.authorName}</span>
                        </div>
                        <h3 className="text-2xl font-semibold text-gray-900 mb-2">{art.title}</h3>
                        <p className="text-gray-600 text-sm mb-4">{art.summary}</p>
                      </div>
                      <div>
                        <Button variant="outline" size="sm" onClick={() => setSelected(art)}>
                          Read Full Article
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </Section>

      <Section bgColor="bg-white">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-3">Stay Updated</h2>
          <p className="text-gray-600 mb-6">
            Subscribe to our newsletter to receive village announcements and seasonal event guides.
          </p>
          <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3">
            <label htmlFor="news-sub-email" className="visually-hidden">Email address</label>
            <input
              id="news-sub-email"
              type="email"
              required
              autoComplete="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-input flex-grow"
            />
            <Button type="submit">Subscribe</Button>
          </form>
          {subMsg && (
            <p role="status" className={`mt-3 text-sm ${subMsg.type === "ok" ? "text-primary-700" : "text-red-600"}`}>
              {subMsg.text}
            </p>
          )}
        </div>
      </Section>

      <ModalDialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || ""}
        wide
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500">
              <StatusBadge value={selected.category} />
              <time>{formatDate(selected.publishedDate)}</time>
              <span>By {selected.authorName}</span>
            </div>
            {selected.image && (
              <img src={selected.image} alt={selected.title} className="w-full h-72 object-cover rounded-lg" />
            )}
            <p className="text-gray-700 leading-relaxed whitespace-pre-line">{selected.content}</p>
          </div>
        )}
      </ModalDialog>
    </main>
  );
};
