import { useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import "./register.css";
import { post } from "../utilities";
import { setAuthToken } from "../auth";

type RegisterForm = {
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
};

type RegisterErrors = Partial<Record<keyof RegisterForm, string>>;

function validate(form: RegisterForm): RegisterErrors {
    const errors: RegisterErrors = {};

    const username = form.username.trim();
    if (!username) errors.username = "请输入用户名";
    else if (username.length < 7) errors.username = "用户名至少 7 个字符";
    else if (username.length > 100) errors.username = "用户名最多 100 个字符";

    const email = form.email.trim();
    if (!email) errors.email = "请输入邮箱";
    else if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = "邮箱格式不正确";

    if (!form.password) errors.password = "请输入密码";
    else if (form.password.length < 6) errors.password = "密码至少 6 位";

    if (!form.confirmPassword) errors.confirmPassword = "请再次输入密码";
    else if (form.confirmPassword !== form.password)
        errors.confirmPassword = "两次密码输入不一致";

    return errors;
}

export default function Register() {
    const navigate = useNavigate();
    const [form, setForm] = useState<RegisterForm>({
        username: "",
        email: "",
        password: "",
        confirmPassword: "",
    });
    const [errors, setErrors] = useState<RegisterErrors>({});
    const [serverMessage, setServerMessage] = useState<string | null>(null);
    const [serverError, setServerError] = useState<string | null>(null);
    const [submitState, setSubmitState] = useState<
        "idle" | "submitting" | "success"
    >("idle");

    const canSubmit = useMemo(() => {
        if (submitState === "submitting") return false;
        const nextErrors = validate(form);
        return Object.keys(nextErrors).length === 0;
    }, [form, submitState]);

    function update<K extends keyof RegisterForm>(key: K, value: RegisterForm[K]) {
        setForm((prev) => ({ ...prev, [key]: value }));
    }

    function handleBlur() {
        setErrors(validate(form));
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const nextErrors = validate(form);
        setErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) return;

        setSubmitState("submitting");
        setServerError(null);
        setServerMessage(null);
        try {
            const res = await post("/auth/register", form);
            const message = res.message;
            const token = res.token;
            setAuthToken(token);
            // 立即跳转到 /user，占位页会根据是否有 token 做保护
            navigate("/user", { replace: true });
            setServerMessage(message);
            setSubmitState("success");
        } catch (error) {
            const message =
                typeof error === "string"? error: "注册失败，请稍后重试";
            setServerError(message);
            setSubmitState("idle");
        } finally {
            setSubmitState((s) => (s === "success" ? s : "idle"));
        }
    }

    return (
        <main className="register" aria-label="注册">
            <div className="container register-inner">
                <div className="card card-pad register-card">
                    <header className="register-head">
                        <h1 className="register-title">创建账号</h1>
                        <p className="muted register-sub">
                            填写信息完成注册。
                        </p>
                    </header>

                    {submitState === "success" ? (
                        <div className="register-success" role="status" aria-live="polite">
                            <div className="register-success-title">注册信息已提交</div>
                            <p className="muted">
                                {serverMessage}
                            </p>
                        </div>
                    ) : (
                        <form className="register-form" onSubmit={handleSubmit}>
                            <div className="field">
                                <label className="label" htmlFor="username">
                                    用户名
                                </label>
                                <input
                                    id="username"
                                    className="input"
                                    placeholder="大于6个字符"
                                    value={form.username}
                                    onChange={(e) => update("username", e.target.value)}
                                    onBlur={handleBlur}
                                    autoComplete="username"
                                />
                                {errors.username ? (
                                    <div className="error-text">{errors.username}</div>
                                ) : null}
                            </div>

                            <div className="field">
                                <label className="label" htmlFor="email">
                                    邮箱
                                </label>
                                <input
                                    id="email"
                                    className="input"
                                    placeholder="name@example.com"
                                    value={form.email}
                                    onChange={(e) => update("email", e.target.value)}
                                    onBlur={handleBlur}
                                    autoComplete="email"
                                />
                                {errors.email ? (
                                    <div className="error-text">{errors.email}</div>
                                ) : null}
                            </div>

                            <div className="register-two">
                                <div className="field">
                                    <label className="label" htmlFor="password">
                                        密码
                                    </label>
                                    <input
                                        id="password"
                                        className="input"
                                        type="password"
                                        placeholder="至少 6 位"
                                        value={form.password}
                                        onChange={(e) => update("password", e.target.value)}
                                        onBlur={handleBlur}
                                        autoComplete="new-password"
                                    />
                                    {errors.password ? (
                                        <div className="error-text">{errors.password}</div>
                                    ) : null}
                                </div>

                                <div className="field">
                                    <label className="label" htmlFor="confirmPassword">
                                        确认密码
                                    </label>
                                    <input
                                        id="confirmPassword"
                                        className="input"
                                        type="password"
                                        placeholder="再次输入密码"
                                        value={form.confirmPassword}
                                        onChange={(e) => update("confirmPassword", e.target.value)}
                                        onBlur={handleBlur}
                                        autoComplete="new-password"
                                    />
                                    {errors.confirmPassword ? (
                                        <div className="error-text">{errors.confirmPassword}</div>
                                    ) : null}
                                </div>
                            </div>

                            <div className="row register-actions">
                                <button
                                    type="submit"
                                    className="btn btn-primary btn-lg"
                                    disabled={!canSubmit}
                                >
                                    {submitState === "submitting" ? "提交中…" : "注册"}
                                </button>
                                <Link to="/" className="btn register-back-btn" aria-label="返回首页">
                                    <FiArrowLeft className="icon" />
                                </Link>
                            </div>
                            {serverError ? (
                                <div className="error-text register-error" role="alert">
                                    {serverError}
                                </div>
                            ) : null}
                        </form>
                    )}
                </div>
            </div>
        </main>
    );
}