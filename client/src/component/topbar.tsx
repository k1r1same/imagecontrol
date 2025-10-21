import { Link, useNavigate } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import { getAuthToken, clearAuthToken } from "../auth";

import "./topbar.css";

export default function Topbar() {
  const navigate = useNavigate();
  const islogin = getAuthToken() !== null;

  const handleLogout = () => {
    clearAuthToken();
    navigate("/"); // 跳回主页
  };

  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <div className="brand">
          <div className="brand-mark" aria-hidden />
          <div className="brand-text">
            <div className="brand-name">ImageControl</div>
            <div className="brand-sub">图片管理与检索</div>
          </div>
        </div>

        <div className="actions">
          {/* 已登录：显示主页和退出 */}
          {islogin ? (
            <>
              <Link to="/user" className="btn btn-ghost">
                主页
              </Link>
              <button
                type="button"
                className="btn btn-exit"
                onClick={handleLogout}
              >
                退出
              </button>
            </>
          ) : (
            <>
              {/* 未登录：显示登录 / 注册 */}
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => navigate("/login")}
              >
                登录
              </button>

              <Link to="/register" className="btn btn-primary">
                注册
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
