import { Link } from "react-router-dom";
import "./NotFound.css";

export default function NotFound() {
  return (
    <div className="nf">
      <div className="container nf-inner">
        <div className="card card-pad nf-card">
          <div className="nf-code" aria-hidden>
            404
          </div>
          <h1 className="nf-title">页面不存在</h1>
          <p className="muted nf-desc">抱歉，你访问的页面不存在或已被移动。</p>

          <div className="row nf-actions">
            <Link to="/" className="btn btn-primary btn-lg">
              返回首页
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
