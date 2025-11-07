import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { getAuthToken } from "../auth";
import { get, put } from "../utilities";

import "./image.css";

type ImageDetail = {
	id: number;
	imageUrl: string;
	thumbnailUrl: string | null;
	description: string | null;
	tags: string[];
	location: string | null;
	resolution: string | null;
	exifTime: string | null;
	uploadTime: string | null;
};

function formatLocation(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const raw = value.trim();
	if (!raw) return null;

	const parts = raw.split(",").map((s) => s.trim());
	if (parts.length === 2) {
		const lat = Number.parseFloat(parts[0]);
		const lon = Number.parseFloat(parts[1]);
		if (Number.isFinite(lat) && Number.isFinite(lon)) {
			return `纬度：${lat.toFixed(6)}，经度：${lon.toFixed(6)}`;
		}
	}

	return raw;
}

function formatDateTime(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const raw = value.trim();
	if (!raw) return null;

	let d: Date | null = null;
	d = new Date(raw);
	const pad = (n: number) => String(n).padStart(2, "0");
	return (
		`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
		`${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
	);
}

function parseTagInput(value: string): string[] {
	return value
		.split(/[\n,，]/g)
		.map((s) => s.trim())
		.filter(Boolean)
		.map((s) => s.slice(0, 50));
}

function uniqTags(tags: string[]): string[] {
	const seen = new Set<string>();
	const out: string[] = [];
	for (const t of tags) {
		const v = typeof t === "string" ? t.trim() : "";
		if (!v) continue;
		const cut = v.slice(0, 50);
		if (!cut) continue;
		if (seen.has(cut)) continue;
		seen.add(cut);
		out.push(cut);
		if (out.length >= 50) break;
	}
	return out;
}

export default function Image() {
	const token = getAuthToken();
	const navigate = useNavigate();
	const params = useParams();

	const imageId = useMemo(() => {
		const raw = params.id;
		const n = Number(raw);
		return Number.isFinite(n) ? n : NaN;
	}, [params.id]);

	const [data, setData] = useState<ImageDetail | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [tagInput, setTagInput] = useState("");
	const [tagSaving, setTagSaving] = useState(false);
	const [tagError, setTagError] = useState<string | null>(null);

	useEffect(() => {
		if (!token) return;
		if (!Number.isFinite(imageId) || imageId <= 0) {
			setError("非法图片ID");
			setData(null);
			return;
		}

		let cancelled = false;
		setLoading(true);
		setError(null);
		setData(null);
		setTagError(null);

		get(`/api/images/${imageId}`)
			.then((res) => {
				if (cancelled) return;
				const tags = Array.isArray(res?.tags) ? res.tags.filter((t: any) => typeof t === "string") : [];
				setData({
					id: Number(res?.id) || imageId,
					imageUrl: typeof res?.imageUrl === "string" ? res.imageUrl : "",
					thumbnailUrl: typeof res?.thumbnailUrl === "string" ? res.thumbnailUrl : null,
					description: typeof res?.description === "string" ? res.description : null,
					tags,
					location: formatLocation(res?.location),
					resolution: typeof res?.resolution === "string" ? res.resolution : null,
					exifTime: formatDateTime(res?.exifTime),
					uploadTime: formatDateTime(res?.uploadTime),
				});
			})
			.catch((e) => {
				if (cancelled) return;
				setError(typeof e === "string" ? e : "获取图片详情失败");
			})
			.finally(() => {
				if (cancelled) return;
				setLoading(false);
			});

		return () => {
			cancelled = true;
		};
	}, [imageId, token]);

	async function saveTags(nextTags: string[]) {
		if (!data) return;
		setTagSaving(true);
		setTagError(null);
		try {
			const normalized = uniqTags(nextTags);
			const res = await put(`/api/images/${data.id}/tags`, { tags: normalized });
			const serverTags = Array.isArray(res?.tags) ? res.tags.filter((t: any) => typeof t === "string") : normalized;
			setData({ ...data, tags: serverTags });
			setTagInput("");
		} catch (e) {
			setTagError(typeof e === "string" ? e : "更新标签失败");
		} finally {
			setTagSaving(false);
		}
	}

	function onAddTags() {
		if (!data) return;
		const incoming = parseTagInput(tagInput);
		if (incoming.length === 0) {
			setTagError("请输入要添加的标签");
			return;
		}
		saveTags([...data.tags, ...incoming]);
	}

	function onRemoveTag(tag: string) {
		if (!data) return;
		saveTags(data.tags.filter((t) => t !== tag));
	}

	if (!token) {
		return <Navigate to="/login" replace />;
	}

	return (
		<main className="image" aria-label="图片详情">
			<div className="container image-inner">
				<div className="card card-pad image-card">
					<header className="image-head">
						<div>
							<h1 className="image-title">图片详情</h1>
							<p className="muted image-sub">查看清晰图片与元信息。</p>
						</div>
						<div className="image-actions">
							<button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>
								返回
							</button>
						</div>
					</header>

					{error ? (
						<div className="error-text" role="alert">
							{error}
						</div>
					) : null}

					{loading ? <p className="muted">加载中…</p> : null}

					{!loading && data ? (
						<div className="image-grid">
							<section className="image-view" aria-label="清晰图片">
								{data.imageUrl ? (
									<a className="image-link" href={data.imageUrl} target="_blank" rel="noreferrer">
										<img src={data.imageUrl} alt={`图片 ${data.id}`} />
									</a>
								) : (
									<div className="muted">未找到图片地址</div>
								)}
							</section>

							<section className="image-meta" aria-label="图片信息">
								<div className="image-metaRow">
									<div className="image-metaKey">ID</div>
									<div className="image-metaVal">{data.id}</div>
								</div>

								{data.resolution ? (
									<div className="image-metaRow">
										<div className="image-metaKey">分辨率</div>
										<div className="image-metaVal">{data.resolution}</div>
									</div>
								) : null}

								{data.location ? (
									<div className="image-metaRow">
										<div className="image-metaKey">位置</div>
										<div className="image-metaVal">{data.location}</div>
									</div>
								) : null}

								{data.exifTime ? (
									<div className="image-metaRow">
										<div className="image-metaKey">拍摄时间</div>
										<div className="image-metaVal">{data.exifTime}</div>
									</div>
								) : null}

								{data.uploadTime ? (
									<div className="image-metaRow">
										<div className="image-metaKey">上传时间</div>
										<div className="image-metaVal">{data.uploadTime}</div>
									</div>
								) : null}

								{data.description ? (
									<div className="image-metaBlock">
										<div className="image-metaKey">描述</div>
										<div className="image-metaVal">{data.description}</div>
									</div>
								) : (
									<div className="image-metaBlock">
										<div className="image-metaKey">描述</div>
										<div className="muted">暂无</div>
									</div>
								)}

								<div className="image-metaBlock">
									<div className="image-metaKey">标签</div>
									{data.tags.length > 0 ? (
										<div className="image-tags" aria-label="标签列表">
											{data.tags.map((t) => (
												<span key={t} className="image-tag">
													<span className="image-tagText">{t}</span>
													<button
														type="button"
														className="image-tagBtn"
														disabled={tagSaving}
														onClick={() => onRemoveTag(t)}
														aria-label={`删除标签 ${t}`}
														title="删除"
													>
														×
													</button>
												</span>
											))}
										</div>
									) : (
										<div className="muted">暂无</div>
									)}

									<div className="image-tagEditor" aria-label="编辑标签">
										<div className="image-tagEditorRow">
											<input
												className="input"
												value={tagInput}
												onChange={(e) => setTagInput(e.target.value)}
												placeholder="添加标签（逗号或换行分隔）"
												disabled={tagSaving}
											/>
											<button type="button" className="btn btn-ghost" onClick={onAddTags} disabled={tagSaving}>
												添加
											</button>
										</div>

										{tagError ? (
											<div className="error-text" role="alert">
												{tagError}
											</div>
										) : null}
									</div>
								</div>

								{data.imageUrl ? (
									<div className="image-metaBlock">
										<a className="btn btn-primary" href={data.imageUrl} target="_blank" rel="noreferrer">
											打开原图
										</a>
									</div>
								) : null}
							</section>
						</div>
					) : null}
				</div>
			</div>
		</main>
	);
}
