import CategoriesManager from "./CategoriesManager";
import React, { useEffect, useState } from "react";
import { supabase } from "./supabase";
import AdsManager from "./AdsManager";

export default function OwnerDashboard({ onLogout }) {
  const [stats, setStats] = useState({
    ads: 0,
    categories: 0,
    news: 0
  });

  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState("home");

  async function loadStats() {
    setLoading(true);

    const [ads, categories, news] = await Promise.all([
      supabase.from("ads").select("*", { count: "exact", head: true }),
      supabase.from("categories").select("*", { count: "exact", head: true }),
      supabase.from("news").select("*", { count: "exact", head: true })
    ]);

    setStats({
      ads: ads.count ?? 0,
      categories: categories.count ?? 0,
      news: news.count ?? 0
    });

    setLoading(false);
  }

  useEffect(() => {
    loadStats();
  }, []);

  async function logout() {
    await supabase.auth.signOut();
    onLogout();
  }
if (page === "ads") {
  return (
    <AdsManager
      onBack={() => {
        setPage("home");
        loadStats();
      }}
    />
  );
}

if (page === "categories") {
  return (
    <CategoriesManager
      onBack={() => {
        setPage("home");
        loadStats();
      }}
    />
  );
}
  return (
    <main className="owner-dashboard">
      <header className="dashboard-header">
        <div>
          <span className="dashboard-label">لوحة الإدارة الرئيسية</span>
          <h1>مرحبًا بك يا مالك التطبيق 👑</h1>
          <p>إدارة دليل محلة مسير والتحكم في محتواه</p>
        </div>

        <button className="dashboard-exit" onClick={logout}>
          تسجيل الخروج
        </button>
      </header>

      <section className="dashboard-welcome">
        <div>
          <h2>مركز التحكم</h2>
          <p>من هنا تتابع بيانات التطبيق وتدير محتواه.</p>
        </div>
        <div className="crown">♛</div>
      </section>

      <section className="dashboard-stats">
        <article className="stat-card">
          <span>الإعلانات</span>
          <strong>{loading ? "..." : stats.ads}</strong>
          <small>إجمالي الإعلانات المسجلة</small>
        </article>

        <article className="stat-card">
          <span>الأقسام</span>
          <strong>{loading ? "..." : stats.categories}</strong>
          <small>الأقسام الموجودة بالتطبيق</small>
        </article>

        <article className="stat-card">
          <span>الأخبار</span>
          <strong>{loading ? "..." : stats.news}</strong>
          <small>الأخبار المسجلة</small>
        </article>
      </section>

      <section className="dashboard-section">
        <h2>أدوات إدارة التطبيق</h2>

        <div className="dashboard-tools">
          <button
            className="dashboard-tool"
            onClick={() => setPage("ads")}
          >
            📢
            <strong>إدارة الإعلانات</strong>
            <p>إضافة وتعديل وحذف الإعلانات.</p>
            <span>فتح الإدارة ←</span>
          </button>

          <button
            className="dashboard-tool"
            onClick={() => setPage("ads")}
          >
            ⭐
            <strong>إعلانات VIP</strong>
            <p>إدارة الإعلانات المميزة.</p>
            <span>فتح الإدارة ←</span>
          </button>

          <article>
            🗂️
          <button
  className="dashboard-tool"
  onClick={() => setPage("categories")}
>
  🗂️
  <strong>إدارة الأقسام</strong>
  <p>إضافة وتعديل وتنظيم أقسام التطبيق.</p>
  <span>فتح الإدارة ←</span>
</button>

          <article>
            📰
            <strong>إدارة الأخبار</strong>
            <p>مراجعة الأخبار ونشرها.</p>
          </article>

          <article>
            🖼️
            <strong>تصميم الواجهة</strong>
            <p>إعداد صور وعناوين الصفحة الرئيسية.</p>
          </article>

          <article>
            ⚙️
            <strong>إعدادات التطبيق</strong>
            <p>إعدادات الإدارة والتطبيق.</p>
          </article>
        </div>
      </section>

      <button className="dashboard-refresh" onClick={loadStats}>
        تحديث الإحصائيات ↻
      </button>
    </main>
  );
}
