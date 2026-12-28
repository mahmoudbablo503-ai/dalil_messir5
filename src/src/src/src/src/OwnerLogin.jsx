
import React, { useState } from "react";
import { supabase } from "./supabase";

export default function OwnerLogin({ onClose, onSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { data, error: loginError } =
      await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });

    if (loginError) {
      setError("البريد الإلكتروني أو كلمة المرور غير صحيحة.");
      setLoading(false);
      return;
    }

    const { data: profile, error: profileError } =
      await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();

    if (profileError || !["owner", "admin"].includes(profile?.role)) {
      await supabase.auth.signOut();
      setError("هذا الحساب ليس لديه صلاحية دخول لوحة المالك.");
      setLoading(false);
      return;
    }

    onSuccess();
    setLoading(false);
  }

  return (
    <div className="login-overlay">
      <form className="login-box" onSubmit={handleLogin}>
        <button
          type="button"
          className="login-close"
          onClick={onClose}
        >
          ×
        </button>

        <div className="login-icon">♛</div>

        <h2>دخول مالك التطبيق</h2>
        <p>سجل دخولك لإدارة دليل محلة مسير</p>

        <label>البريد الإلكتروني</label>
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="أدخل بريدك الإلكتروني"
          required
        />

        <label>كلمة المرور</label>
        <input
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="أدخل كلمة المرور"
          required
        />

        {error && <div className="login-error">{error}</div>}

        <button
          className="login-submit"
          type="submit"
          disabled={loading}
        >
          {loading ? "جاري تسجيل الدخول..." : "دخول لوحة التحكم"}
        </button>
      </form>
    </div>
  );
}
