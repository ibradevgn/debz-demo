export async function receipt(file) {
  if (!file?.size || file.size > 12000000)
    throw Error("Choisissez une photo de moins de 12 Mo.");
  const photo = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(photo.width, photo.height));
  const canvas = document.createElement("canvas");
  canvas.width = photo.width * scale;
  canvas.height = photo.height * scale;
  canvas.getContext("2d").drawImage(photo, 0, 0, canvas.width, canvas.height);
  photo.close();
  return canvas.toDataURL("image/jpeg", 0.78);
}
