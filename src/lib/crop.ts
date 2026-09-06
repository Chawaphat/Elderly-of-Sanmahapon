"use client";

export interface PixelCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("โหลดรูปไม่สำเร็จ"));
    img.src = src;
  });
}

/** ครอปรูปเป็นสี่เหลี่ยมจัตุรัสตามพื้นที่ที่เลือก แล้วคืนเป็น Blob (jpeg) */
export async function getCroppedBlob(
  src: string,
  crop: PixelCrop,
  size = 512
): Promise<Blob> {
  const img = await loadImage(src);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("ครอปรูปไม่สำเร็จ");

  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    img,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    size,
    size
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(
              new Error(
                "ครอปรูปไม่สำเร็จ — รูปจากลิงก์ภายนอกบางเว็บไม่อนุญาตให้ครอป ลองอัปโหลดไฟล์แทน"
              )
            ),
      "image/jpeg",
      0.9
    );
  });
}
