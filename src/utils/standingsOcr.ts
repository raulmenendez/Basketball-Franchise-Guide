import type { WL } from "./standings";

/**
 * Reading the standings from a photo of your save (MyNBA › Standings, or the Playoff Picture of
 * the Overview). The photo is read on the device with Tesseract (OCR); nothing is uploaded.
 * The text is then matched line by line: a team name, its W-L and, when it is there, its PCT.
 * The PCT checks the W-L (and fixes it when one digit was misread).
 */

export interface TeamNames {
  id: string;
  /** Names the game may show for the team: "Trail Blazers", "Portland Trail Blazers"... */
  names: string[];
}

export type ReadStatus =
  /** W-L agrees with the PCT read beside it. */
  | "ok"
  /** No PCT to check it with, but the number of games looks right. */
  | "unchecked"
  /** Something does not add up: look at it (with a suggestion when there is one). */
  | "check";

export interface ReadRow {
  teamId: string;
  wl: WL;
  status: ReadStatus;
  /** A W-L that does agree with the PCT, one digit away from what was read. */
  suggestion?: WL;
  /** PCT as read (0–1000), when there was one. */
  pct?: number;
}

const letters = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

/** Smallest edit distance between `needle` and any piece of `hay` (Sellers). */
function fuzzyFind(hay: string, needle: string): number {
  const m = needle.length;
  let prev = new Array(m + 1).fill(0).map((_, i) => i);
  let best = prev[m];
  for (let j = 1; j <= hay.length; j++) {
    const cur = [0];
    for (let i = 1; i <= m; i++) {
      const cost = needle[i - 1] === hay[j - 1] ? 0 : 1;
      cur[i] = Math.min(prev[i] + 1, cur[i - 1] + 1, prev[i - 1] + cost);
    }
    best = Math.min(best, cur[m]);
    prev = cur;
  }
  return best;
}

/** Which team a line of text is about (the longest name it contains; one typo allowed in long names). */
export function matchTeam(line: string, teams: TeamNames[]): string | null {
  const hay = letters(line);
  if (hay.length < 3) return null;
  let best: { id: string; len: number; dist: number } | null = null;
  for (const team of teams) {
    for (const name of team.names) {
      const needle = letters(name);
      if (needle.length < 3) continue;
      let dist = hay.includes(needle) ? 0 : Infinity;
      if (dist && needle.length >= 6) {
        const d = fuzzyFind(hay, needle);
        if (d <= (needle.length >= 10 ? 2 : 1)) dist = d;
      }
      if (dist === Infinity) continue;
      if (
        !best ||
        dist < best.dist ||
        (dist === best.dist && needle.length > best.len)
      ) {
        best = { id: team.id, len: needle.length, dist };
      }
    }
  }
  return best?.id ?? null;
}

const pctOf = (w: number, l: number) =>
  w + l ? Math.round((1000 * w) / (w + l)) : 0;

/** W-L read as "41-19", "41~19" or, when the dash got lost, "4119". */
function wlCandidates(token: string): WL[] {
  const dashed = token.match(/^(\d{1,2})[-–—~_=:.](\d{1,2})$/);
  if (dashed) return [{ w: Number(dashed[1]), l: Number(dashed[2]) }];
  if (!/^\d{3,4}$/.test(token)) return [];
  const out: WL[] = [];
  for (let i = 1; i < token.length; i++) {
    const a = token.slice(0, i);
    const b = token.slice(i);
    if (a.length > 2 || b.length > 2) continue;
    out.push({ w: Number(a), l: Number(b) });
  }
  return out;
}

/** PCT read as ".683", "683", "1.000" (a stray letter in front of the digits is tolerated). */
function parsePct(token: string | undefined): number | undefined {
  if (!token) return undefined;
  if (/^1[.,]0{3}$/.test(token)) return 1000;
  const m = token.match(/^[^\d\s]?(\d{3})$/);
  return m ? Number(m[1]) : undefined;
}

/** W-L one digit away from what was read whose PCT is the one read. */
function fixWithPct(raw: string, pct: number): WL[] {
  const digits = raw.replace(/\D/g, "");
  const seen = new Set<string>();
  const out: WL[] = [];
  const dashAt = raw.search(/\D/);
  for (let pos = 0; pos < digits.length; pos++) {
    for (let d = 0; d <= 9; d++) {
      const changed = digits.slice(0, pos) + d + digits.slice(pos + 1);
      const options =
        dashAt > 0
          ? [
              {
                w: Number(changed.slice(0, dashAt)),
                l: Number(changed.slice(dashAt)),
              },
            ]
          : wlCandidates(changed);
      for (const c of options) {
        const key = `${c.w}-${c.l}`;
        if (seen.has(key) || c.w + c.l === 0 || c.w + c.l > 82) continue;
        seen.add(key);
        if (pctOf(c.w, c.l) === pct) out.push(c);
      }
    }
  }
  return out;
}

const median = (xs: number[]) => {
  if (!xs.length) return undefined;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

interface Raw {
  teamId: string;
  token: string;
  options: WL[];
  pct?: number;
}

/** Teams and their W-L found in the text of a photo, in the order they appear. */
export function parseStandingsText(
  text: string,
  teams: TeamNames[],
): ReadRow[] {
  const raws: Raw[] = [];
  for (const line of text.split(/\r?\n/)) {
    const teamId =
      matchTeam(line.replace(/\d/g, " "), teams) ?? matchTeam(line, teams);
    if (!teamId || raws.some((r) => r.teamId === teamId)) continue;
    const tokens = line.split(/\s+/).filter(Boolean);
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i].replace(/^[^\d]+|[^\d]+$/g, "");
      const options = wlCandidates(token).filter((c) => c.w + c.l <= 82);
      if (!options.length) continue;
      raws.push({
        teamId,
        token,
        options,
        pct: parsePct(tokens[i + 1]?.replace(/[^\d.,a-zA-Z]/g, "")),
      });
      break;
    }
  }

  // Games played by the teams whose W-L the PCT confirmed: everyone is about there.
  const confirmed = raws.flatMap((r) =>
    r.options.filter((c) => r.pct !== undefined && pctOf(c.w, c.l) === r.pct),
  );
  const games =
    median(confirmed.map((c) => c.w + c.l)) ??
    median(raws.map((r) => r.options[0].w + r.options[0].l));
  const nearGames = (c: WL) =>
    games === undefined || Math.abs(c.w + c.l - games) <= 3;
  const closest = (list: WL[]) =>
    [...list].sort(
      (a, b) =>
        Math.abs(a.w + a.l - (games ?? 0)) - Math.abs(b.w + b.l - (games ?? 0)),
    )[0];

  return raws.map(({ teamId, token, options, pct }) => {
    if (pct !== undefined) {
      const agree = options.filter((c) => pctOf(c.w, c.l) === pct);
      if (agree.length)
        return { teamId, wl: closest(agree), status: "ok", pct };
      const fixes = fixWithPct(token, pct).filter(nearGames);
      const read = closest(options);
      return {
        teamId,
        wl: read,
        status: "check",
        pct,
        ...(fixes.length ? { suggestion: closest(fixes) } : {}),
      };
    }
    const read = closest(options);
    return {
      teamId,
      wl: read,
      status: nearGames(read) ? "unchecked" : "check",
    };
  });
}

/* ------------------------------------------------------------------ */
/* Reading the photo (browser only)                                     */
/* ------------------------------------------------------------------ */

type Worker = {
  recognize: (img: Blob) => Promise<{ data: { text: string } }>;
  terminate: () => Promise<unknown>;
};
let workerPromise: Promise<Worker> | null = null;
let progressListener: ((p: number) => void) | null = null;

function getWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import("tesseract.js");
      // Served by the app itself (scripts/copy-ocr-assets.mjs), cached after the first use.
      const dir = new URL(
        `${import.meta.env.BASE_URL}ocr/`,
        window.location.href,
      ).href;
      const worker = await createWorker("eng", 1, {
        workerPath: `${dir}worker.min.js`,
        corePath: dir,
        langPath: dir.replace(/\/$/, ""),
        gzip: true,
        logger: (m: { status: string; progress: number }) => {
          if (!progressListener) return;
          // Loading the engine is the first half, reading the text the second.
          if (m.status === "recognizing text")
            progressListener(0.5 + m.progress / 2);
          else progressListener(Math.min(0.5, m.progress / 2));
        },
      });
      return worker as unknown as Worker;
    })();
    workerPromise.catch(() => {
      workerPromise = null;
    });
  }
  return workerPromise;
}

/**
 * Prepares a photo of the TV for the OCR: up to 2400 px wide, in grey, inverted (the game shows
 * light text on dark) and with the contrast stretched.
 */
async function prepare(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const scale = Math.min(2400 / bitmap.width, 2);
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  const img = ctx.getImageData(0, 0, w, h);
  const px = img.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < px.length; i += 4) {
    const g =
      255 - Math.round(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
    px[i] = g;
    hist[g]++;
  }
  // Stretch between the 1st and 99th percentile.
  const total = w * h;
  let lo = 0;
  let hi = 255;
  for (let acc = 0; lo < 255 && (acc += hist[lo]) < total * 0.01; lo++);
  for (let acc = 0; hi > 0 && (acc += hist[hi]) < total * 0.01; hi--);
  const span = Math.max(1, hi - lo);
  for (let i = 0; i < px.length; i += 4) {
    const g = Math.max(
      0,
      Math.min(255, Math.round(((px[i] - lo) * 255) / span)),
    );
    px[i] = px[i + 1] = px[i + 2] = g;
  }
  ctx.putImageData(img, 0, 0);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("blob"))),
      "image/png",
    ),
  );
}

/** Reads a photo of the standings: the teams it shows with their W-L. */
export async function readStandingsPhoto(
  file: Blob,
  teams: TeamNames[],
  onProgress?: (p: number) => void,
): Promise<ReadRow[]> {
  progressListener = onProgress ?? null;
  try {
    const [worker, image] = await Promise.all([getWorker(), prepare(file)]);
    const { data } = await worker.recognize(image);
    onProgress?.(1);
    return parseStandingsText(data.text, teams);
  } finally {
    progressListener = null;
  }
}
