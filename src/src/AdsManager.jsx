
import React, { useEffect, useState } from "react";
import { supabase } from "./supabase";

export default function AdsManager({ onBack }) {
  const [ads, setAds] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    title: "",
    description: "",
    phone: "",
    price: "",
    category_id: ""
  });

  async function loadData() {
    setLoading(true);

    const [adsResult, categoriesResult] = await Promise.all([
      supabase.from("ads")
        .select("id,title,description,phone,price,created_at")
        .order("created_at", { ascending: false }),

      supabase.from("categories")
        .select("id,name")
        .eq("is_active", true)
        .order("sort_order")
    ]);

    if (adsResult.error) {
      setMessage("خطأ تحميل الإعلانات: " + adsResult.error.message);
    } else {
      setAds(adsResult.data || []);
    }

    if (categoriesResult.error) {
      setMessage("خطأ تحميل الأقسام: " + categoriesResult.error.message);
    } else {
      setCategories(categoriesResult.data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  function updateField(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function resetForm() {
    setForm({
      title: "",
      description: "",
      phone: "",
      price: "",
      category_id: ""
    });
    setEditingId(null);
  }

  async function saveAd(e) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      phone: form.phone.trim(),
      price: form.price === "" ? null : Number(form.price)
    };

    if (!payload.title) {
      setMessage("اكتب عنوان الإعلان أولاً");
      setSaving(false);
      return;
    }

    const result = editingId
      ? await supabase.from("ads").update(payload).eq("id", editingId)
      : await supabase.from("ads").insert(payload);

    if (result.error) {
      setMessage("حدث خطأ: " + result.error.message);
    } else {
      setMessage("تم حفظ الإعلان بنجاح");
      resetForm();
      await loadData();
    }

    setSaving(false);
  }

  function editAd(ad) {
    setEditingId(ad.id);
    setForm({
      title: ad.title || "",
      description: ad.description || "",
      phone: ad.phone || "",
      price: ad.price == null ? "" : String(ad.price),
      category_id: ""
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteAd(id) {
    if (!window.confirm("هل تريد حذف هذا الإعلان؟")) return;

    const { error } = await supabase.from("ads").delete().eq("id", id);

    if (error) {
      setMessage("تعذر حذف الإعلان: " + error.message);
    } else {
      setMessage("تم حذف الإعلان");
      await loadData();
    }
  }

  return (
    <main className="ads-manager">
      <header className="ads-manager-header">
        <div>
          <h1>إدارة الإعلانات 📢</h1>
          <p>إضافة الإعلانات وتعديلها ومراجعتها</p>
        </div>
        <button className="ads-back" onClick={onBack}>
          الرجوع للوحة التحكم
        </button>
      </header>

      <form className="ads-form" onSubmit={saveAd}>
        <h2>{editingId ? "تعديل الإعلان" : "إضافة إعلان جديد"}</h2>

        <div className="ads-fields">
          <label className="ads-full">
            عنوان الإعلان
            <input name="title" value={form.title}
              onChange={updateField} required />
          </label>

          <label className="ads-full">
            وصف الإعلان
            <textarea name="description" value={form.description}
              onChange={updateField} rows="4" />
          </label>

          <label>
            رقم الهاتف
            <input name="phone" value={form.phone}
              onChange={updateField} />
          </label>

          <label>
            السعر
            <input name="price" type="number" min="0"
              value={form.price} onChange={updateField} />
          </label>

          <label className="ads-full">
            القسم
            <select name="category_id" value={form.category_id}
              onChange={updateField}>
              <option value="">اختر القسم</option>
              {categories.map(category => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <button className="ads-save" type="submit" disabled={saving}>
          {saving ? "جاري الحفظ..." :
            editingId ? "حفظ التعديلات" : "نشر الإعلان"}
        </button>

        {editingId && (
          <button type="button" onClick={resetForm}>
            إلغاء التعديل
          </button>
        )}

        {message && <p>{message}</p>}
      </form>

      <section>
        <h2>الإعلانات الموجودة</h2>

        {loading ? <p>جاري التحميل...</p> :
          ads.length === 0 ? <p>لا توجد إعلانات حاليًا.</p> :
          <div className="ads-list">
            {ads.map(ad => (
              <article className="ads-item" key={ad.id}>
                <h3>{ad.title}</h3>
                <p>{ad.description}</p>
                <p>الهاتف: {ad.phone || "غير محدد"}</p>
                <p>السعر: {ad.price ?? "غير محدد"}</p>

                <div className="ads-item-actions">
                  <button className="ads-edit"
                    onClick={() => editAd(ad)}>تعديل</button>
                  <button className="ads-delete"
                    onClick={() => deleteAd(ad.id)}>حذف</button>
                </div>
              </article>
            ))}
          </div>
        }
      </section>
    </main>
  );
}
