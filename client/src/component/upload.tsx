import { useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { getAuthToken } from "../auth";
import { post } from "../utilities";

import "./upload.css";

type UploadProps = {
	embedded?: boolean;
	onClose?: () => void;
	onUploaded?: () => void | Promise<void>;
};

export default function Upload({ embedded = false, onClose, onUploaded }: UploadProps) {
	const navigate = useNavigate();
	const token = getAuthToken();

	const [file, setFile] = useState<File | null>(null);
	const [description, setDescription] = useState("");
	const [tagInput, setTagInput] = useState("");
	const [tags, setTags] = useState<string[]>([]);
	const [error, setError] = useState<string | null>(null);
	const [state, setState] = useState<"idle" | "uploading">("idle");

	const canSubmit = useMemo(() => {
		if (state === "uploading") return false;
		return Boolean(file);
	}, [file, state]);

	async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		if (!file) {
			setError("请选择要上传的图片");
			return;
		}

		setState("uploading");
		setError(null);
		try {
			const form = new FormData();
			form.append("image", file);
			form.append("description", description);
			form.append("tags", tags.join(","));
			await post("/api/images", form);
			if (onUploaded) await onUploaded();
			if (onClose) onClose();
			if (!embedded && !onClose) navigate("/user", { replace: true });
		} catch (e2) {
			setError(typeof e2 === "string" ? e2 : "上传失败，请稍后重试");
		} finally {
			setState("idle");
		}
	}

	function normalizeTag(value: string) {
		return value.trim().slice(0, 50);
	}

	function addTag() {
		const next = normalizeTag(tagInput);
		if (!next) return;
		setTags((prev) => {
			if (prev.includes(next)) return prev;
			if (prev.length >= 50) return prev;
			return [...prev, next];
		});
		setTagInput("");
	}

	function removeTag(tag: string) {
		setTags((prev) => prev.filter((t) => t !== tag));
	}

	if (!token) {
		return <Navigate to="/login" replace />;
	}

	const content = (
		<div className={embedded ? "upload-embed" : "container upload-inner"}>
			<div className={embedded ? "upload-card upload-card-embed" : "card card-pad upload-card"}>
					<header className="upload-head">
						<div>
							<h1 className="upload-title">上传图片</h1>
						</div>
						<div className="upload-actions">
							{embedded ? (
								<button
									type="button"
									className="upload-close"
									onClick={() => onClose?.()}
									aria-label="关闭上传"
									title="关闭"
									disabled={state === "uploading"}
								>
									×
								</button>
							) : (
								<button
									type="button"
									className="btn btn-ghost"
									onClick={() => navigate("/user")}
								>
									返回
								</button>
							)}
						</div>
					</header>

					<form className="upload-form" onSubmit={handleSubmit}>
						<div className="field">
							<label className="label" htmlFor="image">
								图片文件
							</label>
							<input
								id="image"
								className="input"
								type="file"
								accept="image/*"
								disabled={state === "uploading"}
								onChange={(e) => {
									const f = e.target.files?.[0] || null;
									setFile(f);
								}}
							/>
							<div className="muted small upload-hint">
								{file ? `已选择：${file.name}` : "请选择一张图片"}
							</div>
						</div>

						<div className="field">
							<label className="label" htmlFor="description">
								描述
							</label>
							<textarea
								id="description"
								className="input upload-textarea"
								placeholder="写下你想写的"
								value={description}
								disabled={state === "uploading"}
								onChange={(e) => setDescription(e.target.value)}
							/>
						</div>

						<div className="field">
							<label className="label" htmlFor="tags">
								标签
							</label>
							<div className="upload-tagRow">
								<input
									id="tags"
									className="input upload-tagInput"
									placeholder="输入标签后点右侧 +"
									value={tagInput}
									disabled={state === "uploading"}
									onChange={(e) => setTagInput(e.target.value)}
									onKeyDown={(e) => {
										if (e.key === "Enter") {
											e.preventDefault();
											addTag();
										}
										if (e.key === "Backspace" && !tagInput) {
											setTags((prev) => prev.slice(0, -1));
										}
									}}
								/>
								<button
									type="button"
									className="btn btn-primary upload-tagAdd"
									disabled={state === "uploading"}
									onClick={addTag}
									aria-label="添加标签"
									title="添加标签"
								>
									+
								</button>
							</div>
							{tags.length > 0 ? (
								<div className="upload-tags" aria-label="已添加的标签">
									{tags.map((t) => (
										<span key={t} className="upload-tag">
											<span className="upload-tagText">{t}</span>
											<button
												type="button"
												className="upload-tagRemove"
												onClick={() => removeTag(t)}
												aria-label={`删除标签 ${t}`}
												title="删除"
												disabled={state === "uploading"}
											>
												×
											</button>
										</span>
									))}
								</div>
							) : null}
						</div>

						{error ? (
							<div className="error-text" role="alert">
								{error}
							</div>
						) : null}

						<div className="row upload-actions">
							<button type="submit" className="btn btn-primary btn-lg" disabled={!canSubmit}>
								{state === "uploading" ? "上传中…" : "开始上传"}
							</button>
						</div>
					</form>
			</div>
		</div>
	);

	if (embedded) return <section aria-label="上传图片">{content}</section>;
	return <main className="upload" aria-label="上传图片">{content}</main>;
}

