export const MAX_CUSTOM_IMAGES = 24;
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 원본 파일당 5MB
export const MAX_TOTAL_BASE64_BYTES = 900 * 1024; // Firestore 문서 안전 한도 약 900KB

export function resizeImageToBase64(file, size = 200, quality = 0.65) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = function () {
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");

      // 비율이 찌그러지지 않게 중앙 정사각형으로 잘라서 축소
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;

      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
      URL.revokeObjectURL(objectUrl);

      const dataUrl = canvas.toDataURL("image/jpeg", quality);
      resolve(dataUrl);
    };

    img.onerror = function () {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("이미지를 불러올 수 없습니다."));
    };

    img.src = objectUrl;
  });
}

export function getTotalByteSize(base64List) {
  let total = 0;
  for (let i = 0; i < base64List.length; i++) {
    total += base64List[i].length;
  }
  return total;
}