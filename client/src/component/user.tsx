import { Link, Navigate } from "react-router-dom";
import { getAuthToken, clearAuthToken } from "../auth";

export default function User() {
  const token = getAuthToken();

  if (!token) {
    return <Navigate to="/register" replace />;
  }

  return (
    <main className="container" aria-label="用户主页">
      <div className="card card-pad" style={{ marginTop: 24 }}>
        <h1 style={{ marginTop: 0 }}>我的主页</h1>
        <p className="muted">这里是 /user（占位页），后续可实现你的账号专属功能。</p>

        <div className="row" style={{ gap: 12, alignItems: "center" }}>
          <Link className="btn btn-primary" to="/">
            返回
          </Link>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              clearAuthToken();
              window.location.href = "/register";
            }}
          >
            退出登录
          </button>
        </div>
      </div>
    </main>
  );
}
