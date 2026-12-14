export const WA_NUMBER = '8801988681197';
export const MSG_URL = 'https://m.me/1098320760030265';

export const PAY_NUMS = {
  bKash: '01988681197',
  Nagad: '01988681197',
  Rocket: '01988681197',
} as const;

export const TOP_CATEGORY_TABS = [
  'সব পণ্য',
  'ছেলেদের ফ্যাশন',
  'মেয়েদের ফ্যাশন',
  'জুতা ও স্যান্ডেল',
  'কিডস কালেকশন',
  'অফার',
] as const;

export const DRAWER_CATEGORIES = [
  { id: 'সব পণ্য', label: 'সব পণ্য দেখুন', icon: 'home' },
  { id: 'হুডি ও জ্যাকেট', label: 'হুডি ও জ্যাকেট', icon: 'hoodie' },
  { id: 'থ্রি-পিস ও কুর্তি', label: 'থ্রি-পিস ও কুর্তি', icon: 'dress' },
  { id: 'শাড়ি ও বোরকা', label: 'শাড়ি ও বোরকা', icon: 'saree' },
  { id: 'শার্ট ও পাঞ্জাবি', label: 'শার্ট ও পাঞ্জাবি', icon: 'shirt' },
  { id: 'গেঞ্জি ও প্যান্ট', label: 'গেঞ্জি ও প্যান্ট', icon: 'tshirt' },
  { id: 'জুতা ও স্যান্ডেল', label: 'জুতা ও স্যান্ডেল', icon: 'shoe' },
  { id: 'ব্যাগ ও জুয়েলারি', label: 'ব্যাগ ও জুয়েলারি', icon: 'bag' },
  { id: 'গ্যাজেট ও ইলেকট্রনিক্স', label: 'গ্যাজেট ও ইলেকট্রনিক্স', icon: 'gadget' },
  { id: 'হোম অ্যান্ড কিচেন', label: 'হোম অ্যান্ড কিচেন', icon: 'kitchen' },
] as const;

export function normBn(s: string): string {
  return (s || '')
    .toLowerCase()
    .replace(/য়/g, 'য়')
    .replace(/ড়/g, 'ড়')
    .replace(/ঢ়/g, 'ঢ়')
    .replace(/\s+/g, ' ')
    .trim();
}

export function toBanglaDigits(num: number | string): string {
  const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(num).replace(/\d/g, (d) => bn[Number(d)]);
}

export function isStrictCategoryMatch(labelsArray: string[], cat: string): boolean {
  const c = normBn(cat);
  if (c === normBn('সব পণ্য')) return true;

  const labelList = (labelsArray || []).map((l) => normBn(l)).filter(Boolean);
  if (!labelList.length) return false;

  if (c === normBn('ছেলেদের ফ্যাশন')) {
    return labelList.some(
      (l) =>
        l === 'ছেলেদের ফ্যাশন' ||
        l === 'ছেলেদের' ||
        l === "men's fashion" ||
        l === 'mens fashion' ||
        l === 'mens'
    );
  }
  if (c === normBn('মেয়েদের ফ্যাশন')) {
    return labelList.some(
      (l) =>
        l === 'মেয়েদের ফ্যাশন' ||
        l === 'মেয়েদের ফ্যাশন' ||
        l === 'মেয়েদের' ||
        l === 'মেয়েদের' ||
        l === "women's fashion" ||
        l === 'womens fashion' ||
        l === 'womens'
    );
  }
  if (c === normBn('জুতা ও স্যান্ডেল')) {
    return labelList.some(
      (l) =>
        l === 'জুতা ও স্যান্ডেল' ||
        l === 'জুতা' ||
        l === 'স্যান্ডেল' ||
        l === 'shoes' ||
        l === 'footwear'
    );
  }
  if (c === normBn('কিডস কালেকশন')) {
    return labelList.some(
      (l) => l === 'কিডস কালেকশন' || l === 'কিডস' || l === 'বাচ্চাদের' || l === 'kids'
    );
  }
  if (c === normBn('অফার')) {
    return labelList.some(
      (l) =>
        l === 'অফার' ||
        l === 'ডিসকাউন্ট' ||
        l === 'ছাড়' ||
        l === 'ছাড়' ||
        l === 'offer' ||
        l === 'discount'
    );
  }
  return labelList.some((l) => l === c);
}

export interface ImageSignature {
  rgb: number[];
  hash: number[];
  edge: number[];
  hist: number[];
}

export function extractStrictImageSignature(
  src: string,
  isDataUrl: boolean
): Promise<ImageSignature | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (!isDataUrl) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      try {
        const size = 24;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);

        const sw = img.naturalWidth || img.width;
        const sh = img.naturalHeight || img.height;
        const cropRatio = 0.08;
        const sx = sw * cropRatio;
        const sy = sh * cropRatio;
        const cw = sw * (1 - 2 * cropRatio);
        const ch = sh * (1 - 2 * cropRatio);
        ctx.drawImage(img, sx, sy, cw, ch, 0, 0, size, size);

        const d = ctx.getImageData(0, 0, size, size).data;
        const rgbVec: number[] = [];
        const lumGrid: number[] = [];
        const hist = new Array<number>(24).fill(0);
        let lumSum = 0;

        for (let i = 0; i < d.length; i += 4) {
          const r = d[i] / 255;
          const g = d[i + 1] / 255;
          const b = d[i + 2] / 255;
          rgbVec.push(r, g, b);
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          lumGrid.push(lum);
          lumSum += lum;

          const rBin = Math.min(2, Math.floor(r * 3));
          const gBin = Math.min(2, Math.floor(g * 3));
          const bBin = Math.min(1, Math.floor(b * 2));
          hist[rBin * 6 + gBin * 2 + bBin]++;
        }

        const totalPx = size * size;
        const normHist = hist.map((v) => v / totalPx);
        const lumAvg = lumSum / lumGrid.length;
        const hashBits = lumGrid.map((v) => (v >= lumAvg ? 1 : 0));

        const edgeVec: number[] = [];
        for (let y = 0; y < size - 1; y++) {
          for (let x = 0; x < size - 1; x++) {
            const idx = y * size + x;
            edgeVec.push(lumGrid[idx + 1] - lumGrid[idx], lumGrid[idx + size] - lumGrid[idx]);
          }
        }
        resolve({ rgb: rgbVec, hash: hashBits, edge: edgeVec, hist: normHist });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = isDataUrl ? src : `/api/image-proxy?url=${encodeURIComponent(src)}`;
  });
}

export function calcExactImageMatchScore(
  s1: ImageSignature | null,
  s2: ImageSignature | null
): number {
  if (!s1 || !s2) return 0;

  let hashSame = 0;
  for (let i = 0; i < s1.hash.length; i++) {
    if (s1.hash[i] === s2.hash[i]) hashSame++;
  }
  const structScore = (hashSame / s1.hash.length) * 100;

  let edgeDiff = 0;
  for (let i = 0; i < s1.edge.length; i++) {
    edgeDiff += Math.abs(s1.edge[i] - s2.edge[i]);
  }
  const edgeScore = Math.max(0, 100 - (edgeDiff / s1.edge.length) * 190);

  let rgbDiff = 0;
  for (let i = 0; i < s1.rgb.length; i++) {
    rgbDiff += Math.abs(s1.rgb[i] - s2.rgb[i]);
  }
  const pixelColorScore = Math.max(0, 100 - (rgbDiff / s1.rgb.length) * 145);

  let histOverlap = 0;
  for (let i = 0; i < s1.hist.length; i++) {
    histOverlap += Math.min(s1.hist[i], s2.hist[i]);
  }
  const histScore = histOverlap * 100;

  const finalScore =
    structScore * 0.35 + edgeScore * 0.25 + pixelColorScore * 0.2 + histScore * 0.2;
  return finalScore < 64 ? 0 : finalScore;
}

export function copyTextSafe(txt: string): void {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt);
    }
    const ta = document.createElement('textarea');
    ta.value = txt;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    document.execCommand('copy');
    ta.remove();
  } catch {
    // Ignore clipboard fallback error
  }
}
