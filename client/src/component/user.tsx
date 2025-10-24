import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { getAuthToken } from "../auth";
import { get, post } from "../utilities";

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
  const [uploading, setUploading] = useState(false);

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

  async function handleUpload(file: File) {
    if (!token) return;
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("image", file);
      await post("/api/images", form);
      await loadImages();
    } catch (e) {
      setError(typeof e === "string" ? e : "上传失败，请稍后重试");
    } finally {
      setUploading(false);
    }
  }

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
              <label className="btn btn-primary" aria-label="上传图片">
                <input
                  className="user-file"
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) handleUpload(f);
                  }}
                />
                {uploading ? "上传中…" : "上传图片"}
              </label>
            </div>
          </header>

          {error ? (
            <div className="error-text" role="alert">
              {error}
            </div>
          ) : null}

          {loading ? (
            <p className="muted">加载中…</p>
          ) : items.length === 0 ? (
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
          )}
        </div>
      </div>
    </main>
  );
}
