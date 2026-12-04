import { useEffect, useState, type FormEvent } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Lock, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authApi } from "@/lib/api";
import { useI18n } from "@/i18n/I18nProvider";
import { AdminDataProvider } from "@/components/admin/AdminData";
import AdminLayout from "@/components/admin/AdminLayout";
import OverviewPage from "@/components/admin/OverviewPage";
import CategoriesPage from "@/components/admin/CategoriesPage";
import SubcategoriesPage from "@/components/admin/SubcategoriesPage";
import MemesPage from "@/components/admin/MemesPage";
import TemplatesPage from "@/components/admin/TemplatesPage";

const LoginScreen = ({ onLogin }: { onLogin: () => void }) => {
  const { t } = useI18n();
  const [form, setForm] = useState({ username: "", password: "" });
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await authApi.login(form.username, form.password);
      toast.success(t("admin.loggedIn"));
      onLogin();
    } catch {
      toast.error(t("admin.invalidCreds"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background app-backdrop">
      <Header />
      <main className="container mx-auto flex min-h-[calc(100vh-220px)] items-center justify-center px-4 py-12">
        <form onSubmit={submit} className="brut w-full max-w-md space-y-5 p-8">
          <div>
            <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border-2 border-ink bg-primary shadow-brut-sm">
              <Lock className="h-5 w-5" />
            </span>
            <h1 className="text-2xl font-extrabold">{t("admin.loginTitle")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t("admin.loginDesc")}</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="username" className="font-semibold">{t("admin.username")}</Label>
            <Input
              id="username"
              dir="ltr"
              autoComplete="username"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder={t("admin.usernamePh")}
              required
              autoFocus
              className="border-2 border-ink"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password" className="font-semibold">{t("admin.password")}</Label>
            <Input
              id="password"
              type="password"
              dir="ltr"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder={t("admin.passwordPh")}
              required
              className="border-2 border-ink"
            />
          </div>
          <Button type="submit" variant="gold" size="lg" className="w-full" disabled={busy}>
            {busy && <RefreshCw className="animate-spin" />}
            {t("admin.login")}
          </Button>
          <div className="rounded-xl bg-secondary p-3 text-center text-xs text-muted-foreground">
            <p className="mb-1 font-semibold">{t("admin.defaultCreds")}</p>
            <p>
              {t("admin.username")}: <code className="rounded bg-card px-1">admin</code> · {t("admin.password")}:{" "}
              <code className="rounded bg-card px-1">admin123</code>
            </p>
          </div>
        </form>
      </main>
      <Footer />
    </div>
  );
};

const Admin = () => {
  const { t } = useI18n();
  const [status, setStatus] = useState<"checking" | "in" | "out">("checking");

  useEffect(() => {
    authApi
      .verify()
      .then((valid) => setStatus(valid ? "in" : "out"))
      .catch(() => setStatus("out"));
  }, []);

  const logout = () => {
    authApi.logout();
    setStatus("out");
    toast(t("admin.loggedOutText"));
  };

  if (status === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background app-backdrop">
        <div className="text-center">
          <RefreshCw className="mx-auto mb-4 h-8 w-8 animate-spin" />
          <p className="text-muted-foreground">{t("admin.checking")}</p>
        </div>
      </div>
    );
  }

  if (status === "out") return <LoginScreen onLogin={() => setStatus("in")} />;

  return (
    <AdminDataProvider>
      <AdminLayout onLogout={logout}>
        <Routes>
          <Route index element={<OverviewPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="subcategories" element={<SubcategoriesPage />} />
          <Route path="memes" element={<MemesPage />} />
          <Route path="templates" element={<TemplatesPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </AdminLayout>
    </AdminDataProvider>
  );
};

export default Admin;
