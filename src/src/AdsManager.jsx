
import React, { useEffect, useState } from "react";
import { supabase } from "./supabase";

export default function AdsManager({ onBack }) {
  const [ads, setAds] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");

  const emptyForm = {
    title: "",
    category_id: "",
    description: "",
    owner_name: "",
    phone: "",
    whatsapp: "",
    price: "",
    location: "",
    is_vip: false,
    status: "published"
  };

  const [form, setForm] = useState(emptyForm);
  const [images, setImages] = useState([]);

  async function loadData() {
    setLoading(true);

    const [adsResult, categoriesResult] = await Promise.all([
      supabase.from("ads")
        .select("*, ad_images(*)")
        .order("created_at", { ascending: false }),

      supabase.from("categories")
        .select("id, name")
        .order("sort_order")
    ]);

    if (adsResult.error) {
      setMessage("تعذر تحميل الإعلانات: " + adsResult.error.message);
    } else {
      setAds(adsResult.data || []);
    }

    if (!categoriesResult.error) {
      setCategories(categoriesResult.data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  function updateField(key, value) {
    setForm(previous => ({ ...previous, [key]: value }));
  }

  function startEdit(ad) {
    setEditingId(ad.id);
    setForm({
      title: ad.title || "",
      category_id: ad.category_id || "",
      description: ad.description || "",
      owner_name: ad.owner_name || "",
      phone: ad.phone || "",
      whatsapp: ad.whatsapp || "",
      price: ad.price ?? "",
      location: ad.location || "",
      is_vip: !!ad.is_vip,
      status: ad.status || "pending"
    });
    setImages([]);
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
    setImages([]);
    setMessage("");
  }

  async function uploadImages(adId) {
    const uploaded = [];

    for (let i = 0; i < images.length; i++) {
      const file = images[i];
      const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `ads/${adId}/${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("masir-images")
        .upload(path, file, {
          cacheControl: "3600",
          upsert: false
        });

      if (uploadError) {
        throw new Error("تعذر رفع الصورة: " + uploadError.message);
      }

      const { data } = supabase.storage
        .from("masir-images")
        .getPublicUrl(path);

      uploaded.push({
        ad_id: adId,
        image_url: data.publicUrl,
        sort_order: i
      });
    }

    if (uploaded.length) {
      const { error } = await supabase
        .from("ad_images")
        .insert(uploaded);

      if (error) {
        throw new Error("تعذر حفظ روابط الصور: " + error.message);
      }
    }
  }

  async function saveAd(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        throw new Error("انتهت جلسة الدخول. سجل دخولك مرة أخرى.");
      }

      const payload = {
        ...form,
        price: form.price === "" ? null : Number(form.price),
        category_id: form.category_id || null,
        created_by: authData.user.id
      };

      let adId = editingId;

      if (editingId) {
        const { error } = await supabase
          .from("ads")
          .update(payload)
          .eq("id", editingId);

        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("ads")
          .insert(payload)
          .select("id")
          .single();

        if (error) throw error;
        adId = data.id;
      }

      await uploadImages(adId);

      setMessage("تم حفظ الإعلان بنجاح.");
      resetForm();
      await loadData();
    } catch (error) {
      setMessage("حدث خطأ: " + error.message);
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(ad, status) {
    const { error } = await supabase
      .from("ads")
      .update({ status })
      .eq("id", ad.id);

    if (error) {
      setMessage("تعذر تغيير حالة الإعلان: " + error.message);
    } else {
      setMessage("تم تحديث حالة الإعلان.");
      await loadData();
    }
  }

  async function deleteAd(ad) {
    if (!window.confirm(`هل تريد حذف الإعلان "${ad.title}" نهائيًا؟`)) {
      return;
    }

    const { error } = await supabase
      .from("ads")
      .delete()
      .eq("id", ad.id);

    if (error) {
      setMessage("تعذر حذف الإعلان: " + error.message);
    } else {
      setMessage("تم حذف الإعلان.");
      await loadData();
    }
  }

  return (
    <main className="ads-manager">
      <header className="ads-manager-header">
        <button onClick={onBack}>← رجوع للوحة التحكم</button>
        <h1>إدارة الإعلانات 📢</h1>
        <p>إضافة وتعديل ومراجعة إعلانات دليل محلة مسير</p>
      </header>

      <form className="ads-form" onSubmit={saveAd}>
        <h2>{editingId ? "تعديل الإعلان" : "إضافة إعلان جديد"}</h2>

        <label>عنوان الإعلان *</label>
        <input
          required
          value={form.title}
          onChange={e => updateField("title", e.target.value)}
          placeholder="مثال: محل تجاري للبيع"
        />

        <label>القسم</label>
        <select
          value={form.category_id}
          onChange={e => updateField("category_id", e.target.value)}
        >
          <option value="">اختر القسم</option>
          {categories.map(category => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

        <label>اسم صاحب الإعلان أو النشاط</label>
        <input
          value={form.owner_name}
          onChange={e => updateField("owner_name", e.target.value)}
        />

        <label>وصف الإعلان</label>
        <textarea
          rows="4"
          value={form.description}
          onChange={e => updateField("description", e.target.value)}
        />

        <div className="ads-form-grid">
          <div>
            <label>رقم الهاتف</label>
            <input
              value={form.phone}
              onChange={e => updateField("phone", e.target.value)}
            />
          </div>

          <div>
            <label>رقم واتساب</label>
            <input
              value={form.whatsapp}
              onChange={e => updateField("whatsapp", e.target.value)}
            />
          </div>

          <div>
            <label>السعر</label>
            <input
              type="number"
              min="0"
              value={form.price}
              onChange={e => updateField("price", e.target.value)}
            />
          </div>

          <div>
            <label>الموقع</label>
            <input
              value={form.location}
              onChange={e => updateField("location", e.target.value)}
            />
          </div>
        </div>

        <label>صور الإعلان (يمكن اختيار أكثر من 5 صور)</label>
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={e => setImages(Array.from(e.target.files || []))}
        />
        <small>الصور الجديدة ستضاف إلى صور الإعلان الحالية عند التعديل.</small>

        <label>حالة الإعلان</label>
        <select
          value={form.status}
          onChange={e => updateField("status", e.target.value)}
        >
          <option value="published">منشور</option>
          <option value="pending">قيد المراجعة</option>
          <option value="rejected">مرفوض</option>
        </select>

        <label className="vip-check">
          <input
            type="checkbox"
            checked={form.is_vip}
            onChange={e => updateField("is_vip", e.target.checked)}
          />
          إعلان مميز VIP
        </label>

        <div className="ads-form-actions">
          <button disabled={saving} type="submit">
            {saving ? "جاري الحفظ..." : editingId ? "حفظ التعديلات" : "نشر الإعلان"}
          </button>

          {editingId && (
            <button type="button" onClick={resetForm}>
              إلغاء التعديل
            </button>
          )}
        </div>
      </form>

      {message && <p className="ads-message">{message}</p>}

      <section className="ads-list">
        <h2>الإعلانات المسجلة ({ads.length})</h2>

        {loading ? (
          <p>جاري التحميل...</p>
        ) : ads.length === 0 ? (
          <p>لا توجد إعلانات حتى الآن.</p>
        ) : ads.map(ad => (
          <article className="managed-ad" key={ad.id}>
            <div>
              <h3>{ad.title}</h3>
              <p>{ad.owner_name || "بدون اسم نشاط"} · {ad.phone || "بدون هاتف"}</p>
              <span className="managed-status">{ad.status}</span>
              {ad.is_vip && <span className="managed-vip">VIP ⭐</span>}
              <p>{(ad.ad_images || []).length} صورة</p>
            </div>

            <div className="managed-actions">
              <button onClick={() => startEdit(ad)}>تعديل</button>
              <button onClick={() => changeStatus(ad, "published")}>
                نشر
              </button>
              <button onClick={() => changeStatus(ad, "pending")}>
                مراجعة
              </button>
              <button onClick={() => deleteAd(ad)}>
                حذف
              </button>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
