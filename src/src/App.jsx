
import React, { useEffect, useState } from "react";
import { supabase } from "./supabase";
import OwnerLogin from "./OwnerLogin";
import OwnerDashboard from "./OwnerDashboard";

export default function App() {
  const [categories, setCategories] = useState([]);
  const [ads, setAds] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [showLogin, setShowLogin] = useState(false);
  const [isOwner, setIsOwner] = useState(false);

  async function checkOwner() {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;

    if (!user) {
      setIsOwner(false);
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    setIsOwner(
      ["owner", "admin"].includes(profile?.role)
    );
  }

  async function loadData() {
    const [catResult, adsResult, settingsResult] =
      await Promise.all([
        supabase.from("categories")
          .select("*")
          .order("sort_order"),

        supabase.from("ads")
          .select("*")
          .eq("status", "published")
          .order("created_at", { ascending: false }),

        supabase.from("app_settings").select("*")
      ]);

    if (!catResult.error) {
      setCategories(catResult.data || []);
    }

    if (!adsResult.error) {
      setAds(adsResult.data || []);
    }

    if (!settingsResult.error) {
      const values = {};
      (settingsResult.data || []).forEach(item => {
        values[item.key] = item.value;
      });
      setSettings(values);
    }

    setLoading(false);
  }

  useEffect(() => {
    checkOwner();
    loadData();

    const channel = supabase
      .channel("live-app-updates")
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "ads"
      }, loadData)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "categories"
      }, loadData)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "app_settings"
      }, loadData)
      .subscribe();

    const { data: authListener } =
      supabase.auth.onAuthStateChange(() => {
        checkOwner();
      });

    return () => {
      supabase.removeChannel(channel);
      authListener.subscription.unsubscribe();
    };
  }, []);

  if (isOwner) {
    return (
      <OwnerDashboard
        onLogout={() => setIsOwner(false)}
      />
    );
  }

  return (
    <main className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">م</div>
          <div>
            <h1>{settings.app_name || "دليل محلة مسير"}</h1>
            <p>دليلك الشامل لكل الخدمات</p>
          </div>
        </div>

        <button
          className="menu-button"
          onClick={() => setShowLogin(true)}
        >
          👑 المالك
        </button>
      </header>

      <section className="hero">
        <span className="hero-label">
          أهلاً بك في محلة مسير
        </span>
        <h2>
          {settings.home_title || "كل ما تبحث عنه في مكان واحد"}
        </h2>
        <p>
          {settings.home_subtitle ||
            "اكتشف المحلات والخدمات والإعلانات والأخبار"}
        </p>
        <input placeholder="ابحث عن محل أو خدمة..." />
      </section>

      <section className="section">
        <div className="section-heading">
          <h2>الأقسام الرئيسية</h2>
          <span>اكتشف الخدمات</span>
        </div>

        {loading ? (
          <p>جاري تحميل الأقسام...</p>
        ) : (
          <div className="categories">
            {categories.map(category => (
              <article className="category" key={category.id}>
                <span>✦</span>
                <strong>{category.name}</strong>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <div className="section-heading">
          <h2>إعلانات مميزة VIP</h2>
          <span>الأفضل لك</span>
        </div>

        <div className="vip-placeholder">
          <span>⭐</span>
          <h3>الإعلانات المميزة</h3>
          <p>تابع أفضل العروض والإعلانات في محلة مسير</p>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <h2>أحدث الإعلانات</h2>
          <span>{ads.length} إعلان</span>
        </div>

        {loading ? (
          <p>جاري تحميل الإعلانات...</p>
        ) : ads.length === 0 ? (
          <p className="empty">لا توجد إعلانات منشورة حاليًا.</p>
        ) : (
          <div className="ads">
            {ads.map(ad => (
              <article className="ad-card" key={ad.id}>
                <span className="ad-badge">إعلان</span>
                <h3>{ad.title}</h3>
                <p>{ad.description}</p>
                {ad.phone && <p>📞 {ad.phone}</p>}
              </article>
            ))}
          </div>
        )}
      </section>

      <footer>
        <strong>دليل محلة مسير</strong>
        <p>دليلك إلى خدمات وأخبار محلة مسير</p>
      </footer>

      {showLogin && (
        <OwnerLogin
          onClose={() => setShowLogin(false)}
          onSuccess={() => {
            setShowLogin(false);
            setIsOwner(true);
          }}
        />
      )}
    </main>
  );
}
