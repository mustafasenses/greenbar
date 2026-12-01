// Person segmentation for photos whose backdrop is not flat enough to flood.
//
// Runs MediaPipe's selfie segmenter in the browser. Nothing leaves the page:
// the WASM runtime comes from a pinned CDN build and the 250 KB model ships
// with the app. Both load only the first time someone asks for it.

const MP_VERSION = '1.2.3';
const WASM_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/wasm`;
const MODEL_URL = new URL('models/selfie_segmenter.tflite', document.baseURI).href;

let segmenter = null;

async function getSegmenter() {
  if (!segmenter) {
    segmenter = (async () => {
      const { FilesetResolver, ImageSegmenter } = await import('@mediapipe/tasks-vision');
      const fileset = await FilesetResolver.forVisionTasks(WASM_URL);
      return ImageSegmenter.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' },
        runningMode: 'IMAGE',
        outputCategoryMask: false,
        outputConfidenceMasks: true,
      });
    })().catch((e) => {
      segmenter = null;
      throw e;
    });
  }
  return segmenter;
}

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Subject matte for an image, as a canvas the same size as the image whose
 * alpha is the subject weight. The engine crops it exactly like the photo.
 * @param {HTMLImageElement} img
 * @returns {Promise<{canvas: HTMLCanvasElement, coverage: number}>}
 */
export async function personMatte(img) {
  const seg = await getSegmenter();
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const result = seg.segment(img);
  const mask = result.confidenceMasks?.[0];
  if (!mask) throw new Error('no mask');
  const conf = mask.getAsFloat32Array();
  const mw = mask.width;
  const mh = mask.height;

  const cv = document.createElement('canvas');
  cv.width = mw;
  cv.height = mh;
  const ctx = cv.getContext('2d');
  const id = ctx.createImageData(mw, mh);
  let sum = 0;
  for (let i = 0; i < conf.length; i++) {
    const a = smoothstep(0.25, 0.75, conf[i]);
    sum += a;
    id.data[i * 4] = 255;
    id.data[i * 4 + 1] = 255;
    id.data[i * 4 + 2] = 255;
    id.data[i * 4 + 3] = Math.round(a * 255);
  }
  ctx.putImageData(id, 0, 0);
  result.close?.();

  // Scale to the image's own size so crop maths stays identical.
  let canvas = cv;
  if (mw !== w || mh !== h) {
    canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c2 = canvas.getContext('2d');
    c2.imageSmoothingEnabled = true;
    c2.imageSmoothingQuality = 'high';
    c2.drawImage(cv, 0, 0, w, h);
  }
  return { canvas, coverage: sum / conf.length };
}
