/* Pixmap -> texture three, en indices de palette, sans filtrage */
import { DataTexture, RedFormat, RGBAFormat, UnsignedByteType, NearestFilter, RepeatWrapping, Data3DTexture } from '../vendor/three.js';
import { colormap, paletteLut, PAL_W, LUT_N } from './palette.js';

export function texture(pix) {
  if (pix.tex) return pix.tex;
  // l'image commence en haut, la texture en bas
  const data = new Uint8Array(pix.data.length);
  for (let y = 0; y < pix.h; y++) data.set(pix.data.subarray(y * pix.w, (y + 1) * pix.w), (pix.h - 1 - y) * pix.w);
  const t = new DataTexture(data, pix.w, pix.h, RedFormat, UnsignedByteType);
  t.minFilter = t.magFilter = NearestFilter;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  pix.tex = t;
  return t;
}
export function colormapTexture() {
  const t = new DataTexture(colormap(), PAL_W, 16, RGBAFormat, UnsignedByteType);
  t.minFilter = t.magFilter = NearestFilter;
  t.needsUpdate = true;
  return t;
}
export function lutTexture() {
  const t = new Data3DTexture(paletteLut(), LUT_N, LUT_N, LUT_N);
  t.format = RGBAFormat;
  t.minFilter = t.magFilter = NearestFilter;
  t.needsUpdate = true;
  return t;
}
