/**
 * BỘ SDK JAVASCRIPT TÍCH HỢP KHÔNG GIAN THỰC TẾ ẢO VR360 NGHỆ AN
 * Chuẩn hóa "Cắm-là-Chạy" cho Web Nguồn `du_lich` (nhận trực tiếp targetType, targetId, targetTitle, scene, lang)
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.NgheAnVR360 = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  class NgheAnVR360 {
    constructor(options = {}) {
      // Mặc định dùng đường dẫn tương đối "" khi chạy cùng domain/proxy để không bao giờ gãy cổng
      this.baseUrl = options.baseUrl ? String(options.baseUrl).replace(/\/+$/, "") : "";
      // Public API reads can be called cross-origin with the server's wildcard CORS policy.
      // Same-origin calls still carry the admin session cookie for local editing.
      this.credentials = options.credentials || "same-origin";
    }

    async _fetchJson(path, init = {}) {
      const res = await fetch(`${this.baseUrl}${path}`, {
        credentials: this.credentials,
        ...init
      });
      const data = await res.json();
      if (!res.ok || data.ok === false) {
        throw new Error((data && data.error) || `HTTP ${res.status}`);
      }
      return data;
    }

    /**
     * Endpoint trung tâm cho Web Nguồn `du_lich`:
     * vr.resolve({ targetType: "destination", targetId: "4279", targetTitle: "...", scene: "...", lang: "vi" })
     */
    resolve(params = {}) {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
      });
      return this._fetchJson(`/api/v1/vr360/resolve?${qs.toString()}`);
    }

    /** Kiểm tra phiên đăng nhập Admin từ cookie `admin_session` của web nguồn */
    getAuthStatus() {
      return this._fetchJson("/api/v1/vr360/auth-status");
    }

    /** Lấy danh sách Tour VR360 (hỗ trợ targetType, targetId, maThucThe, csdlUid, q, commune, lang) */
    getTours(filters = {}) {
      const qs = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
      });
      const suffix = qs.toString() ? `?${qs.toString()}` : "";
      return this._fetchJson(`/api/v1/vr360/tours${suffix}`);
    }

    /** Lấy chi tiết cảnh 360°, góc nhìn chuẩn hóa [-180,180] & hotspot liên kết */
    getTourDetail(idOrTourKey, lang = "vi") {
      if (String(idOrTourKey).includes("/")) {
        return this._fetchJson(
          `/api/v1/vr360/tours/detail?tour=${encodeURIComponent(idOrTourKey)}&lang=${encodeURIComponent(lang)}`
        );
      }
      return this._fetchJson(
        `/api/v1/vr360/tours/${encodeURIComponent(idOrTourKey)}?lang=${encodeURIComponent(lang)}`
      );
    }

    /** Tra cứu gói tham quan 360° theo mã địa điểm */
    getPlace(uidOrTargetId, targetType = "") {
      const qs = targetType ? `?targetType=${encodeURIComponent(targetType)}` : "";
      return this._fetchJson(`/api/v1/vr360/places/${encodeURIComponent(uidOrTargetId)}${qs}`);
    }

    /** Tải tệp ảnh Panorama 360° (.jpg/.png/.webp) lên máy chủ */
    uploadPanorama(file) {
      const name = (file && file.name) || "panorama-360.jpg";
      return this._fetchJson(`/api/v1/vr360/scenes/upload?name=${encodeURIComponent(name)}`, {
        method: "POST",
        headers: { "Content-Type": (file && file.type) || "application/octet-stream" },
        body: file
      });
    }

    /** Thêm cảnh 360° bổ sung, điểm nối hoặc điểm thông tin (info-spot) trên ảnh 360° */
    addScene(payload) {
      return this._fetchJson("/api/v1/vr360/scenes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    }

    /** Chỉnh sửa thông tin cảnh 360°, điểm nối hoặc cấu hình tour */
    updateItem(payload) {
      return this._fetchJson("/api/v1/vr360/scenes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
    }

    /** Xóa / ẩn cảnh 360°, xóa / ẩn điểm nối hoặc khôi phục mặc định */
    deleteCustomItem({ tourKey, sceneName, hotspotId, restoreDefaults }) {
      const qs = new URLSearchParams({ tourKey });
      if (sceneName) qs.set("sceneName", sceneName);
      if (hotspotId) qs.set("hotspotId", hotspotId);
      if (restoreDefaults) qs.set("restoreDefaults", "1");
      return this._fetchJson(`/api/v1/vr360/scenes?${qs.toString()}`, { method: "DELETE" });
    }

    exportBundle() {
      return this._fetchJson("/api/v1/vr360/bundle/export");
    }

    importBundle(bundle) {
      return this._fetchJson("/api/v1/vr360/bundle/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bundle })
      });
    }

    /** Tạo URL nhúng iframe trực tiếp (nhận thẳng targetType, targetId, targetTitle, scene, lang, chromeless, readOnly) */
    buildEmbedUrl({
      targetType,
      targetId,
      targetTitle,
      maThucThe,
      id,
      tour,
      uid,
      scene,
      mode,
      lang,
      autoRotate = true,
      readOnly,
      chromeless = false
    } = {}) {
      const qs = new URLSearchParams();
      if (targetType) qs.set("targetType", targetType);
      if (targetId !== undefined && targetId !== null && targetId !== "") qs.set("targetId", String(targetId));
      if (targetTitle) qs.set("targetTitle", targetTitle);
      if (maThucThe) qs.set("maThucThe", maThucThe);
      if (id) qs.set("id", id);
      if (tour) qs.set("tour", tour);
      if (uid) qs.set("uid", uid);
      if (scene) qs.set("scene", scene);
      if (mode) qs.set("mode", mode);
      if (lang) qs.set("lang", lang);
      if (autoRotate === false) qs.set("autorotate", "0");
      if (readOnly === true) qs.set("readonly", "1");
      else if (readOnly === false) qs.set("readonly", "0");
      if (chromeless) qs.set("chromeless", "1");
      return `${this.baseUrl}/vr360-embed.html?${qs.toString()}`;
    }

    /**
     * Nhúng trực tiếp trình xem VR360 vào phần tử DOM của web nguồn `du_lich`
     * Điều khiển 2 chiều đầy đủ: setScene, setZoom, setAutoRotate, setGyroscope, setLanguage, onTourLoaded, onSceneChange
     */
    mountViewer(containerOrSelector, options = {}) {
      const container =
        typeof containerOrSelector === "string"
          ? document.querySelector(containerOrSelector)
          : containerOrSelector;
      if (!container) throw new Error("Không tìm thấy phần tử DOM để nhúng trình xem VR360.");

      const iframe = document.createElement("iframe");
      iframe.src = this.buildEmbedUrl(options);
      iframe.style.width = options.width || "100%";
      iframe.style.height = options.height || "560px";
      iframe.style.border = "none";
      iframe.style.borderRadius = options.borderRadius || "16px";
      iframe.style.background = "#09090b";
      iframe.allow = "fullscreen; xr-spatial-tracking; gyroscope; accelerometer; autoplay";

      container.innerHTML = "";
      container.appendChild(iframe);

      const sceneListeners = new Set();
      const tourLoadedListeners = new Set();
      const tourUpdatedListeners = new Set();

      const onMsg = (ev) => {
        if (!ev.data || ev.data.source !== "nghean-vr360") return;
        if (ev.data.event === "sceneChanged") {
          sceneListeners.forEach((fn) => fn(ev.data));
        } else if (ev.data.event === "tourLoaded") {
          tourLoadedListeners.forEach((fn) => fn(ev.data));
        } else if (ev.data.event === "tourUpdated") {
          tourUpdatedListeners.forEach((fn) => fn(ev.data));
        }
      };
      window.addEventListener("message", onMsg);

      const post = (payload) => iframe.contentWindow?.postMessage({ target: "nghean-vr360", ...payload }, "*");

      return {
        iframe,
        setScene(sceneName) {
          post({ action: "loadScene", sceneName });
        },
        prefetchScene(sceneName) {
          post({ action: "prefetchScene", sceneName });
        },
        setZoom(hfov) {
          post({ action: "setZoom", hfov });
        },
        setAddPointMode(enabled = true) {
          post({ action: "setPlacingSpotMode", enabled: Boolean(enabled) });
        },
        openEditSceneDialog(sceneName = "") {
          post({ action: "openEditSceneDialog", sceneName });
        },
        deleteScene(sceneName = "") {
          post({ action: "deleteScene", sceneName });
        },
        restoreTourDefaults() {
          post({ action: "restoreTourDefaults" });
        },
        setAutoRotate(enabled) {
          post({ action: "setAutoRotate", enabled: Boolean(enabled) });
        },
        setGyroscope(enabled) {
          post({ action: "setGyroscope", enabled: Boolean(enabled) });
        },
        setLanguage(lang) {
          post({ action: "setLanguage", lang });
        },
        onTourLoaded(callback) {
          if (typeof callback === "function") tourLoadedListeners.add(callback);
          return () => tourLoadedListeners.delete(callback);
        },
        onTourUpdated(callback) {
          if (typeof callback === "function") tourUpdatedListeners.add(callback);
          return () => tourUpdatedListeners.delete(callback);
        },
        onSceneChange(callback) {
          if (typeof callback === "function") sceneListeners.add(callback);
          return () => sceneListeners.delete(callback);
        },
        destroy() {
          window.removeEventListener("message", onMsg);
          iframe.remove();
        }
      };
    }
  }

  return NgheAnVR360;
});
