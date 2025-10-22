import { useMemo, useState } from "react";
import { Navigate, useNavigate, Link } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import "./login.css";
import { post } from "../utilities";
import { getAuthToken, setAuthToken } from "../auth";

type LoginForm = {
  username: string;
  password: string;
};

type LoginErrors = Partial<Record<keyof LoginForm, string>>;

function validate(form: LoginForm): LoginErrors {
  const errors: LoginErrors = {};

  const username = form.username.trim();
  if (!username) errors.username = "请输入用户名";
  else if (username.length < 7) errors.username = "用户名至少 7 个字符";
  else if (username.length > 100) errors.username = "用户名最多 100 个字符";

  if (!form.password) errors.password = "请输入密码";
  else if (form.password.length < 6) errors.password = "密码至少 6 位";

  return errors;
}

export default function Login() {
  const navigate = useNavigate();
  const token = getAuthToken();

  const [form, setForm] = useState<LoginForm>({
    username: "",
    password: "",
  });
  const [errors, setErrors] = useState<LoginErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitState, setSubmitState] = useState<"idle" | "submitting">("idle");

  const canSubmit = useMemo(() => {
    if (submitState === "submitting") return false;
    const nextErrors = validate(form);
    return Object.keys(nextErrors).length === 0;
  }, [form, submitState]);

  function update<K extends keyof LoginForm>(key: K, value: LoginForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleBlur() {
    setErrors(validate(form));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    // 如果已有 token：点击登录直接进用户主页
    if (getAuthToken()) {
      navigate("/user", { replace: true });
      return;
    }

    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitState("submitting");
    setServerError(null);

    try {
      const res = await post("/auth/login", form);
      const nextToken = res.token;
      setAuthToken(nextToken);
      navigate("/user", { replace: true });
    } catch (error) {
      const message = typeof error === "string" ? error : "登录失败，请稍后重试";
      setServerError(message);
    } finally {
      setSubmitState("idle");
    }
  }

  // 直接访问 /login 且已有 token：自动进入用户主页
  if (token) {
    return <Navigate to="/user" replace />;
  }

  return (
    <main className="login" aria-label="登录">
      <div className="container login-inner">
        <div className="card card-pad login-card">
          <header className="login-head">
            <h1 className="login-title">欢迎回来</h1>
            <p className="muted login-sub">使用你的账号密码登录。</p>
          </header>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="field">
              <label className="label" htmlFor="username">
                用户名
              </label>
              <input
                id="username"
                className="input"
                placeholder="请输入用户名"
                value={form.username}
                onChange={(e) => update("username", e.target.value)}
                onBlur={handleBlur}
                autoComplete="username"
              />
              {errors.username ? <div className="error-text">{errors.username}</div> : null}
            </div>

            <div className="field">
              <label className="label" htmlFor="password">
                密码
              </label>
              <input
                id="password"
                className="input"
                type="password"
                placeholder="请输入密码"
                value={form.password}
                onChange={(e) => update("password", e.target.value)}
                onBlur={handleBlur}
                autoComplete="current-password"
              />
              {errors.password ? <div className="error-text">{errors.password}</div> : null}
            </div>

            <div className="row login-actions">
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={!canSubmit}
              >
                {submitState === "submitting" ? "登录中…" : "登录"}
              </button>
              <Link to="/" className="btn login-back-btn" aria-label="返回首页">
                <FiArrowLeft className="icon" />
              </Link>
            </div>
            {serverError ? (
              <div className="error-text login-error" role="alert">
                {serverError}
              </div>
            ) : null}
          </form>
        </div>
      </div>
    </main>
  );
}
