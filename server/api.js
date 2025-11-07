const express = require("express");
const path = require("path");
const fs = require("fs");
const https = require("https");
const multer = require("multer");
const sharp = require("sharp");
const exifr = require("exifr");

function clampInt(value, min, max) {
	const n = Number(value);
	if (!Number.isFinite(n)) return min;
	return Math.max(min, Math.min(max, Math.round(n)));
}

function pickThumbnailMaxSide(metadata) {
	const w = typeof metadata?.width === "number" ? metadata.width : undefined;
	const h = typeof metadata?.height === "number" ? metadata.height : undefined;
	const orientation = typeof metadata?.orientation === "number" ? metadata.orientation : undefined;

	if (!w || !h) return 320;

	const rotated = orientation && orientation >= 5 && orientation <= 8;
	const effectiveW = rotated ? h : w;
	const effectiveH = rotated ? w : h;
	const longSide = Math.max(effectiveW, effectiveH);

	const derived = longSide * 0.12;
	return clampInt(derived, 180, 512);
}

function toMysqlDatetime(date) {
	if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
	const pad = (n) => String(n).padStart(2, "0");
	return (
		`${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
		`${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
	);
}

function buildAutoTags({ effectiveW, effectiveH, exifTime, hasGps }) {
	const tags = [];
	if (typeof effectiveW === "number" && typeof effectiveH === "number") {
		if (effectiveW === effectiveH) tags.push("shape:square");
		else if (effectiveW > effectiveH) tags.push("shape:landscape");
		else tags.push("shape:portrait");
	}
	if (hasGps) tags.push("location:gps");
	if (exifTime instanceof Date && !Number.isNaN(exifTime.getTime())) {
		const y = exifTime.getFullYear();
		const m = String(exifTime.getMonth() + 1).padStart(2, "0");
		const d = String(exifTime.getDate()).padStart(2, "0");
		tags.push(`time:year:${y}`);
		tags.push(`time:month:${y}-${m}`);
		tags.push(`time:day:${y}-${m}-${d}`);
	}
	return tags;
}

function normalizeUserDescription(value) {
	if (typeof value !== "string") return null;
	const trimmed = value.trim();
	if (!trimmed) return null;
	return trimmed.slice(0, 255);
}

function parseUserTags(value) {
	if (typeof value !== "string") return [];
	const raw = value
		.split(/[\n,，]/g)
		.map((s) => s.trim())
		.filter(Boolean);

	const seen = new Set();
	const out = [];
	for (const t of raw) {
		const tag = t.slice(0, 50);
		if (!tag) continue;
		if (seen.has(tag)) continue;
		seen.add(tag);
		out.push(tag);
		if (out.length >= 50) break;
	}
	return out;
}

function httpsGetJson(url) {
	return new Promise((resolve, reject) => {
		const req = https.get(url, (res) => {
			let data = "";
			res.setEncoding("utf8");
			res.on("data", (chunk) => {
				data += chunk;
			});
			res.on("end", () => {
				try {
					const json = JSON.parse(data);
					resolve(json);
				} catch (e) {
					reject(e);
				}
			});
		});
		req.on("error", reject);
		req.setTimeout(8000, () => {
			req.destroy(new Error("reverse geocoding timeout"));
		});
	});
}

async function baiduReverseGeocode({ lat, lon }) {
	const ak = process.env.BAIDU_MAP_AK||"pC9D45ol0FdvdM4wHzOAeDwdMNJwZ5Yo";
	if (!ak) return null;
	if (typeof lat !== "number" || typeof lon !== "number") return null;

	const url = new URL("https://api.map.baidu.com/reverse_geocoding/v3/");
	url.searchParams.set("ak", ak);
	url.searchParams.set("output", "json");
	url.searchParams.set("coordtype", "wgs84ll");
	url.searchParams.set("extensions_poi", "0");
	url.searchParams.set("location", `${lat.toFixed(6)},${lon.toFixed(6)}`);

	const json = await httpsGetJson(url);
	if (!json || typeof json !== "object") return null;
	if (json.status !== 0) return null;
	return json.result || null;
}

function buildBaiduLocationTags(result) {
	const c = result && typeof result === "object" ? result.addressComponent : null;
	const tags = [];
	const push = (prefix, value) => {
		if (typeof value !== "string") return;
		const v = value.trim();
		if (!v) return;
		tags.push(`${prefix}:${v}`.slice(0, 50));
	};
	push("place:province", c?.province);
	push("place:city", c?.city);
	push("place:district", c?.district);
	push("place:town", c?.town);
	return tags;
}

function createApiRouter({ db, uploadsRoot, requireAuth }) {
	const router = express.Router();

	const storage = multer.diskStorage({
		destination: (req, file, cb) => {
			const userId = req.user?.sub;
			const userDir = path.join(uploadsRoot, String(userId));
			fs.mkdirSync(userDir, { recursive: true });
			cb(null, userDir);
		},
		filename: (req, file, cb) => {
			const safeName = String(file.originalname || "image")
				.replace(/[^a-zA-Z0-9._-]/g, "_")
				.slice(-120);
			cb(null, `${Date.now()}-${safeName}`);
		},
	});

	const upload = multer({
		storage,
		limits: { fileSize: 10 * 1024 * 1024 },
		fileFilter: (req, file, cb) => {
			if (file.mimetype && file.mimetype.startsWith("image/")) return cb(null, true);
			cb(new Error("只支持图片文件"));
		},
	});

	// 获取图片列表（按当前登录用户）
	router.get("/images", requireAuth, async (req, res) => {
		try {
			const userId = req.user?.sub;
			const [rows] = await db.query(
				"SELECT id, thumbnail_path FROM images WHERE user_id = ? ORDER BY upload_time DESC",
				[userId]
			);
			const items = Array.isArray(rows)
				? rows.map((r) => ({
						id: r.id,
						thumbnailUrl: r.thumbnail_path
					}))
				: [];
      console.log("list images:", items);
			return res.json(items);
		} catch (err) {
			console.error("list images failed:", err);
			return res.status(500).json({ message: "获取图片列表失败" });
		}
	});

	// 获取单张图片详情（按当前登录用户）
	router.get("/images/:id", requireAuth, async (req, res) => {
		try {
			const userId = req.user?.sub;
			const id = Number(req.params.id);
			if (!Number.isFinite(id) || id <= 0) {
				return res.status(400).json({ message: "非法图片ID" });
			}

			const [rows] = await db.query(
				`
				SELECT
					i.id,
					i.file_path,
					i.thumbnail_path,
					i.upload_time,
					i.exif_time,
					i.exif_location,
					i.resolution,
					i.description,
					GROUP_CONCAT(t.tag_name ORDER BY t.tag_name SEPARATOR ',') AS tags
				FROM images i
				LEFT JOIN image_tags it ON it.image_id = i.id
				LEFT JOIN tags t ON t.id = it.tag_id
				WHERE i.user_id = ? AND i.id = ?
				GROUP BY i.id
				LIMIT 1
				`,
				[userId, id]
			);

			const row = Array.isArray(rows) ? rows[0] : null;
			if (!row) {
				return res.status(404).json({ message: "图片不存在" });
			}

			const tags = typeof row.tags === "string" && row.tags.trim()
				? row.tags.split(",").map((s) => s.trim()).filter(Boolean)
				: [];

			return res.json({
				id: row.id,
				imageUrl: row.file_path,
				thumbnailUrl: row.thumbnail_path,
				uploadTime: row.upload_time,
				exifTime: row.exif_time,
				location: row.exif_location,
				resolution: row.resolution,
				description: row.description,
				tags,
			});
		} catch (err) {
			console.error("get image detail failed:", err);
			return res.status(500).json({ message: "获取图片详情失败" });
		}
	});

	// 更新单张图片标签（覆盖式，按当前登录用户）
	router.put("/images/:id/tags", requireAuth, async (req, res) => {
		let conn;
		try {
			const userId = req.user?.sub;
			const id = Number(req.params.id);
			if (!Number.isFinite(id) || id <= 0) {
				return res.status(400).json({ message: "非法图片ID" });
			}

			const input = req.body?.tags;
			let incoming = [];
			if (Array.isArray(input)) {
				incoming = input.filter((t) => typeof t === "string");
			} else if (typeof input === "string") {
				incoming = parseUserTags(input);
			}

			const seen = new Set();
			const tags = [];
			for (const rawTag of incoming) {
				const tag = typeof rawTag === "string" ? rawTag.trim() : "";
				if (!tag) continue;
				const normalized = tag.slice(0, 50);
				if (!normalized) continue;
				if (seen.has(normalized)) continue;
				seen.add(normalized);
				tags.push(normalized);
				if (tags.length >= 50) break;
			}

			conn = await db.getConnection();

			// Ensure image belongs to current user
			const [ownedRows] = await conn.query(
				"SELECT id FROM images WHERE user_id = ? AND id = ? LIMIT 1",
				[userId, id]
			);
			const owned = Array.isArray(ownedRows) ? ownedRows[0] : null;
			if (!owned) {
				return res.status(404).json({ message: "图片不存在" });
			}

			await conn.beginTransaction();
			await conn.query("DELETE FROM image_tags WHERE image_id = ?", [id]);

			for (const t of tags) {
				const [tagResult] = await conn.query(
					"INSERT INTO tags (tag_name) VALUES (?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)",
					[t]
				);
				const tagId = tagResult && typeof tagResult === "object" ? tagResult.insertId : undefined;
				if (tagId) {
					await conn.query("INSERT IGNORE INTO image_tags (image_id, tag_id) VALUES (?, ?)", [id, tagId]);
				}
			}

			await conn.commit();
			return res.json({ message: "标签已更新", tags });
		} catch (err) {
			try {
				if (conn) await conn.rollback();
			} catch {}
			console.error("update image tags failed:", err);
			return res.status(500).json({ message: "更新标签失败" });
		} finally {
			if (conn) conn.release();
		}
	});

	async function handleUploadImage(req, res) {
		try {
			const userId = req.user?.sub;
			if (!req.file) {
				return res.status(400).json({ message: "请选择要上传的图片" });
			}

			const description = normalizeUserDescription(req.body?.description);
			const userTags = parseUserTags(req.body?.tags);

			const filePath = `/uploads/${userId}/${req.file.filename}`;
			const originalAbsPath = path.join(uploadsRoot, String(userId), req.file.filename);

			let thumbnailPath = filePath;
			let exifTime = null;
			let exifLocation = null;
			let resolution = null;
			let effectiveW = null;
			let effectiveH = null;
			let autoTags = [];
			try {
				const base = sharp(originalAbsPath, { failOnError: false });
				const metadata = await base.metadata();

				// Basic resolution + orientation-aware dims
				const w = typeof metadata?.width === "number" ? metadata.width : null;
				const h = typeof metadata?.height === "number" ? metadata.height : null;
				const orientation = typeof metadata?.orientation === "number" ? metadata.orientation : null;
				const rotated = orientation && orientation >= 5 && orientation <= 8;
				effectiveW = rotated && w && h ? h : w;
				effectiveH = rotated && w && h ? w : h;
				if (w && h) resolution = `${w}x${h}`;

				// Parse EXIF (time/gps) for auxiliary info + tags
				try {
					const exif = await exifr.parse(originalAbsPath, {
						exif: true,
						tiff: true,
						ifd0: true,
						gps: true,
					});
					const dt = exif?.DateTimeOriginal || exif?.CreateDate || exif?.ModifyDate;
					if (dt instanceof Date && !Number.isNaN(dt.getTime())) exifTime = dt;
					const lat = typeof exif?.latitude === "number" ? exif.latitude : typeof exif?.GPSLatitude === "number" ? exif.GPSLatitude : null;
					const lon = typeof exif?.longitude === "number" ? exif.longitude : typeof exif?.GPSLongitude === "number" ? exif.GPSLongitude : null;
					const hasGps = typeof lat === "number" && typeof lon === "number";
					if (hasGps) {
						exifLocation = `${lat.toFixed(6)},${lon.toFixed(6)}`;
					}
					autoTags = buildAutoTags({
						effectiveW,
						effectiveH,
						exifTime,
						hasGps,
					});

					// Best-effort reverse geocoding (optional). Requires BAIDU_MAP_AK in env.
					if (hasGps) {
						try {
							const geo = await baiduReverseGeocode({ lat, lon });
							const locTags = buildBaiduLocationTags(geo);
							if (Array.isArray(locTags) && locTags.length > 0) autoTags.push(...locTags);
						} catch (geoErr) {
							// Ignore network/geocode failures
						}
					}
				} catch (exifErr) {
					// EXIF is optional; ignore parsing failures
					autoTags = buildAutoTags({ effectiveW, effectiveH, exifTime: null, hasGps: false });
				}

				const maxSide = pickThumbnailMaxSide(metadata);

				const thumbnailFilename = `thumb-${maxSide}-${req.file.filename}`;
				const thumbnailAbsPath = path.join(uploadsRoot, String(userId), thumbnailFilename);
				thumbnailPath = `/uploads/${userId}/${thumbnailFilename}`;

				let pipeline = sharp(originalAbsPath, { failOnError: false })
					.rotate()
					.resize({
						width: maxSide,
						height: maxSide,
						fit: "inside",
						withoutEnlargement: true,
					});

				if (metadata?.format === "jpeg" || metadata?.format === "jpg") {
					pipeline = pipeline.jpeg({ quality: 82, mozjpeg: true });
				} else if (metadata?.format === "png") {
					pipeline = pipeline.png({ compressionLevel: 9, adaptiveFiltering: true });
				} else if (metadata?.format === "webp") {
					pipeline = pipeline.webp({ quality: 80 });
				}
        
				await pipeline.toFile(thumbnailAbsPath);
			} catch (thumbErr) {
				console.error("generate thumbnail failed:", thumbErr);
				thumbnailPath = filePath;
			}

			// Insert image + tags (auto + user) (transactional best-effort)
			const conn = await db.getConnection();
			try {
				await conn.beginTransaction();
				const [result] = await conn.query(
					"INSERT INTO images (user_id, file_path, thumbnail_path, exif_time, exif_location, resolution, description) VALUES (?, ?, ?, ?, ?, ?, ?)",
					[userId, filePath, thumbnailPath, toMysqlDatetime(exifTime), exifLocation, resolution, description]
				);

				const imageId = result && typeof result === "object" ? result.insertId : undefined;
				const mergedTags = [];
				if (Array.isArray(autoTags)) mergedTags.push(...autoTags);
				if (Array.isArray(userTags)) mergedTags.push(...userTags);
        console.log("Tags:", mergedTags);
				if (imageId && mergedTags.length > 0) {
					const seen = new Set();
					for (const rawTag of mergedTags) {
						const tag = typeof rawTag === "string" ? rawTag.trim() : "";
						if (!tag) continue;
						const normalized = tag.slice(0, 50);
						if (!normalized) continue;
						if (seen.has(normalized)) continue;
						seen.add(normalized);
						if (!tag) continue;
						const [tagResult] = await conn.query(
							"INSERT INTO tags (tag_name) VALUES (?) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)",
							[normalized]
						);
						const tagId = tagResult && typeof tagResult === "object" ? tagResult.insertId : undefined;
						if (tagId) {
							await conn.query("INSERT IGNORE INTO image_tags (image_id, tag_id) VALUES (?, ?)", [imageId, tagId]);
						}
					}
				}

				await conn.commit();
				return res.json({
					message: "上传成功",
				});
			} catch (dbErr) {
				await conn.rollback();
				throw dbErr;
			} finally {
				conn.release();
			}
		} catch (err) {
			console.error("upload image failed:", err);
			return res.status(500).json({ message: "上传失败，请稍后重试" });
		}
	}

	router.post("/images", requireAuth, upload.single("image"), handleUploadImage);

	return router;
}

module.exports = createApiRouter;

