// Dirección base de las imágenes: el mismo sitio por defecto, o S3/CloudFront si se configura VITE_IMG_BASE.
export const IMG_BASE = import.meta.env.VITE_IMG_BASE || '/imagenes/landing/';
export const img = (file) => IMG_BASE + file;
