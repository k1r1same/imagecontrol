import { useMemo, useState, useEffect } from "react";
import Topbar from "./component/topbar";
import "./App.css";

type DemoImage = {
  id: string;
  title: string;
  subtitle: string;
  url: string;
};

export default function App() {
  const demoImages: DemoImage[] = useMemo(
    () => [
      {
        id: "1",
        title: "秋日的光",
        subtitle: "更好的图片展示",
        url: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=80",
      },
      {
        id: "2",
        title: "城市",
        subtitle: "轻松上传图片",
        url: "https://images.pexels.com/photos/466685/pexels-photo-466685.jpeg?auto=compress&cs=tinysrgb&w=1400",
      },
      {
        id: "3",
        title: "晴天的路",
        subtitle: "每张图片都有Tag",
        url: "https://images.unsplash.com/photo-1520975916090-3105956dac38?auto=format&fit=crop&w=1400&q=80",
      },
      {
        id: "4",
        title: "海边",
        subtitle: "快速搜索你想要的图片",
        url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1400&q=80",
      },
      {
        id: "5",
        title: "山",
        subtitle: "在网站中随时编辑你的图片",
        url: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1400&q=80",
      },
      {
        id: "6",
        title: "夜色",
        subtitle: "可能的AI辅助功能",
        url: "https://images.unsplash.com/photo-1444703686981-a3abbc4d4fe3?auto=format&fit=crop&w=1400&q=80",
      },
    ],
    []
  );

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const activeImage = demoImages[activeImageIdx];

  // 自动切换图片，每4秒切换一张
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveImageIdx((prevIdx) => (prevIdx + 1) % demoImages.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [demoImages.length]);

  return (
    <div className="app">
      <Topbar />
      <main className="home">
        <section id="about" className="hero" aria-label="网站介绍">
          <div className="hero-bg" style={{ backgroundImage: `url(${activeImage.url})` }} />
          <div className="hero-overlay" />
          <div className="container hero-inner">
            <div className="hero-left">
              <h1 className="hero-title">让图片管理更简单</h1>
              <p className="hero-desc">
                一个图片管理网站：可以上传、查看、检索你的图片，轻松管理图片资源。
              </p>
              <div className="hero-cta row">
                <a className="btn btn-primary btn-lg" href="#about">
                  了解更多
                </a>
              </div>
            </div>
            <div className="hero-right" aria-label="当前预览">
              <div className="preview-card">
                <img src={activeImage.url} alt={activeImage.title} />
                <div className="preview-meta">
                  <div className="preview-title">{activeImage.title}</div>
                  <div className="muted small">{activeImage.subtitle}</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="gallery" className="section" aria-label="图片展示样例">
          <div className="container">
            <div className="section-head">
              <h2 className="section-title">图片展示样例</h2>
            </div>
            <div className="gallery-grid">
              <div className="gallery-main">
                <img src={activeImage.url} alt={activeImage.title} />
              </div>
              <div className="gallery-side" aria-label="缩略图列表">
                {demoImages.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    className={`thumbRow ${idx === activeImageIdx ? "thumbRow-active" : ""}`}
                    onClick={() => setActiveImageIdx(idx)}
                    aria-pressed={idx === activeImageIdx}
                    title={img.title}
                  >
                    <img src={img.url} alt={img.title} loading="lazy" />
                    <div className="thumbText">
                      <div className="thumbTitle">{img.title}</div>
                      <div className="muted small">{img.subtitle}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}