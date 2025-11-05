import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { getAuthToken } from "../auth";
import { get } from "../utilities";

import Upload from "./upload";

import "./user.css";

type UserImage = {
  id: number;
  thumbnailUrl: string;
};

export default function User() {
  const token = getAuthToken();

  const [items, setItems] = useState<UserImage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  async function loadImages() {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await get("/api/images");
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(typeof e === "string" ? e : "获取图片列表失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadImages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);


  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return (
    <main className="user" aria-label="用户主页">
      <div className="container user-inner">
        <div className="card card-pad user-card">
          <header className="user-head">
            <div>
              <h1 className="user-title">我的图片</h1>
              <p className="muted user-sub">上传并管理你的图片。</p>
            </div>
            <div className="user-actions">
              {!uploadOpen ? ( <button
                type="button"
                className="btn btn-primary"
                onClick={() => setUploadOpen(true)}
                aria-label="打开上传页面"
                >
                  上传图片
                </button>):null
              }
            </div>
          </header>

          {error ? (
            <div className="error-text" role="alert">
              {error}
            </div>
          ) : null}

          {loading ? (
            <p className="muted">加载中…</p>
          ):null}
          {uploadOpen ? (
            <div className="upload-overlay" role="dialog" aria-modal="true">
              <div
                className="upload-overlay-backdrop"
                onClick={() => setUploadOpen(false)}
              />
              <div className="upload-overlay-panel">
                <Upload
                  embedded
                  onClose={() => setUploadOpen(false)}
                  onUploaded={async () => {
                    await loadImages();
                    setUploadOpen(false);
                  }}
                />
              </div>
            </div>
          ) : null}
          {!loading?items.length === 0 ? (
            <p className="muted">暂无图片，先上传一张吧。</p>
          ) : (
            <div className="user-grid" role="list">
              {items.map((img) => (
                <a
                  key={img.id}
                  className="user-thumb"
                  href={img.thumbnailUrl}
                  target="_blank"
                  rel="noreferrer"
                  role="listitem"
                >
                  <img src={img.thumbnailUrl} alt={`图片 ${img.id}`} loading="lazy" />
                </a>
              ))}
            </div>
          ):null}
        </div>
      </div>
    </main>
  );
}
