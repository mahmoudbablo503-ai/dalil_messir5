
import React, { useEffect, useState } from "react";
import { supabase } from "./supabase";

export default function CategoriesManager({ onBack }) {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("📁");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");

  async function loadCategories() {
    setLoading(true);

    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error) {
      setMessage("تعذر تحميل الأقسام: " + error.message);
    } else {
      setCategories(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadCategories();
  }, []);

  async function saveCategory(e) {
    e.preventDefault();

    if (!name.trim()) {
      setMessage("اكتب اسم القسم");
      return;
    }

    setSaving(true);
    setMessage("");

    const payload = {
      name: name.trim(),
      icon: icon.trim() || "📁"
    };

    const result = editingId
      ? await supabase.from("categories")
          .update(payload).eq("id", editingId)
      : await supabase.from("categories").insert({
          ...payload,
          slug: "category-" + Date.now(),
          sort_order: categories.length + 1,
          is_active: true
        });

    if (result.error) {
      setMessage("حدث خطأ: " + result.error.message);
    } else {
      setMessage("تم حفظ القسم بنجاح");
      setName("");
      setIcon("📁");
      setEditingId(null);
      await loadCategories();
    }

    setSaving(false);
  }

  function editCategory(category) {
    setEditingId(category.id);
    setName(category.name || "");
    setIcon(category.icon || "📁");
  }

  async function toggleCategory(category) {
    const { error } = await supabase
      .from("categories")
      .update({ is_active: !category.is_active })
      .eq("id", category.id);

    if (error) {
      setMessage("تعذر تغيير حالة القسم: " + error.message);
    } else {
      await loadCategories();
    }
  }

  async function deleteCategory(category) {
    if (!window.confirm("هل تريد حذف القسم نهائيًا؟")) return;

    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", category.id);

    if (error) {
      setMessage("تعذر الحذف: " + error.message);
    } else {
      setMessage("تم حذف القسم");
      await loadCategories();
    }
  }

  return (
    <main className="ads-manager">
      <header className="ads-manager-header">
        <div>
          <h1>إدارة الأقسام 🗂️</h1>
          <p>إضافة الأقسام وتنظيم ظهورها داخل التطبيق</p>
        </div>

        <button className="ads-back" onClick={onBack}>
          الرجوع للوحة التحكم
        </button>
      </header>

      <form className="ads-form" onSubmit={saveCategory}>
        <h2>{editingId ? "تعديل القسم" : "إضافة قسم جديد"}</h2>

        <div className="ads-fields">
          <label>
            اسم القسم
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="مثال: مطاعم وكافيهات"
              required
            />
          </label>

          <label>
            رمز القسم
            <input
              value={icon}
              onChange={e => setIcon(e.target.value)}
              placeholder="📁"
            />
          </label>
        </div>

        <button className="ads-save" disabled={saving}>
          {saving ? "جاري الحفظ..." :
            editingId ? "حفظ التعديل" : "إضافة القسم"}
        </button>

        {editingId && (
          <button type="button" onClick={() => {
            setEditingId(null);
            setName("");
            setIcon("📁");
          }}>
            إلغاء
          </button>
        )}

        {message && <p>{message}</p>}
      </form>

      <section>
        <h2>الأقسام الموجودة</h2>

        {loading ? <p>جاري التحميل...</p> :
          <div className="ads-list">
            {categories.map(category => (
              <article className="ads-item" key={category.id}>
                <h3>{category.icon} {category.name}</h3>
                <p>الترتيب: {category.sort_order}</p>
                <p>الحالة: {category.is_active ? "نشط" : "متوقف"}</p>

                <div className="ads-item-actions">
                  <button className="ads-edit"
                    onClick={() => editCategory(category)}>
                    تعديل
                  </button>

                  <button onClick={() => toggleCategory(category)}>
                    {category.is_active ? "إيقاف" : "تفعيل"}
                  </button>

                  <button className="ads-delete"
                    onClick={() => deleteCategory(category)}>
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
