import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import type { StoreFeedResponse, StoreProduct } from './src/types/store.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_BLOG_URL = process.env.BLOGGER_STORE_URL || 'https://ewrfashionbd.blogspot.com';
const CACHE_TTL_MS = 3 * 60 * 1000;

let cachedFeed: { data: StoreFeedResponse; fetchedAt: number } | null = null;

function normalizeDigits(str: string): string {
  const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return (str || '').replace(/[০-৯]/g, (d) => String(bn.indexOf(d))).replace(/[^\d.]/g, '');
}

function toBanglaDigits(num: number | string): string {
  const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(num).replace(/\d/g, (d) => bn[Number(d)]);
}

function formatExactPercent(rawPct: number): string {
  if (!rawPct || rawPct <= 0) return '';
  const exact = parseFloat(rawPct.toFixed(2));
  return `-${toBanglaDigits(exact)}% ছাড়`;
}

function calcDiscountData(cleanName: string, pStr: string, oldPStr: string) {
  const n1 = parseFloat(normalizeDigits(pStr));
  if (!n1) {
    return { name: cleanName, price: '', oldPrice: '', discount: '', numPrice: null as number | null };
  }
  const n2 = oldPStr ? parseFloat(normalizeDigits(oldPStr)) : 0;
  let finalOld = '';
  let off = 0;
  if (n2 && n2 > n1) {
    finalOld = `৳${toBanglaDigits(Math.round(n2))}`;
    off = ((n2 - n1) / n2) * 100;
  } else {
    const autoOld = Math.round((n1 * 1.28) / 10) * 10;
    finalOld = `৳${toBanglaDigits(autoOld)}`;
    off = ((autoOld - n1) / autoOld) * 100;
  }
  return {
    name: cleanName,
    price: `৳${toBanglaDigits(Math.round(n1))}`,
    oldPrice: finalOld,
    discount: formatExactPercent(off),
    numPrice: Math.round(n1),
  };
}

function stripHtml(html: string): string {
  return (html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function parseTitleAndPrice(rawTitle: string, extraText: string) {
  const txt = (rawTitle || '').trim();
  const cleanExtra = (extraText || '').replace(
    /(?:ক্রয়\s*মূল্য|ক্রয়\s*মূল্য|Buy\s*Price)\s*[:=-]?\s*৳?\s*[\d০-৯,.]+\s*(?:৳|টাকা)?/gi,
    ''
  );

  const matchTwo = txt.match(
    /^(.*?)\s*[-–|।,]?\s*(?:প্রাইস\s*(?:মাত্র)?\s*)?(?:৳\s*([\d০-৯,.]+)|([\d০-৯,.]+)\s*(?:৳|টাকা))\s*[-–/|।,]?\s*(?:৳\s*([\d০-৯,.]+)|([\d০-৯,.]+)\s*(?:৳|টাকা))\s*$/
  );
  if (matchTwo) {
    const p1 = (matchTwo[2] || matchTwo[3]).trim();
    const p2 = (matchTwo[4] || matchTwo[5]).trim();
    const a = parseFloat(normalizeDigits(p1));
    const b = parseFloat(normalizeDigits(p2));
    const low = a <= b ? p1 : p2;
    const high = a <= b ? p2 : p1;
    const cleanTitle = matchTwo[1].replace(/[।\-–|,]\s*$/, '').trim();
    return calcDiscountData(cleanTitle, low, high);
  }

  let bodySell = '';
  let bodyOld = '';
  if (cleanExtra) {
    const sellM = cleanExtra.match(
      /(?:বিক্রয়\s*মূল্য|বিক্রয়\s*মূল্য|বর্তমান\s*মূল্য|মূল্য|দাম|প্রাইস|Price)\s*[:=-]?\s*৳?\s*([\d০-৯,.]+)/i
    );
    const oldM = cleanExtra.match(
      /(?:পূর্বের\s*মূল্য|আগের\s*মূল্য|আগের\s*দাম|কাটা\s*দাম|Old\s*Price|Regular\s*Price)\s*[:=-]?\s*৳?\s*([\d০-৯,.]+)/i
    );
    if (sellM) bodySell = sellM[1].trim();
    if (oldM) bodyOld = oldM[1].trim();
  }

  const endSingleMatch = txt.match(
    /^(.*?)\s*[-–|।]?\s*(?:প্রাইস\s*(?:মাত্র)?\s*)?(?:৳\s*([\d০-৯,.]+)|([\d০-৯,.]+)\s*(?:৳|টাকা))\s*$/
  );
  if (endSingleMatch) {
    const pInTitle = (endSingleMatch[2] || endSingleMatch[3]).trim();
    const cleanName = endSingleMatch[1].replace(/[।\-–|,]\s*$/, '').trim();
    const tVal = parseFloat(normalizeDigits(pInTitle));
    const sVal = parseFloat(normalizeDigits(bodySell));
    const oVal = parseFloat(normalizeDigits(bodyOld));
    if (sVal && oVal && oVal > sVal) return calcDiscountData(cleanName, bodySell, bodyOld);
    if (oVal && tVal && oVal > tVal) return calcDiscountData(cleanName, pInTitle, bodyOld);
    if (sVal && tVal && sVal !== tVal) {
      return calcDiscountData(
        cleanName,
        sVal < tVal ? bodySell : pInTitle,
        sVal < tVal ? pInTitle : bodySell
      );
    }
    return calcDiscountData(cleanName, pInTitle, '');
  }

  const inlineMatch = txt.match(
    /(?:প্রাইস\s*(?:মাত্র)?\s*)?(?:৳\s*([\d০-৯,.]+)|([\d০-৯,.]+)\s*(?:৳|টাকা))/i
  );
  if (inlineMatch) {
    const p = (inlineMatch[1] || inlineMatch[2]).trim();
    const clean = txt
      .replace(inlineMatch[0], '')
      .replace(/[।💰🔥✨]+\s*$/g, '')
      .replace(/[-–|]\s*$/, '')
      .trim();
    const tVal = parseFloat(normalizeDigits(p));
    const oVal = parseFloat(normalizeDigits(bodyOld));
    if (oVal && tVal && oVal > tVal) return calcDiscountData(clean || txt, p, bodyOld);
    return calcDiscountData(clean || txt, p, '');
  }

  if (bodySell) {
    return calcDiscountData(txt, bodySell, bodyOld);
  }
  return { name: txt, price: '', oldPrice: '', discount: '', numPrice: null as number | null };
}

function resizeBloggerUrl(url: string, size: number): string {
  if (!url) return '';
  return url
    .replace(/\/s\d+(-c)?\//, `/s${size}/`)
    .replace(/=s\d+(-c)?($|[&?])/, `=s${size}$2`)
    .replace(/=w\d+-h\d+(-c)?($|[&?])/, `=s${size}$2`);
}

function extractImagesFromHtml(html: string): string[] {
  const imgs: string[] = [];
  const regex = /<img[^>]+src=["']([^"']+)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    const url = resizeBloggerUrl(match[1], 900);
    if (url && !imgs.includes(url)) {
      imgs.push(url);
    }
  }
  return imgs;
}

function extractSkuCode(text: string): string {
  if (!text) return '';
  const m = text.match(/SKU\s*[:=-]?\s*([A-Za-z0-9\-_]+)/i);
  return m ? m[1].toUpperCase() : '';
}

function extractStock(text: string): string {
  if (!text) return '';
  const m = text.match(/(?:মজুত|Stock)\s*[:=-]?\s*([\d০-৯]+)/i);
  return m ? m[1] : '';
}

function buildDescriptionLines(html: string): string[] {
  const plain = stripHtml(html);
  return plain
    .split('\n')
    .map((line) =>
      line
        .replace(/SKU\s*[:=-]?\s*[A-Za-z0-9\-_]+/gi, '')
        .replace(/(?:মজুত|Stock)\s*[:=-]?\s*[\d০-৯]+/gi, '')
        .replace(/(?:ক্রয়\s*মূল্য|ক্রয়\s*মূল্য|Buy\s*Price)\s*[:=-]?\s*৳?\s*[\d০-৯,.]+\s*(?:৳|টাকা)?/gi, '')
        .replace(
          /(?:বিক্রয়\s*মূল্য|বিক্রয়\s*মূল্য|পূর্বের\s*মূল্য|আগের\s*মূল্য|কাটা\s*দাম|Old\s*Price|Regular\s*Price)\s*[:=-]?\s*৳?\s*[\d০-৯,.]+\s*(?:৳|টাকা)?/gi,
          ''
        )
        .replace(/^\|+\s*|\s*\|+$/g, '')
        .trim()
    )
    .filter((line) => line.length > 0);
}

async function fetchBloggerStore(forceRefresh = false): Promise<StoreFeedResponse> {
  if (cachedFeed && !forceRefresh && Date.now() - cachedFeed.fetchedAt < CACHE_TTL_MS) {
    return cachedFeed.data;
  }

  const feedUrl = `${DEFAULT_BLOG_URL.replace(/\/+$/, '')}/feeds/posts/default?alt=json&max-results=500`;
  const resp = await fetch(feedUrl, {
    headers: { 'User-Agent': 'EWRFashionApp/1.0' },
  });
  if (!resp.ok) {
    throw new Error(`Blogger feed HTTP ${resp.status}`);
  }
  const raw: any = await resp.json();
  const feed = raw?.feed || {};
  const entries: any[] = Array.isArray(feed.entry) ? feed.entry : [];

  const products: StoreProduct[] = entries.map((entry, idx) => {
    const rawTitle = entry?.title?.$t || 'পণ্য';
    const rawHtml = entry?.content?.$t || entry?.summary?.$t || '';
    const plainExtra = stripHtml(rawHtml);
    const parsed = parseTitleAndPrice(rawTitle, plainExtra);
    const sku = extractSkuCode(plainExtra) || extractSkuCode(rawTitle);
    const stock = extractStock(plainExtra);
    const categories = (entry?.category || []).map((c: any) => c.term).filter(Boolean);
    const thumbRaw = entry?.media$thumbnail?.url ? resizeBloggerUrl(entry.media$thumbnail.url, 600) : '';
    const bodyImages = extractImagesFromHtml(rawHtml);
    const images = bodyImages.length > 0 ? bodyImages : thumbRaw ? [thumbRaw] : [];
    const thumbnail = thumbRaw || images[0] || '';
    const linkObj = (entry?.link || []).find((l: any) => l.rel === 'alternate');
    const idRaw = entry?.id?.$t || `post-${idx}`;
    const postIdMatch = idRaw.match(/post-(\d+)/);
    const id = postIdMatch ? postIdMatch[1] : String(idx);

    return {
      id,
      title: parsed.name || rawTitle,
      rawTitle,
      price: parsed.price,
      oldPrice: parsed.oldPrice,
      discount: parsed.discount,
      numPrice: parsed.numPrice,
      sku,
      stock,
      categories,
      thumbnail,
      images,
      descriptionLines: buildDescriptionLines(rawHtml),
      postUrl: linkObj?.href || DEFAULT_BLOG_URL,
      published: entry?.published?.$t || '',
    };
  });

  const storeData: StoreFeedResponse = {
    storeTitle: (feed?.title?.$t || 'EWR FASHION BD').trim(),
    storeSubtitle:
      'সেরা মানের ফ্যাশন ও লাইফস্টাইল কালেকশন · সারাদেশে ক্যাশ অন ডেলিভারি',
    blogUrl: DEFAULT_BLOG_URL,
    updatedAt: new Date().toISOString(),
    totalCount: products.length,
    categories: (feed?.category || []).map((c: any) => c.term).filter(Boolean),
    products,
  };

  cachedFeed = { data: storeData, fetchedAt: Date.now() };
  return storeData;
}

const ALLOWED_IMAGE_HOSTS = [
  'blogger.googleusercontent.com',
  'lh3.googleusercontent.com',
  'lh4.googleusercontent.com',
  'lh5.googleusercontent.com',
  'lh6.googleusercontent.com',
  '1.bp.blogspot.com',
  '2.bp.blogspot.com',
  '3.bp.blogspot.com',
  '4.bp.blogspot.com',
];

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, store: DEFAULT_BLOG_URL });
  });

  app.get('/api/products', async (req, res) => {
    try {
      const force = req.query.refresh === '1';
      const data = await fetchBloggerStore(force);
      res.json(data);
    } catch (err: any) {
      if (cachedFeed) {
        return res.json(cachedFeed.data);
      }
      res.status(502).json({
        error: 'ব্লগার স্টোর থেকে পণ্য লোড করা যায়নি।',
        detail: err?.message || 'Feed error',
      });
    }
  });

  app.get('/api/image-proxy', async (req, res) => {
    const rawUrl = String(req.query.url || '');
    if (!rawUrl) {
      return res.status(400).send('Missing url');
    }
    try {
      const parsed = new URL(rawUrl);
      const isAllowed = ALLOWED_IMAGE_HOSTS.some(
        (h) => parsed.hostname === h || parsed.hostname.endsWith('.googleusercontent.com') || parsed.hostname.endsWith('.blogspot.com')
      );
      if (!isAllowed || (parsed.protocol !== 'https:' && parsed.protocol !== 'http:')) {
        return res.status(403).send('Host not allowed');
      }
      const upstream = await fetch(parsed.toString());
      if (!upstream.ok) {
        return res.status(upstream.status).send('Image fetch failed');
      }
      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      const arrayBuf = await upstream.arrayBuffer();
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.send(Buffer.from(arrayBuf));
    } catch {
      res.status(400).send('Invalid image URL');
    }
  });

  // Google Play Store Trusted Web Activity (TWA) assetlinks.json template
  app.get('/.well-known/assetlinks.json', (_req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.json([
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: 'com.ewrfashionbd.app',
          sha256_cert_fingerprints: [
            'REPLACE_WITH_YOUR_PLAY_CONSOLE_APP_SIGNING_SHA256_FINGERPRINT',
          ],
        },
      },
    ]);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`EWR FASHION BD App running on http://0.0.0.0:${port}`);
  });
}

startServer();
