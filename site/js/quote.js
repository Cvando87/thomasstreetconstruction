(function () {
  const form = document.querySelector(".project-form");
  if (!form) return;
  const status = form.querySelector(".form-status");
  const button = form.querySelector('button[type="submit"]');
  const label = button ? button.textContent : "Send";
  const photoInput = form.querySelector('input[name="photos"]');

  const MAX_PHOTOS = 8;
  const MAX_SOURCE_BYTES = 25 * 1024 * 1024;
  const TARGET_BYTES = 4.5 * 1024 * 1024;
  const MAX_TOTAL_BYTES = 20 * 1024 * 1024;
  const MAX_EDGE = 2048;

  function show(message, ok) {
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("is-error", !ok);
    status.classList.toggle("is-ok", ok);
  }

  function appendField(data, el) {
    if (!el.name || el.type === "submit" || el.name === "photos") return;
    if (el.type === "file") return;
    if ((el.type === "checkbox" || el.type === "radio") && !el.checked) return;
    data.append(el.name, el.value);
  }

  function loadImage(file) {
    const url = URL.createObjectURL(file);
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("decode"));
      };
      img.src = url;
    });
  }

  function canvasToJpeg(canvas, quality) {
    return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  }

  async function compressPhoto(file) {
    const smallJpeg =
      file.size <= TARGET_BYTES && /^image\/jpe?g$/i.test(file.type || "");
    if (smallJpeg) return file;

    let img;
    try {
      img = await loadImage(file);
    } catch {
      if (file.size <= TARGET_BYTES) return file;
      throw new Error(
        `"${file.name}" could not be resized here. Save it as JPG, or put a Google Drive / Dropbox link in the box below.`,
      );
    }

    const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);

    let quality = 0.88;
    let blob = await canvasToJpeg(canvas, quality);
    while (blob && blob.size > TARGET_BYTES && quality > 0.42) {
      quality -= 0.07;
      blob = await canvasToJpeg(canvas, quality);
    }
    if (!blob || blob.size > TARGET_BYTES) {
      throw new Error(
        `"${file.name}" is still too large after we resized it. Send fewer photos or use the photo link box.`,
      );
    }

    const stem = (file.name || "photo").replace(/\.[^.]+$/, "") || "photo";
    return new File([blob], `${stem}.jpg`, { type: "image/jpeg", lastModified: file.lastModified });
  }

  async function buildFormData() {
    const data = new FormData();
    for (const el of form.elements) appendField(data, el);

    const chosen = photoInput?.files ? [...photoInput.files].filter((f) => f.size) : [];
    if (chosen.length > MAX_PHOTOS) {
      throw new Error(`Please choose up to ${MAX_PHOTOS} photos, or use a share link for the rest.`);
    }

    const prepared = [];
    for (const file of chosen) {
      if (file.size > MAX_SOURCE_BYTES) {
        throw new Error(
          `"${file.name}" is too big to upload (${Math.round(file.size / (1024 * 1024))} MB). Each photo can be up to 25 MB before we compress it.`,
        );
      }
      prepared.push(await compressPhoto(file));
    }

    const total = prepared.reduce((sum, file) => sum + file.size, 0);
    if (total > MAX_TOTAL_BYTES) {
      throw new Error(
        "Those photos are still too large together after compression. Send fewer images or use the photo link box.",
      );
    }

    for (const file of prepared) data.append("photos", file);
    return { data, count: prepared.length };
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    form.classList.add("is-sending");
    if (button) {
      button.disabled = true;
      button.textContent = "Sending…";
    }
    show("Sending your note.", true);
    try {
      if (photoInput?.files?.length) show("Resizing photos, then sending…", true);
      const { data, count } = await buildFormData();
      if (count) show(`Sending your note and ${count === 1 ? "1 photo" : `${count} photos`}.`, true);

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
      show(
        "We have your project details. Chris reviews every request and will be in touch within 1–2 business days. You can also call (616) 375-1252.",
        true,
      );
      form.reset();
    } catch (error) {
      show(
        error instanceof Error
          ? error.message
          : "We could not send that from this browser. Please call (616) 375-1252 or email chris.vandomelen@ts-contracting.com.",
        false,
      );
    } finally {
      form.classList.remove("is-sending");
      if (button) {
        button.disabled = false;
        button.textContent = label;
      }
    }
  });
})();