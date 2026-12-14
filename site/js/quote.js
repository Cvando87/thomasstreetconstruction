(function () {
  const form = document.querySelector(".project-form");
  if (!form) return;
  const status = form.querySelector(".form-status");
  const button = form.querySelector('button[type="submit"]');
  const label = button ? button.textContent : "Send";
  const fileInput = form.querySelector('input[type="file"][name="photos"]');
  const fileList = form.querySelector(".files");

  const MAX_FILES = 10;
  const MAX_FILE_BYTES = 8 * 1024 * 1024;
  const MAX_TOTAL_BYTES = 20 * 1024 * 1024;
  const MAX_EDGE = 2000;
  const JPEG_QUALITY = 0.8;

  function show(message, ok) {
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("is-error", !ok);
    status.classList.toggle("is-ok", ok);
  }

  function clearError() {
    if (!status || !status.classList.contains("is-error")) return;
    status.textContent = "";
    status.classList.remove("is-error", "is-ok");
  }

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + " KB";
    const mb = bytes / (1024 * 1024);
    return (mb >= 10 ? mb.toFixed(0) : mb.toFixed(1)) + " MB";
  }

  function renderFiles(files) {
    if (!fileList) return;
    fileList.replaceChildren();
    for (const file of files) {
      const item = document.createElement("li");
      item.textContent = file.name + " — " + formatSize(file.size);
      fileList.appendChild(item);
    }
  }

  function extension(name) {
    const match = /\.([a-z0-9]+)$/i.exec(name || "");
    return match ? match[1].toLowerCase() : "";
  }

  function isHeicOrPdf(file) {
    const type = (file.type || "").toLowerCase();
    if (type === "image/jpeg" || type === "image/jpg" || type === "image/png" || type === "image/webp") return false;
    const ext = extension(file.name);
    return type === "application/pdf" || type === "image/heic" || type === "image/heif"
      || ext === "pdf" || ext === "heic" || ext === "heif";
  }

  function isAllowed(file) {
    const type = (file.type || "").toLowerCase();
    const ext = extension(file.name);
    if (type === "image/jpeg" || type === "image/jpg" || type === "image/png" || type === "image/webp" || type === "image/heic" || type === "image/heif" || type === "application/pdf") {
      return true;
    }
    if ((!type || type === "application/octet-stream") && /^(jpe?g|png|webp|heic|heif|pdf)$/.test(ext)) {
      return true;
    }
    return false;
  }

  function isRaster(file) {
    if (isHeicOrPdf(file)) return false;
    const type = (file.type || "").toLowerCase();
    const ext = extension(file.name);
    return type === "image/jpeg" || type === "image/jpg" || type === "image/png" || type === "image/webp"
      || ext === "jpg" || ext === "jpeg" || ext === "png" || ext === "webp";
  }

  function selectionError(files) {
    if (files.length > MAX_FILES) return "Please choose 10 photos or fewer.";
    if (files.some((file) => !isAllowed(file))) return "Please use JPEG, PNG, WebP, HEIC, or PDF files.";
    return "";
  }

  function sizeError(files) {
    let total = 0;
    for (const file of files) {
      if (file.size > MAX_FILE_BYTES) return "Each file must be about 8 MB or smaller.";
      total += file.size;
    }
    if (total > MAX_TOTAL_BYTES) return "Those files are over 20 MB together. Please remove a few and try again.";
    return "";
  }

  function loadImage(file) {
    if (typeof createImageBitmap === "function") {
      const bitmapOptions = { imageOrientation: "from-image" };
      const pending = createImageBitmap(file, bitmapOptions).catch(() => createImageBitmap(file));
      return pending.then((bitmap) => ({
        width: bitmap.width,
        height: bitmap.height,
        draw(ctx, width, height) { ctx.drawImage(bitmap, 0, 0, width, height); },
        close() { if (bitmap.close) bitmap.close(); },
      }));
    }
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve({
          width: img.naturalWidth,
          height: img.naturalHeight,
          draw(ctx, width, height) { ctx.drawImage(img, 0, 0, width, height); },
          close() {},
        });
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("unreadable"));
      };
      img.src = url;
    });
  }

  async function downscale(file) {
    if (!isRaster(file)) return file;
    let image;
    try {
      image = await loadImage(file);
    } catch {
      return file;
    }
    try {
      const longSide = Math.max(image.width, image.height);
      if (!longSide) return file;
      const needsResize = longSide > MAX_EDGE;
      const bulky = file.size > 1.5 * 1024 * 1024;
      if (!needsResize && !bulky) return file;
      const scale = needsResize ? MAX_EDGE / longSide : 1;
      const width = Math.max(1, Math.round(image.width * scale));
      const height = Math.max(1, Math.round(image.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return file;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      image.draw(ctx, width, height);
      const blob = await new Promise((resolve) => {
        if (!canvas.toBlob) {
          resolve(null);
          return;
        }
        canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY);
      });
      if (!blob) return file;
      if (!needsResize && blob.size >= file.size) return file;
      const base = (file.name || "photo").replace(/\.[^.]+$/i, "") || "photo";
      return new File([blob], base + ".jpg", { type: "image/jpeg", lastModified: file.lastModified });
    } catch {
      return file;
    } finally {
      image.close();
    }
  }

  if (fileInput) {
    fileInput.addEventListener("change", () => {
      const files = Array.from(fileInput.files || []);
      renderFiles(files);
      const problem = selectionError(files);
      if (problem) show(problem, false);
      else clearError();
    });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const selected = Array.from(fileInput ? fileInput.files || [] : []);
    const problem = selectionError(selected);
    if (problem) {
      show(problem, false);
      return;
    }

    form.classList.add("is-sending");
    if (button) {
      button.disabled = true;
      button.textContent = selected.length ? "Preparing photos…" : "Sending…";
    }
    try {
      const prepared = [];
      for (const file of selected) prepared.push(await downscale(file));
      const tooBig = sizeError(prepared);
      if (tooBig) {
        show(tooBig, false);
        return;
      }
      if (button) button.textContent = "Sending…";
      show("Sending your note.", true);
      const data = new FormData(form);
      data.delete("photos");
      for (const file of prepared) data.append("photos", file, file.name);
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { accept: "application/json" },
        body: data,
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || !body.ok) {
        show(body.error || "Something went wrong. Please call (616) 375-1252.", false);
        return;
      }
      show("We have your project details. Chris reviews every request and will be in touch within 1–2 business days. You can also call (616) 375-1252.", true);
      form.reset();
      renderFiles([]);
    } catch {
      show("We could not send that from this browser. Please call (616) 375-1252 or email chris.vandomelen@ts-contracting.com.", false);
    } finally {
      form.classList.remove("is-sending");
      if (button) {
        button.disabled = false;
        button.textContent = label;
      }
    }
  });
})();
