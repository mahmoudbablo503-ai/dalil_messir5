
import React, { useEffect, useState } from "react";
import { supabase } from "./supabase";

export default function NewsManager({ onBack }) {
  const [news, setNews] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");

  async function loadNews() {
    setLoading(true);

    const { data, error } = await supabase
      .from("news")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage("تعذر تحميل الأخبار: " + error.message);
    } else {
      setNews(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadNews();
  }, []);

  async function saveNews(e) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const payload = {
      title: title.trim(),
      content: content.trim()
    };

    if (!payload.title) {
      setMessage("اكتب عنوان الخبر");
      setSaving(false);
      return;
    }

    const result = editingId
      ? await supabase.from("news").update(payload).eq("id", editingId)
      : await supabase.from("news").insert(payload);

    if (result.error) {
      setMessage("حدث خطأ: " + result.error.message);
    } else {
      setMessage("تم حفظ الخبر بنجاح");
      setTitle("");
      setContent("");
      setEditingId(null);
      await loadNews();
    }

    setSaving(false);
  }

  function editNews(item) {
    setEditingId(item.id);
    setTitle(item.title || "");
    setContent(item.content || "");
  }

  async function deleteNews(id) {
    if (!window.confirm("هل تريد حذف هذا الخبر؟")) return;

    const { error } = await supabase
      .from("news")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage("تعذر حذف الخبر: " + error.message);
    } else {
      setMessage("تم حذف الخبر");
      await loadNews();
    }
  }

  return (
    <main className="ads-manager">
      <header className="ads-manager-header">
        <div>
          <h1>إدارة الأخبار 📰</h1>
          <p>نشر أخبار محلة مسير وإدارتها</p>
        </div>

        <button className="ads-back" onClick={onBack}>
          الرجوع للوحة التحكم
        </button>
      </header>

      <form className="ads-form" onSubmit={saveNews}>
        <h2>{editingId ? "تعديل الخبر" : "إضافة خبر جديد"}</h2>

        <div className="ads-fields">
          <label className="ads-full">
            عنوان الخبر
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              required
            />
          </label>

          <label className="ads-full">
            تفاصيل الخبر
            <textarea
              rows="6"
              value={content}
              onChange={e => setContent(e.target.value)}
            />
          </label>
        </div>

        <button className="ads-save" disabled={saving}>
          {saving ? "جاري الحفظ..." :
            editingId ? "حفظ التعديلات" : "نشر الخبر"}
        </button>

        {editingId && (
          <button type="button" onClick={() => {
            setEditingId(null);
            setTitle("");
            setContent("");
          }}>
            إلغاء التعديل
          </button>
        )}

        {message && <p>{message}</p>}
      </form>

      <section>
        <h2>الأخبار المنشورة</h2>

        {loading ? <p>جاري التحميل...</p> :
          news.length === 0 ? <p>لا توجد أخبار حاليًا.</p> :
          <div className="ads-list">
            {news.map(item => (
              <article className="ads-item" key={item.id}>
                <h3>{item.title}</h3>
                <p>{item.content}</p>

                <div className="ads-item-actions">
                  <button
                    className="ads-edit"
                    onClick={() => editNews(item)}
                  >
                    تعديل
                  </button>

                  <button
                    className="ads-delete"
                    onClick={() => deleteNews(item.id)}
                  >
                    حذف
                  </button>
                </div>
              </article>
            ))}
          </div>
        }
      </section>
    </main>
  );
}
