const MAX_DIMENSION = 1600;
const TARGET_MAX_BYTES = 600 * 1024;
const SKIP_IF_UNDER_BYTES = 350 * 1024;

/**
 * Compresses and resizes an image File in the browser using an offscreen canvas.
 * Falls back to the original file if canvas compression is unavailable or yields a larger file.
 */
export async function compressImageFile(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) {
    return file;
  }

  if (file.size <= SKIP_IF_UNDER_BYTES && file.type === "image/jpeg") {
    return file;
  }

  try {
    const bitmap = await loadImageElement(file);
    const { width, height } = fitDimensions(
      bitmap.naturalWidth,
      bitmap.naturalHeight,
      MAX_DIMENSION
    );

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);

    let quality = 0.82;
    let blob = await canvasToJpegBlob(canvas, quality);

    while (blob && blob.size > TARGET_MAX_BYTES && quality > 0.52) {
      quality -= 0.1;
      blob = await canvasToJpegBlob(canvas, quality);
    }

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "proof";
    return new File([blob], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}

function fitDimensions(
  srcWidth: number,
  srcHeight: number,
  maxDim: number
): { width: number; height: number } {
  if (srcWidth <= maxDim && srcHeight <= maxDim) {
    return { width: srcWidth, height: srcHeight };
  }
  const ratio = Math.min(maxDim / srcWidth, maxDim / srcHeight);
  return {
    width: Math.max(1, Math.round(srcWidth * ratio)),
    height: Math.max(1, Math.round(srcHeight * ratio)),
  };
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function canvasToJpegBlob(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/jpeg", quality);
  });
}
