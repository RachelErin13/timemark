(() => {
  "use strict";

  const STORAGE_FAVS_KEY = "timemark_studio_fav_locations_v1";

  const state = {
    sourceImage: null,
    logoImage: null,
    uploadTimestamp: null,
    exifTimestamp: null,
    exifCoords: null,
    timeMode: "upload", // "upload" | "now" | "exif" | "manual"
    locationMode: "none", // "none" | "manual" | "gmaps"
    stream: null,
    facingMode: "environment",
    favorites: [],
  };

  // DOM Elements
  const el = {
    btnUploadHeader: document.getElementById("btnUploadHeader"),
    btnCameraHeader: document.getElementById("btnCameraHeader"),
    btnDownload: document.getElementById("btnDownload"),
    btnDownloadPanel: document.getElementById("btnDownloadPanel"),
    btnToggleExpand: document.getElementById("btnToggleExpand"),
    previewPane: document.getElementById("previewPane"),
    mobileTabs: document.getElementById("mobileTabs"),
    btnChooseFile: document.getElementById("btnChooseFile"),
    btnStartCamera: document.getElementById("btnStartCamera"),
    btnSwitchCamera: document.getElementById("btnSwitchCamera"),
    btnCapture: document.getElementById("btnCapture"),
    btnCloseCamera: document.getElementById("btnCloseCamera"),
    tabPhoto: document.getElementById("tabPhoto"),
    tabCamera: document.getElementById("tabCamera"),

    dropZone: document.getElementById("dropZone"),
    emptyState: document.getElementById("emptyState"),
    cameraBox: document.getElementById("cameraBox"),
    cameraVideo: document.getElementById("cameraVideo"),
    previewCanvas: document.getElementById("previewCanvas"),
    fileInput: document.getElementById("fileInput"),
    logoInput: document.getElementById("logoInput"),
    imageMetaInfo: document.getElementById("imageMetaInfo"),
    statusMsg: document.getElementById("statusMsg"),

    exportFormat: document.getElementById("exportFormat"),
    jpegQuality: document.getElementById("jpegQuality"),
    jpegQualityVal: document.getElementById("jpegQualityVal"),

    // Time controls
    timeSourceBadge: document.getElementById("timeSourceBadge"),
    btnUseUploadTime: document.getElementById("btnUseUploadTime"),
    btnUseNow: document.getElementById("btnUseNow"),
    btnUseExifTime: document.getElementById("btnUseExifTime"),
    inputDate: document.getElementById("inputDate"),
    inputTime: document.getElementById("inputTime"),
    dateFormat: document.getElementById("dateFormat"),
    inputTimezone: document.getElementById("inputTimezone"),
    showSeconds: document.getElementById("showSeconds"),
    use24Hour: document.getElementById("use24Hour"),

    // Location controls (3 modes: Kosong / Manual / Link GMaps)
    locationModeBadge: document.getElementById("locationModeBadge"),
    locationModeSwitch: document.getElementById("locationModeSwitch"),
    locNoneInfo: document.getElementById("locNoneInfo"),
    locFieldsBox: document.getElementById("locFieldsBox"),
    gmapsBox: document.getElementById("gmapsBox"),
    inputGmapsLink: document.getElementById("inputGmapsLink"),
    btnParseGmaps: document.getElementById("btnParseGmaps"),
    gmapsShortHelper: document.getElementById("gmapsShortHelper"),
    gmapsHelperText: document.getElementById("gmapsHelperText"),
    btnOpenShortLink: document.getElementById("btnOpenShortLink"),
    btnSaveFavLocation: document.getElementById("btnSaveFavLocation"),
    favLocationsList: document.getElementById("favLocationsList"),
    inputPlaceTitle: document.getElementById("inputPlaceTitle"),
    inputAddress: document.getElementById("inputAddress"),
    inputLat: document.getElementById("inputLat"),
    inputLng: document.getElementById("inputLng"),
    inputNote: document.getElementById("inputNote"),
    coordFormat: document.getElementById("coordFormat"),

    // Style controls
    templateStyle: document.getElementById("templateStyle"),
    watermarkPos: document.getElementById("watermarkPos"),
    watermarkScale: document.getElementById("watermarkScale"),
    scaleVal: document.getElementById("scaleVal"),
    bgOpacity: document.getElementById("bgOpacity"),
    opacityVal: document.getElementById("opacityVal"),
    accentColor: document.getElementById("accentColor"),
    inputTag: document.getElementById("inputTag"),
    showMinimap: document.getElementById("showMinimap"),
    showTag: document.getElementById("showTag"),
    btnUploadLogo: document.getElementById("btnUploadLogo"),
    btnRemoveLogo: document.getElementById("btnRemoveLogo"),
  };

  // ---------- Helpers ----------
  function setStatus(msg) {
    el.statusMsg.textContent = msg;
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function detectLocalTimezoneLabel() {
    const offsetMin = -new Date().getTimezoneOffset();
    if (offsetMin === 420) return "WIB";
    if (offsetMin === 480) return "WITA";
    if (offsetMin === 540) return "WIT";
    const sign = offsetMin >= 0 ? "+" : "-";
    const absH = Math.floor(Math.abs(offsetMin) / 60);
    return `UTC${sign}${absH}`;
  }

  function applyDateToInputs(dateObj, mode, label) {
    if (!dateObj || Number.isNaN(dateObj.getTime())) return;
    const yyyy = dateObj.getFullYear();
    const mm = pad2(dateObj.getMonth() + 1);
    const dd = pad2(dateObj.getDate());
    const hh = pad2(dateObj.getHours());
    const min = pad2(dateObj.getMinutes());
    const ss = pad2(dateObj.getSeconds());

    el.inputDate.value = `${yyyy}-${mm}-${dd}`;
    el.inputTime.value = `${hh}:${min}:${ss}`;
    state.timeMode = mode;
    el.timeSourceBadge.textContent = label;

    el.btnUseUploadTime.classList.toggle("active", mode === "upload");
    el.btnUseNow.classList.toggle("active", mode === "now");
    el.btnUseExifTime.classList.toggle("active", mode === "exif");
    renderCanvas();
  }

  function getSelectedDateObject() {
    const dateVal = el.inputDate.value;
    const timeVal = el.inputTime.value || "00:00:00";
    if (!dateVal) return new Date();
    const parts = timeVal.split(":");
    const hh = parts[0] || "00";
    const mm = parts[1] || "00";
    const ss = parts[2] || "00";
    const parsed = new Date(`${dateVal}T${pad2(hh)}:${pad2(mm)}:${pad2(ss)}`);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  }

  function formatDisplayDate(d) {
    const daysId = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const monthsId = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    const monthsEn = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const yyyy = d.getFullYear();
    const m = d.getMonth();
    const dd = d.getDate();
    const fmt = el.dateFormat.value;

    if (fmt === "id-slash") return `${pad2(dd)}/${pad2(m + 1)}/${yyyy}`;
    if (fmt === "iso") return `${yyyy}-${pad2(m + 1)}-${pad2(dd)}`;
    if (fmt === "en-short") return `${monthsEn[m]} ${dd}, ${yyyy}`;
    return `${daysId[d.getDay()]}, ${dd} ${monthsId[m]} ${yyyy}`;
  }

  function formatDisplayTime(d) {
    let hh = d.getHours();
    const mm = pad2(d.getMinutes());
    const ss = pad2(d.getSeconds());
    const showSec = el.showSeconds.checked;
    const is24 = el.use24Hour.checked;
    const tz = el.inputTimezone.value.trim();

    let suffix = "";
    if (!is24) {
      suffix = hh >= 12 ? " PM" : " AM";
      hh = hh % 12 || 12;
    }

    const base = showSec ? `${pad2(hh)}:${mm}:${ss}` : `${pad2(hh)}:${mm}`;
    return `${base}${suffix}${tz ? " " + tz : ""}`;
  }

  function toDMS(deg, isLat) {
    const abs = Math.abs(deg);
    const d = Math.floor(abs);
    const mFloat = (abs - d) * 60;
    const m = Math.floor(mFloat);
    const s = ((mFloat - m) * 60).toFixed(1);
    const dir = isLat ? (deg >= 0 ? "N" : "S") : (deg >= 0 ? "E" : "W");
    return `${d}°${pad2(m)}'${s}"${dir}`;
  }

  function formatCoordsText() {
    const mode = el.coordFormat.value;
    if (mode === "hide") return "";
    const lat = parseFloat(el.inputLat.value);
    const lng = parseFloat(el.inputLng.value);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return "";
    if (mode === "dms") return `${toDMS(lat, true)}  ${toDMS(lng, false)}`;
    return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  }

  // ---------- EXIF Reader (Offline-Safe for JPEG) ----------
  function parseExifFromDataUrl(dataUrl) {
    state.exifTimestamp = null;
    state.exifCoords = null;
    el.btnUseExifTime.disabled = true;

    if (typeof piexif === "undefined") return;
    if (!dataUrl.startsWith("data:image/jpeg") && !dataUrl.startsWith("data:image/jpg")) return;

    try {
      const exifObj = piexif.load(dataUrl);
      const dtStr =
        (exifObj["Exif"] && exifObj["Exif"][piexif.ExifIFD.DateTimeOriginal]) ||
        (exifObj["0th"] && exifObj["0th"][piexif.ImageIFD.DateTime]);

      if (dtStr && typeof dtStr === "string") {
        // Format: "YYYY:MM:DD HH:MM:SS"
        const match = dtStr.match(/^(\d{4}):(\d{2}):(\d{2})\s+(\d{2}):(\d{2}):(\d{2})/);
        if (match) {
          const d = new Date(
            Number(match[1]),
            Number(match[2]) - 1,
            Number(match[3]),
            Number(match[4]),
            Number(match[5]),
            Number(match[6])
          );
          if (!Number.isNaN(d.getTime())) {
            state.exifTimestamp = d;
            el.btnUseExifTime.disabled = false;
          }
        }
      }

      const gps = exifObj["GPS"];
      if (gps && gps[piexif.GPSIFD.GPSLatitude] && gps[piexif.GPSIFD.GPSLongitude]) {
        const toDeg = (arr) => arr[0][0] / arr[0][1] + arr[1][0] / arr[1][1] / 60 + arr[2][0] / arr[2][1] / 3600;
        let lat = toDeg(gps[piexif.GPSIFD.GPSLatitude]);
        let lng = toDeg(gps[piexif.GPSIFD.GPSLongitude]);
        if (gps[piexif.GPSIFD.GPSLatitudeRef] === "S") lat = -lat;
        if (gps[piexif.GPSIFD.GPSLongitudeRef] === "W") lng = -lng;
        if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
          state.exifCoords = { lat, lng };
        }
      }
    } catch (_) {
      // Abaikan jika foto tidak memiliki EXIF valid
    }
  }

  // ---------- Load Image (Upload / Drag & Drop / Camera) ----------
  function loadImageFromSource(dataUrl, labelName, isUploadMoment) {
    const img = new Image();
    img.onload = () => {
      state.sourceImage = img;

      // Kunci fitur permintaan user: jam otomatis sesuai waktu upload!
      const moment = new Date();
      state.uploadTimestamp = moment;
      applyDateToInputs(moment, "upload", isUploadMoment ? "Waktu Upload" : "Waktu Jepret");

      if (isUploadMoment) {
        parseExifFromDataUrl(dataUrl);
      } else {
        state.exifTimestamp = null;
        el.btnUseExifTime.disabled = true;
      }

      el.emptyState.classList.add("hidden");
      el.cameraBox.classList.add("hidden");
      el.previewCanvas.classList.remove("hidden");
      el.dropZone.classList.add("has-image");
      el.dropZone.classList.remove("camera-active");
      el.previewPane.classList.add("sticky-preview");
      el.btnToggleExpand.classList.remove("hidden");
      el.btnDownload.disabled = false;
      if (el.btnDownloadPanel) el.btnDownloadPanel.disabled = false;
      el.tabPhoto.classList.add("active");
      el.tabCamera.classList.remove("active");

      el.imageMetaInfo.textContent = `${labelName} • ${img.naturalWidth} × ${img.naturalHeight} px`;
      setStatus(
        isUploadMoment
          ? "Foto di-upload: jam otomatis diset ke waktu upload sekarang (bisa diedit bebas)."
          : "Foto dijepret dari kamera."
      );
      renderCanvas();
    };
    img.src = dataUrl;
  }

  function handleFileSelected(file) {
    if (!file || !file.type.startsWith("image/")) {
      setStatus("Pilih file gambar yang valid (JPG, PNG, WebP).");
      return;
    }
    stopCamera();
    const reader = new FileReader();
    reader.onload = (e) => {
      loadImageFromSource(e.target.result, file.name, true);
    };
    reader.readAsDataURL(file);
  }

  // ---------- Camera ----------
  async function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus("Kamera tidak didukung di browser ini atau butuh localhost/HTTPS.");
      return;
    }
    stopCamera();
    try {
      state.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: state.facingMode, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      el.cameraVideo.srcObject = state.stream;
      el.emptyState.classList.add("hidden");
      el.previewCanvas.classList.add("hidden");
      el.cameraBox.classList.remove("hidden");
      el.dropZone.classList.add("camera-active");
      el.previewPane.classList.remove("sticky-preview");
      el.btnToggleExpand.classList.add("hidden");
      el.tabCamera.classList.add("active");
      el.tabPhoto.classList.remove("active");
      setStatus("Kamera aktif. Tekan tombol merah untuk jepret.");
    } catch (err) {
      setStatus("Gagal membuka kamera: " + err.message);
    }
  }

  function stopCamera() {
    if (state.stream) {
      state.stream.getTracks().forEach((t) => t.stop());
      state.stream = null;
    }
    el.cameraBox.classList.add("hidden");
    el.dropZone.classList.remove("camera-active");
    if (state.sourceImage) {
      el.previewCanvas.classList.remove("hidden");
      el.previewPane.classList.toggle("sticky-preview", !el.dropZone.classList.contains("expanded"));
      el.btnToggleExpand.classList.remove("hidden");
    } else {
      el.emptyState.classList.remove("hidden");
    }
    el.tabPhoto.classList.add("active");
    el.tabCamera.classList.remove("active");
  }

  function captureFromCamera() {
    const video = el.cameraVideo;
    if (!video.videoWidth || !video.videoHeight) return;
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = video.videoWidth;
    tempCanvas.height = video.videoHeight;
    const tCtx = tempCanvas.getContext("2d");
    tCtx.drawImage(video, 0, 0);
    const dataUrl = tempCanvas.toDataURL("image/jpeg", 0.96);
    stopCamera();
    loadImageFromSource(dataUrl, "Kamera.jpg", false);
  }

  // ---------- 3-Mode Location & Google Maps Link Parser ----------
  function setLocationMode(mode) {
    state.locationMode = mode;
    const labels = {
      none: "Kosong",
      manual: "Alamat Manual",
      gmaps: "Link GMaps",
    };
    el.locationModeBadge.textContent = labels[mode] || "Kosong";

    if (el.locationModeSwitch) {
      el.locationModeSwitch.querySelectorAll(".mode-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-loc-mode") === mode);
      });
    }

    const isNone = mode === "none";
    el.locNoneInfo.classList.toggle("hidden", !isNone);
    el.locFieldsBox.classList.toggle("hidden", isNone);
    el.gmapsBox.classList.toggle("hidden", mode !== "gmaps");
    renderCanvas();
  }

  function formatPhotonProps(p) {
    if (!p) return "";
    const parts = [
      p.name,
      p.street ? (p.housenumber ? `${p.street} No. ${p.housenumber}` : p.street) : "",
      p.district || p.suburb || p.locality,
      p.city || p.county,
      p.state,
    ].filter(Boolean);
    return [...new Set(parts)].join(", ");
  }

  function parseGoogleMapsUrlDetails(rawText) {
    const text = rawText.trim();
    const result = {
      isShortLink: false,
      shortUrl: "",
      placeName: "",
      lat: null,
      lng: null,
      textQuery: "",
    };

    const shortMatch = text.match(/https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps)\/[^\s]+/i);
    if (shortMatch) {
      result.isShortLink = true;
      result.shortUrl = shortMatch[0];
    }

    // Ekstrak nama tempat dari URL: /maps/place/Nama+Tempat/@...
    const placeMatch = text.match(/\/maps\/place\/([^/@?]+)/i);
    if (placeMatch && placeMatch[1]) {
      try {
        result.placeName = decodeURIComponent(placeMatch[1].replace(/\+/g, " ")).trim();
      } catch (_) {
        result.placeName = placeMatch[1].replace(/\+/g, " ").trim();
      }
    }

    // Prioritaskan koordinat pin akurat (!3d...!4d...), lalu @lat,lng, lalu ?q=lat,lng, lalu angka koordinat polos
    const coordPatterns = [
      /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,
      /@(-?\d+\.\d+),(-?\d+\.\d+)/,
      /[?&](?:q|ll|center)=(-?\d+\.\d+),(-?\d+\.\d+)/,
      /^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$/,
    ];
    for (const re of coordPatterns) {
      const m = text.match(re);
      if (m) {
        const lat = parseFloat(m[1]);
        const lng = parseFloat(m[2]);
        if (!Number.isNaN(lat) && !Number.isNaN(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
          result.lat = lat;
          result.lng = lng;
          break;
        }
      }
    }

    if (result.lat === null) {
      const qMatch = text.match(/[?&]q=([^&]+)/i);
      if (qMatch && qMatch[1]) {
        try {
          result.textQuery = decodeURIComponent(qMatch[1].replace(/\+/g, " ")).trim();
        } catch (_) {
          result.textQuery = qMatch[1].replace(/\+/g, " ").trim();
        }
      }
    }

    return result;
  }

  async function reverseGeocode(lat, lng, preservePlaceTitle = false) {
    setStatus("Mengambil detail alamat dari koordinat...");

    try {
      const res = await fetch(`https://photon.komoot.io/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`);
      if (res.ok) {
        const data = await res.json();
        const feat = data && data.features && data.features[0];
        if (feat && feat.properties) {
          const formatted = formatPhotonProps(feat.properties);
          if (formatted) {
            el.inputAddress.value = formatted;
            if (!preservePlaceTitle && feat.properties.name && !el.inputPlaceTitle.value.trim()) {
              el.inputPlaceTitle.value = feat.properties.name;
            }
            renderCanvas();
            setStatus("Alamat berhasil diambil dari koordinat (masih bisa diedit manual).");
            return;
          }
        }
      }
    } catch (_) {}

    try {
      const res = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lng)}&localityLanguage=id`
      );
      if (res.ok) {
        const data = await res.json();
        const parts = [data.locality, data.city, data.principalSubdivision, data.countryName].filter(Boolean);
        const formatted = [...new Set(parts)].join(", ");
        if (formatted) {
          el.inputAddress.value = formatted;
          renderCanvas();
          setStatus("Alamat area berhasil diambil (bisa dilengkapi manual).");
          return;
        }
      }
    } catch (_) {}

    setStatus("Koordinat masuk. Alamat gagal diambil (mungkin offline) — silakan ketik alamat manual.");
  }

  function updateCoords(lat, lng, shouldReverse = true, preservePlaceTitle = false) {
    el.inputLat.value = Number(lat).toFixed(6);
    el.inputLng.value = Number(lng).toFixed(6);
    renderCanvas();
    if (shouldReverse) reverseGeocode(lat, lng, preservePlaceTitle);
  }

  function extractSharedTextBeforeUrl(rawText) {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !/^https?:\/\//i.test(l));
    if (!lines.length) return null;
    return {
      placeTitle: lines[0] || "",
      address: lines.slice(1).join(", ") || lines[0] || "",
    };
  }

  async function resolveShortGmapsViaServer(shortUrl) {
    if (!window.location.protocol.startsWith("http")) return null;
    try {
      const res = await fetch(`/api/resolve-gmaps?url=${encodeURIComponent(shortUrl)}`);
      if (!res.ok) return null;
      const data = await res.json();
      return data && data.resolvedUrl ? data.resolvedUrl : null;
    } catch (_) {
      return null;
    }
  }

  async function parseGoogleMapsLink() {
    const raw = el.inputGmapsLink.value.trim();
    el.gmapsShortHelper.classList.add("hidden");
    if (!raw) {
      setStatus("Tempel link Google Maps atau koordinat terlebih dahulu.");
      return;
    }

    let parsed = parseGoogleMapsUrlDetails(raw);

    // Jika teks Share dari aplikasi Google Maps menyertakan nama & alamat di baris atas
    const sharedText = extractSharedTextBeforeUrl(raw);
    if (sharedText && !parsed.placeName) {
      el.inputPlaceTitle.value = sharedText.placeTitle;
      if (sharedText.address && sharedText.address !== sharedText.placeTitle) {
        el.inputAddress.value = sharedText.address;
      }
      renderCanvas();
    }

    if (parsed.isShortLink && parsed.lat === null) {
      setStatus("Membuka short link Google Maps secara otomatis...");
      const resolvedUrl = await resolveShortGmapsViaServer(parsed.shortUrl);
      if (resolvedUrl) {
        parsed = parseGoogleMapsUrlDetails(resolvedUrl);
      } else {
        el.gmapsHelperText.textContent = window.location.protocol.startsWith("http")
          ? "Server resolve belum aktif (jalankan 'node server.js' di terminal) — atau buka link di tab baru lalu salin URL lengkapnya."
          : "Kamu membuka file langsung (file://), sehingga browser memblokir short link. Jalankan 'node server.js' di VS Code agar otomatis terbaca, atau buka link di tab baru lalu salin URL lengkapnya.";
        el.btnOpenShortLink.href = parsed.shortUrl;
        el.gmapsShortHelper.classList.remove("hidden");
        setStatus(
          sharedText
            ? "Nama/alamat dari teks Share diterapkan. Jalankan 'node server.js' untuk tarik koordinat otomatis."
            : "Buka short link di tab baru atau jalankan 'node server.js' agar langsung terbaca."
        );
        return;
      }
    }

    if (parsed.placeName) {
      el.inputPlaceTitle.value = parsed.placeName;
    }

    if (parsed.lat !== null && parsed.lng !== null) {
      updateCoords(parsed.lat, parsed.lng, true, Boolean(parsed.placeName));
      return;
    }

    if (parsed.textQuery) {
      el.inputPlaceTitle.value = parsed.textQuery;
      setStatus(`Mencari "${parsed.textQuery}"...`);
      try {
        const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(parsed.textQuery)}&limit=1`);
        if (res.ok) {
          const data = await res.json();
          const feat = data && data.features && data.features[0];
          if (feat && feat.geometry && feat.geometry.coordinates) {
            const [lon, lat] = feat.geometry.coordinates;
            const formatted = formatPhotonProps(feat.properties);
            if (formatted) el.inputAddress.value = formatted;
            updateCoords(lat, lon, false, true);
            setStatus("Lokasi dari link Google Maps berhasil diterapkan.");
            return;
          }
        }
      } catch (_) {}
      renderCanvas();
      setStatus("Nama tempat diambil dari link. Silakan lengkapi alamatnya secara manual.");
      return;
    }

    setStatus("Format link tidak dikenali. Pastikan berisi link google.com/maps/... atau koordinat (-6.2088, 106.8456).");
  }

  // ---------- Favorite Locations ----------
  function loadFavorites() {
    try {
      const raw = localStorage.getItem(STORAGE_FAVS_KEY);
      state.favorites = raw ? JSON.parse(raw) : [];
    } catch (_) {
      state.favorites = [];
    }
    renderFavorites();
  }

  function saveFavorites() {
    try {
      localStorage.setItem(STORAGE_FAVS_KEY, JSON.stringify(state.favorites));
    } catch (_) {
      // Ignore storage quota errors
    }
    renderFavorites();
  }

  function renderFavorites() {
    el.favLocationsList.innerHTML = "";
    if (!state.favorites.length) {
      el.favLocationsList.classList.add("hidden");
      return;
    }
    el.favLocationsList.classList.remove("hidden");

    state.favorites.forEach((fav, idx) => {
      const wrap = document.createElement("div");
      wrap.className = "fav-item";

      const applyBtn = document.createElement("button");
      applyBtn.type = "button";
      applyBtn.textContent = `⭐ ${fav.label}`;
      applyBtn.addEventListener("click", () => {
        el.inputPlaceTitle.value = fav.placeTitle || "";
        el.inputAddress.value = fav.address || "";
        el.inputLat.value = fav.lat || "";
        el.inputLng.value = fav.lng || "";
        if (state.locationMode === "none") {
          setLocationMode("manual");
        } else {
          renderCanvas();
        }
        setStatus(`Lokasi favorit "${fav.label}" diterapkan.`);
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "fav-del";
      delBtn.title = "Hapus favorit";
      delBtn.textContent = "✕";
      delBtn.addEventListener("click", () => {
        state.favorites.splice(idx, 1);
        saveFavorites();
      });

      wrap.appendChild(applyBtn);
      wrap.appendChild(delBtn);
      el.favLocationsList.appendChild(wrap);
    });
  }

  function addCurrentLocationToFavorites() {
    const title = el.inputPlaceTitle.value.trim();
    const addr = el.inputAddress.value.trim();
    const label = title || (addr ? addr.split(",")[0].slice(0, 22) : `Titik ${state.favorites.length + 1}`);
    state.favorites.unshift({
      label,
      placeTitle: title,
      address: addr,
      lat: el.inputLat.value.trim(),
      lng: el.inputLng.value.trim(),
    });
    state.favorites = state.favorites.slice(0, 8);
    saveFavorites();
    setStatus(`Lokasi "${label}" disimpan ke favorit.`);
  }

  // ---------- Canvas Watermark Renderer ----------
  function wrapTextLines(ctx, text, maxWidth) {
    if (!text) return [];
    const paragraphs = text.split(/\r?\n/);
    const lines = [];
    for (const para of paragraphs) {
      const words = para.trim().split(/\s+/);
      if (!words[0]) continue;
      let current = words[0];
      for (let i = 1; i < words.length; i++) {
        const test = current + " " + words[i];
        if (ctx.measureText(test).width <= maxWidth) {
          current = test;
        } else {
          lines.push(current);
          current = words[i];
        }
      }
      lines.push(current);
    }
    return lines;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  // Stylized vector minimap (offline-safe & bebas CORS canvas taint)
  function drawVectorMinimap(ctx, x, y, size, accentColor) {
    ctx.save();
    drawRoundedRect(ctx, x, y, size, size, size * 0.12);
    ctx.clip();

    // Map base
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(x, y, size, size);

    // Subtle blocks & roads
    ctx.fillStyle = "#293548";
    ctx.fillRect(x + size * 0.08, y + size * 0.1, size * 0.34, size * 0.28);
    ctx.fillRect(x + size * 0.52, y + size * 0.14, size * 0.38, size * 0.3);
    ctx.fillRect(x + size * 0.12, y + size * 0.54, size * 0.36, size * 0.34);
    ctx.fillRect(x + size * 0.58, y + size * 0.56, size * 0.32, size * 0.3);

    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = Math.max(1.5, size * 0.03);
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.45);
    ctx.lineTo(x + size, y + size * 0.48);
    ctx.moveTo(x + size * 0.46, y);
    ctx.lineTo(x + size * 0.49, y + size);
    ctx.stroke();

    // Radar halo
    const cx = x + size * 0.5;
    const cy = y + size * 0.5;
    ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.24, 0, Math.PI * 2);
    ctx.fill();

    // Location pin
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(cx, cy - size * 0.06, size * 0.11, Math.PI, 0, false);
    ctx.lineTo(cx, cy + size * 0.14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(cx, cy - size * 0.06, size * 0.042, 0, Math.PI * 2);
    ctx.fill();

    // Compass "N" badge
    ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
    ctx.fillRect(x + size * 0.08, y + size * 0.08, size * 0.22, size * 0.18);
    ctx.fillStyle = "#f8fafc";
    ctx.font = `700 ${Math.round(size * 0.13)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", x + size * 0.19, y + size * 0.175);

    ctx.restore();

    // Border
    ctx.save();
    drawRoundedRect(ctx, x, y, size, size, size * 0.12);
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = Math.max(1, size * 0.02);
    ctx.stroke();
    ctx.restore();
  }

  function renderCanvas() {
    const img = state.sourceImage;
    if (!img) return;

    const canvas = el.previewCanvas;
    const ctx = canvas.getContext("2d");
    const W = img.naturalWidth;
    const H = img.naturalHeight;

    canvas.width = W;
    canvas.height = H;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(img, 0, 0, W, H);

    const baseUnit = Math.min(W, H);
    const scale = Number(el.watermarkScale.value) / 100;
    const unit = Math.max(240, baseUnit) * 0.028 * scale;

    const template = el.templateStyle.value;
    const pos = el.watermarkPos.value;
    const opacity = Number(el.bgOpacity.value) / 100;
    const accent = el.accentColor.value || "#facc15";
    const hasLocation = state.locationMode !== "none";
    const showMini = hasLocation && el.showMinimap.checked;
    const showTag = el.showTag.checked && el.inputTag.value.trim().length > 0;
    const tagText = el.inputTag.value.trim().toUpperCase();

    const selectedDate = getSelectedDateObject();
    const timeText = formatDisplayTime(selectedDate);
    const dateText = formatDisplayDate(selectedDate);
    const placeTitle = hasLocation ? el.inputPlaceTitle.value.trim() : "";
    const addressRaw = hasLocation ? el.inputAddress.value.trim() : "";
    const coordsText = hasLocation ? formatCoordsText() : "";
    const noteText = hasLocation ? el.inputNote.value.trim() : "";

    const margin = unit * 1.1;
    const pad = unit * 0.85;
    const maxCardWidth = Math.min(W - margin * 2, Math.max(W * 0.62, unit * 22));
    const miniSize = showMini ? unit * 4.2 : 0;
    const miniGap = showMini ? unit * 0.8 : 0;
    const logoSize = state.logoImage ? unit * 1.65 : 0;

    const fontFamily = '"Segoe UI", system-ui, -apple-system, sans-serif';
    const timeFont = `800 ${Math.round(unit * 1.75)}px ${fontFamily}`;
    const dateFont = `600 ${Math.round(unit * 0.88)}px ${fontFamily}`;
    const titleFont = `700 ${Math.round(unit * 0.92)}px ${fontFamily}`;
    const bodyFont = `500 ${Math.round(unit * 0.78)}px ${fontFamily}`;
    const metaFont = `600 ${Math.round(unit * 0.7)}px ${fontFamily}`;

    const textMaxWidth = Math.max(unit * 10, maxCardWidth - pad * 2 - miniSize - miniGap - unit * 0.6);

    ctx.font = titleFont;
    const titleLines = placeTitle ? wrapTextLines(ctx, placeTitle, textMaxWidth) : [];
    ctx.font = bodyFont;
    const addrLines = addressRaw ? wrapTextLines(ctx, addressRaw, textMaxWidth) : [];
    ctx.font = metaFont;
    const coordLines = coordsText ? [coordsText] : [];
    const noteLines = noteText ? wrapTextLines(ctx, `Catatan: ${noteText}`, textMaxWidth) : [];

    // Hitung lebar aktual teks agar box pas & rapi
    let measuredTextWidth = 0;
    ctx.font = timeFont;
    measuredTextWidth = Math.max(measuredTextWidth, ctx.measureText(timeText).width);
    ctx.font = dateFont;
    measuredTextWidth = Math.max(measuredTextWidth, ctx.measureText(dateText).width);
    ctx.font = titleFont;
    titleLines.forEach((l) => (measuredTextWidth = Math.max(measuredTextWidth, ctx.measureText(l).width)));
    ctx.font = bodyFont;
    addrLines.forEach((l) => (measuredTextWidth = Math.max(measuredTextWidth, ctx.measureText(l).width)));
    ctx.font = metaFont;
    coordLines.forEach((l) => (measuredTextWidth = Math.max(measuredTextWidth, ctx.measureText(l).width)));
    noteLines.forEach((l) => (measuredTextWidth = Math.max(measuredTextWidth, ctx.measureText(l).width)));

    if (showTag) {
      measuredTextWidth = Math.max(measuredTextWidth, ctx.measureText(tagText).width + unit * 2.5);
    }

    const accentBarW = template === "timemark" ? unit * 0.28 : 0;
    const accentGap = template === "timemark" ? unit * 0.65 : 0;

    const timeLineH = unit * 1.95;
    const dateLineH = unit * 1.15;
    const titleLineH = unit * 1.15;
    const bodyLineH = unit * 1.02;
    const metaLineH = unit * 0.95;
    const tagRowH = showTag || state.logoImage ? Math.max(unit * 1.25, logoSize) + unit * 0.35 : 0;

    let textTotalH = tagRowH + timeLineH + dateLineH;
    if (titleLines.length) textTotalH += unit * 0.25 + titleLines.length * titleLineH;
    if (addrLines.length) textTotalH += unit * 0.15 + addrLines.length * bodyLineH;
    if (coordLines.length) textTotalH += unit * 0.2 + coordLines.length * metaLineH;
    if (noteLines.length) textTotalH += unit * 0.15 + noteLines.length * metaLineH;

    const contentH = Math.max(textTotalH, miniSize);
    const boxW = Math.min(
      W - margin * 2,
      pad * 2 + miniSize + miniGap + accentBarW + accentGap + measuredTextWidth + unit * 0.4
    );
    const boxH = contentH + pad * 2;

    const isRight = pos.includes("right");
    const isTop = pos.includes("top");
    const boxX = isRight ? W - margin - boxW : margin;
    const boxY = isTop ? margin : H - margin - boxH;

    ctx.save();

    // Background Card
    if (template !== "minimal") {
      drawRoundedRect(ctx, boxX, boxY, boxW, boxH, template === "modern" ? unit * 0.75 : unit * 0.45);
      ctx.fillStyle = `rgba(10, 15, 28, ${opacity})`;
      ctx.fill();

      if (template === "modern") {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
        ctx.lineWidth = Math.max(1, unit * 0.06);
        ctx.stroke();
      }
    } else {
      ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
      ctx.shadowBlur = unit * 0.45;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = unit * 0.1;
    }

    // Minimap position (kiri di dalam kartu)
    let cursorX = boxX + pad;
    if (showMini) {
      const miniY = boxY + (boxH - miniSize) / 2;
      drawVectorMinimap(ctx, cursorX, miniY, miniSize, accent);
      cursorX += miniSize + miniGap;
    }

    // Vertical Accent Bar (Timemark Classic)
    if (template === "timemark") {
      ctx.fillStyle = accent;
      drawRoundedRect(ctx, cursorX, boxY + pad, accentBarW, contentH, accentBarW / 2);
      ctx.fill();
      cursorX += accentBarW + accentGap;
    }

    let cursorY = boxY + pad;

    // Header Row: Tag badge + Optional custom logo
    if (showTag || state.logoImage) {
      let headerX = cursorX;
      if (state.logoImage) {
        const aspect = state.logoImage.naturalWidth / Math.max(1, state.logoImage.naturalHeight);
        const drawH = logoSize;
        const drawW = drawH * aspect;
        ctx.drawImage(state.logoImage, headerX, cursorY, drawW, drawH);
        headerX += drawW + unit * 0.5;
      }
      if (showTag) {
        ctx.font = `700 ${Math.round(unit * 0.62)}px ${fontFamily}`;
        const tw = ctx.measureText(tagText).width;
        const badgeW = tw + unit * 0.8;
        const badgeH = unit * 1.05;
        const badgeY = cursorY + (tagRowH - unit * 0.35 - badgeH) / 2;
        ctx.fillStyle = accent;
        drawRoundedRect(ctx, headerX, badgeY, badgeW, badgeH, badgeH / 2);
        ctx.fill();

        ctx.fillStyle = "#0f172a";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(tagText, headerX + badgeW / 2, badgeY + badgeH / 2 + 1);
      }
      cursorY += tagRowH;
    }

    ctx.textAlign = "left";
    ctx.textBaseline = "top";

    // Time
    ctx.font = timeFont;
    ctx.fillStyle = "#ffffff";
    ctx.fillText(timeText, cursorX, cursorY);
    cursorY += timeLineH;

    // Date
    ctx.font = dateFont;
    ctx.fillStyle = accent;
    ctx.fillText(dateText, cursorX, cursorY);
    cursorY += dateLineH;

    // Place Title
    if (titleLines.length) {
      cursorY += unit * 0.25;
      ctx.font = titleFont;
      ctx.fillStyle = "#ffffff";
      titleLines.forEach((line) => {
        ctx.fillText(line, cursorX, cursorY);
        cursorY += titleLineH;
      });
    }

    // Address
    if (addrLines.length) {
      cursorY += unit * 0.15;
      ctx.font = bodyFont;
      ctx.fillStyle = "rgba(241, 245, 249, 0.94)";
      addrLines.forEach((line) => {
        ctx.fillText(line, cursorX, cursorY);
        cursorY += bodyLineH;
      });
    }

    // Coordinates
    if (coordLines.length) {
      cursorY += unit * 0.2;
      ctx.font = metaFont;
      ctx.fillStyle = "rgba(148, 163, 184, 0.95)";
      coordLines.forEach((line) => {
        ctx.fillText(`📍 ${line}`, cursorX, cursorY);
        cursorY += metaLineH;
      });
    }

    // Note
    if (noteLines.length) {
      cursorY += unit * 0.15;
      ctx.font = metaFont;
      ctx.fillStyle = "rgba(226, 232, 240, 0.9)";
      noteLines.forEach((line) => {
        ctx.fillText(line, cursorX, cursorY);
        cursorY += metaLineH;
      });
    }

    ctx.restore();
  }

  // ---------- Export with Optional EXIF Injection ----------
  function degToExifRational(deg) {
    const abs = Math.abs(deg);
    const d = Math.floor(abs);
    const mFloat = (abs - d) * 60;
    const m = Math.floor(mFloat);
    const s = Math.round((mFloat - m) * 60 * 100);
    return [
      [d, 1],
      [m, 1],
      [s, 100],
    ];
  }

  function downloadResult() {
    if (!state.sourceImage) return;
    renderCanvas();

    const mime = el.exportFormat.value;
    const quality = Number(el.jpegQuality.value) / 100;
    const d = getSelectedDateObject();
    const stamp = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}_${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`;
    const ext = mime === "image/png" ? "png" : "jpg";
    const filename = `Timemark_${stamp}.${ext}`;

    let dataUrl = el.previewCanvas.toDataURL(mime, quality);

    if (mime === "image/jpeg" && typeof piexif !== "undefined") {
      try {
        const exifDateStr = `${d.getFullYear()}:${pad2(d.getMonth() + 1)}:${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
        const exifObj = {
          "0th": {
            [piexif.ImageIFD.Software]: "Timemark Studio",
            [piexif.ImageIFD.DateTime]: exifDateStr,
          },
          Exif: {
            [piexif.ExifIFD.DateTimeOriginal]: exifDateStr,
            [piexif.ExifIFD.DateTimeDigitized]: exifDateStr,
          },
          GPS: {},
        };

        if (state.locationMode !== "none") {
          const lat = parseFloat(el.inputLat.value);
          const lng = parseFloat(el.inputLng.value);
          if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
            exifObj.GPS[piexif.GPSIFD.GPSLatitudeRef] = lat >= 0 ? "N" : "S";
            exifObj.GPS[piexif.GPSIFD.GPSLatitude] = degToExifRational(lat);
            exifObj.GPS[piexif.GPSIFD.GPSLongitudeRef] = lng >= 0 ? "E" : "W";
            exifObj.GPS[piexif.GPSIFD.GPSLongitude] = degToExifRational(lng);
          }
        }

        const exifBytes = piexif.dump(exifObj);
        dataUrl = piexif.insert(exifBytes, dataUrl);
      } catch (_) {
        // Fallback tanpa EXIF jika gagal
      }
    }

    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setStatus(`Berhasil disimpan sebagai ${filename}`);
  }

  // ---------- Event Wiring ----------
  function bindEvents() {
    const triggerUpload = () => el.fileInput.click();
    el.btnUploadHeader.addEventListener("click", triggerUpload);
    el.btnChooseFile.addEventListener("click", triggerUpload);

    el.fileInput.addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) {
        handleFileSelected(e.target.files[0]);
        e.target.value = "";
      }
    });

    // Drag & Drop
    ["dragenter", "dragover"].forEach((evt) => {
      el.dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        el.dropZone.classList.add("drag-over");
      });
    });

    ["dragleave", "drop"].forEach((evt) => {
      el.dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        el.dropZone.classList.remove("drag-over");
      });
    });

    el.dropZone.addEventListener("drop", (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleFileSelected(file);
    });

    // Camera
    el.btnCameraHeader.addEventListener("click", startCamera);
    el.btnStartCamera.addEventListener("click", startCamera);
    el.tabCamera.addEventListener("click", startCamera);
    el.tabPhoto.addEventListener("click", stopCamera);
    el.btnCloseCamera.addEventListener("click", stopCamera);
    el.btnCapture.addEventListener("click", captureFromCamera);
    el.btnSwitchCamera.addEventListener("click", () => {
      state.facingMode = state.facingMode === "environment" ? "user" : "environment";
      startCamera();
    });

    // Time presets
    el.btnUseUploadTime.addEventListener("click", () => {
      const target = state.uploadTimestamp || new Date();
      applyDateToInputs(target, "upload", "Waktu Upload");
      setStatus("Jam disetel kembali ke waktu saat foto di-upload.");
    });

    el.btnUseNow.addEventListener("click", () => {
      applyDateToInputs(new Date(), "now", "Jam Sekarang");
      setStatus("Jam disetel ke waktu sekarang.");
    });

    el.btnUseExifTime.addEventListener("click", () => {
      if (state.exifTimestamp) {
        applyDateToInputs(state.exifTimestamp, "exif", "EXIF Asli Foto");
        if (state.exifCoords) {
          updateCoords(state.exifCoords.lat, state.exifCoords.lng, true);
        }
        setStatus("Menggunakan waktu asli dari metadata EXIF foto.");
      }
    });

    [el.inputDate, el.inputTime].forEach((input) => {
      input.addEventListener("input", () => {
        state.timeMode = "manual";
        el.timeSourceBadge.textContent = "Edit Manual";
        el.btnUseUploadTime.classList.remove("active");
        el.btnUseNow.classList.remove("active");
        el.btnUseExifTime.classList.remove("active");
        renderCanvas();
      });
    });

    // 3-Mode Location & Google Maps Link
    if (el.locationModeSwitch) {
      el.locationModeSwitch.querySelectorAll(".mode-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          setLocationMode(btn.getAttribute("data-loc-mode"));
        });
      });
    }

    el.btnParseGmaps.addEventListener("click", parseGoogleMapsLink);
    el.inputGmapsLink.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        parseGoogleMapsLink();
      }
    });
    el.inputGmapsLink.addEventListener("paste", () => {
      setTimeout(parseGoogleMapsLink, 50);
    });
    el.btnSaveFavLocation.addEventListener("click", addCurrentLocationToFavorites);

    // Custom Logo
    el.btnUploadLogo.addEventListener("click", () => el.logoInput.click());
    el.logoInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const logo = new Image();
        logo.onload = () => {
          state.logoImage = logo;
          el.btnRemoveLogo.classList.remove("hidden");
          renderCanvas();
          setStatus("Logo kustom ditambahkan ke watermark.");
        };
        logo.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });

    el.btnRemoveLogo.addEventListener("click", () => {
      state.logoImage = null;
      el.logoInput.value = "";
      el.btnRemoveLogo.classList.add("hidden");
      renderCanvas();
    });

    // Live re-render on any field change
    const liveInputs = [
      el.dateFormat,
      el.inputTimezone,
      el.showSeconds,
      el.use24Hour,
      el.inputPlaceTitle,
      el.inputAddress,
      el.inputLat,
      el.inputLng,
      el.inputNote,
      el.coordFormat,
      el.templateStyle,
      el.watermarkPos,
      el.watermarkScale,
      el.bgOpacity,
      el.accentColor,
      el.inputTag,
      el.showMinimap,
      el.showTag,
    ];

    liveInputs.forEach((node) => {
      node.addEventListener("input", () => {
        el.scaleVal.textContent = `${el.watermarkScale.value}%`;
        el.opacityVal.textContent = `${el.bgOpacity.value}%`;
        renderCanvas();
      });
      node.addEventListener("change", renderCanvas);
    });

    el.jpegQuality.addEventListener("input", () => {
      el.jpegQualityVal.textContent = `${el.jpegQuality.value}%`;
    });

    el.btnDownload.addEventListener("click", downloadResult);
    if (el.btnDownloadPanel) {
      el.btnDownloadPanel.addEventListener("click", downloadResult);
    }

    if (el.btnToggleExpand) {
      el.btnToggleExpand.addEventListener("click", () => {
        const expanded = el.dropZone.classList.toggle("expanded");
        el.previewPane.classList.toggle("sticky-preview", !expanded);
        el.btnToggleExpand.textContent = expanded ? "🔽 Perkecil" : "🔍 Perbesar";
      });
    }

    if (el.mobileTabs) {
      const tabButtons = el.mobileTabs.querySelectorAll(".m-tab");
      const panels = document.querySelectorAll(".mobile-panel");
      tabButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const target = btn.getAttribute("data-tab");
          tabButtons.forEach((b) => b.classList.toggle("active", b === btn));
          panels.forEach((p) => {
            p.classList.toggle("active", p.getAttribute("data-panel") === target);
          });
        });
      });
    }
  }

  // ---------- Init ----------
  function init() {
    el.inputTimezone.value = detectLocalTimezoneLabel();
    applyDateToInputs(new Date(), "now", "Siap Upload");
    setLocationMode("none");
    loadFavorites();
    bindEvents();
  }

  init();
})();
