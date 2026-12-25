import { useState } from "react";
import { useNavigate } from "react-router-dom";
import API, { setToken } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Mail, Lock, LogIn, UserRound, Eye, EyeOff } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

const StaffLogin = () => {
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const { language, t, toggleLanguage } = useLanguage();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await API.post("/auth/login", form);
      const { token, user } = res.data.data;
      setToken(token);
      login(user, token);
      navigate("/admin");
    } catch (err) {
      alert(t(err.response?.data?.message || "Invalid credentials"));
      setLoading(false);
    }
  };

  return (
    <div className="admin-site min-h-screen bg-light flex items-center justify-center">
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm w-full max-w-md p-8">
        <div className="mb-4 flex justify-end">
          <button type="button" onClick={toggleLanguage} aria-label={t(language === "en" ? "Switch to Amharic" : "Switch to English")} className="rounded-md px-2 py-1 text-sm font-medium text-primary hover:bg-light">
            {language === "en" ? "አማርኛ" : "English"}
          </button>
        </div>
        <div className="flex items-center gap-2 mb-6">
          <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-white font-bold">M</div>
          <span className="font-bold text-xl text-dark">MicroTech <span className="text-primary">Computers</span></span>
        </div>
        <div className="flex items-center gap-2 mb-2">
          <UserRound size={20} className="text-primary" />
          <h2 className="text-2xl font-bold text-dark">{t("Staff Sign In")}</h2>
        </div>
        <p className="text-gray-600 text-sm mb-8">{t("Sign in with your staff account to manage the shop.")}</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">{t("Email")}</label>
            <div className="relative">
              <Mail size={18} className="absolute left-3 top-3 text-gray-400" />
              <input className="input pl-10" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="staff@microtech.com" required />
            </div>
          </div>
          <div>
            <label className="label">{t("Password")}</label>
            <div className="relative">
              <Lock size={18} className="absolute left-3 top-3 text-gray-400" />
              <input className="input pl-10 pr-12" type={showPassword ? "text" : "password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="current-password" required />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={t(showPassword ? "Hide password" : "Show password")}
                aria-pressed={showPassword}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-primary"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <button type="submit" disabled={loading} className="w-full btn-primary py-3">
            {loading ? <LogIn size={18} className="mr-2 animate-spin" /> : <LogIn size={18} className="mr-2" />} {t("Sign In")}
          </button>
        </form>
        <p className="mt-6 text-center text-xs text-gray-500">
          {t("New staff? An administrator can create your account from the Users page.")}
        </p>
      </div>
    </div>
  );
};

export default StaffLogin;