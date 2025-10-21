import { Link, useLocation } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";

import "./topbar.css";

export default function Topbar() {
  const location = useLocation();
  const isHomePage = location.pathname === "/";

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
          {!isHomePage && (
            <Link to="/" className="btn btn-secondary" aria-label="主页">
              <FiArrowLeft className="icon" />
            </Link>
          )}
          <button type="button" className="btn btn-ghost" aria-label="登录">
            登录
          </button>
          <Link
            to="/register"
            className="btn btn-primary"
            aria-label="注册"
          >
            注册
          </Link>
        </div>
      </div>
    </header>
  );
}



