#!/usr/bin/env node
/**
 * Finds free-licence photos from the time of each era for the players who can be a team's star
 * in Game Day (the two best of each team by estimated OVR, in the first season of each era).
 *
 * Source: Wikimedia Commons. Only photos taken within PHOTO_YEARS of that season are kept, so
 * Jordan in 1991-92 never shows up as a 50-year-old. A photo needs a free licence (CC BY,
 * CC BY-SA, CC0 or public domain) and an author, shown as credit next to it.
 *
 *   node scripts/build-star-photos.mjs "Player Per Game.csv"
 *
 * Output: src/data/gameDay/photos.json
 *   photos[normalizedName] = [{ file, thumb, year, author, license }, ...] (one per era where he is a star)
 * Commons answers 429 quickly: the script waits between requests and retries.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(root, 'src', 'data', 'gameDay', 'photos.json');
const API = 'https://commons.wikimedia.org/w/api.php';
const UA = 'game-day-photos-build/1.0';
/** First season of each era (dataset year = the year the season ends). */
const TARGETS = [
  { era: 'magic', year: 1984 },
  { era: 'jordan', year: 1992 },
  { era: 'kobe', year: 2003 },
];
const PER_TEAM = 2;
/** A photo counts as "from the time" if taken up to this many years from the season. */
const PHOTO_YEARS = 4;
const THUMB_PX = 160;
/** Files checked by hand and left out (another person, several players, not a face...). */
const EXCLUDE = new Set([
  'Kareem Magic Lipofsky.jpg',
  'Ralph Sampson v John Pinone, The Cincinnati Enquirer 1981-03-16 page B-3.jpg',
  'Louis Orr v Darryl Dawkins, The Cincinnati Enquirer 1981-03-15 page C-8.jpg',
  'Shawn Kemp Concord High School 1988.jpg',
  'Walter Davis - Phoenix Suns.jpg',
  // Checked by hand (13-dic): the face is too small for a 34-48 px avatar, a crowd, or another person.
  'Magic Johnson at Lakers championship rally.jpg',
  'Isiah-thomas detroit-v-new-york 1985.jpg',
  'Cazzaro Jordan.jpg',
  'Karl Malone 1988-89.jpg',
  'John Stockton.jpg',
  'JuliusErvingSlamDunk1981.jpg',
  '20061210 Juwan Howard shooting over Antwan Jamison.jpg',
  'Arvydas Sabonis (1986) (Cropped).jpg',
  'Congressman Brad Miller 2012.jpg',
  'Chauncey Billups shooting 2006.jpg',
  'Chris Webber 2003.jpg',
  'Ilgauskas.jpg',
  'Tim Duncan free throw.jpg',
  'Tracy McGrady.jpg',
  'Lipofsky-Kevin McHale.jpg',
  'Caron butler 2008 2009.jpg',
  'Utah Jazz Carlos Boozer.jpg',
  'Grant Hill 2007-12-08.jpg',
  'Steve Nash.JPG',
  'Rasheed Wallace.jpg',
  'Marion focus.jpg',
  'Iverson Marbury.jpg',
  'O\'NealFT.jpg',
  'Kobe Bryant dunk.jpg',
  'Keith Van Horn 2003.jpg',
]);
/**
 * Close-ups chosen by hand when the search finds only far-off or crowded shots: [title on Commons,
 * season year when the file only gives the first year of a season, e.g. "1987-88"].
 */
const PICK = {
  'michael jordan': [['Jordan by Lipofsky 16577.jpg', 1988]],
  'magic johnson': [['Magic Lipofsky.jpg']],
};
const FREE = /^(CC BY(-SA)? [\d.]+|CC0|Public domain|PD)/i;

const normName = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const strip = (html) => (html ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
/** Commons now answers thumbs on thumb.wikimedia.org with tracking params: use the classic host, no query. */
const thumbUrl = (u) => u.replace('//thumb.wikimedia.org/wikipedia/commons/thumb/', '//upload.wikimedia.org/wikipedia/commons/thumb/').replace(/\?.*$/, '');
/** Short credit: "Steve Lipofsky" rather than "Copyright held by Steve Lipofsky www.Basketballphoto.com". */
const cleanAuthor = (a) =>
  a
    .replace(/\(.*?\)|\[|\]/g, ' ')
    .replace(/\b(copyright( held)?( by)?|user:)/gi, ' ')
    .replace(/\S+\.(jpg|jpeg|png|htm|html):?|\/\S*/gi, ' ')
    .replace(/\b(www\.)?\S+\.(com|org|net)\b/gi, ' ')
    .replace(/\s*derivative work:\s*/gi, ', ')
    .replace(/\b(photo taken by )?flickr user\s*/gi, ' ')
    .replace(/\s+,/g, ',')
    .replace(/^[\s,]+|[\s,.]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parseCsv(text) {
  const [head, ...lines] = text.trim().split('\n');
  const cols = head.split(',');
  return lines.map((l) => {
    const out = [];
    let f = '', q = false;
    for (const c of l) {
      if (c === '"') q = !q;
      else if (c === ',' && !q) { out.push(f); f = ''; }
      else f += c;
    }
    out.push(f.replace(/\r$/, ''));
    return Object.fromEntries(cols.map((h, i) => [h, out[i]]));
  });
}

async function api(params) {
  const url = `${API}?${new URLSearchParams({ format: 'json', ...params })}`;
  for (let attempt = 0; attempt < 8; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (res.ok) {
      await sleep(4000);
      return res.json();
    }
    const wait = Number(res.headers.get('retry-after')) || 30 + attempt * 20;
    console.warn(`  HTTP ${res.status}, waiting ${wait}s`);
    await sleep(wait * 1000);
  }
  throw new Error(`Commons kept refusing: ${url}`);
}

/** Year the photo was taken, from DateTimeOriginal (or the description, e.g. "1987-88"). */
function yearOf(meta) {
  const m = strip(meta.DateTimeOriginal?.value).match(/(19[4-9]\d|20[0-2]\d)/) ?? strip(meta.ImageDescription?.value).match(/\b(19[4-9]\d|20[0-2]\d)\b/);
  return m ? Number(m[1]) : null;
}

const [csvArg] = process.argv.slice(2);
const perGame = parseCsv(readFileSync(csvArg ?? '/tmp/dl/Player Per Game.csv', 'utf8')).filter((r) => r.lg === 'NBA');
const photos = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')).photos : {};
for (const k of Object.keys(photos)) photos[k] = [photos[k]].flat().filter((f) => !EXCLUDE.has(f.file)).map((f) => ({ ...f, thumb: thumbUrl(f.thumb), author: cleanAuthor(f.author) }));
const tried = new Set();

/** Hand-picked photos first: they replace what the search found around their year. */
async function addPick(key, [title, seasonYear]) {
  if ((photos[key] ?? []).some((f) => f.file === title)) return;
  const res = await api({ action: 'query', titles: `File:${title}`, prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: String(THUMB_PX) });
  const ii = Object.values(res.query?.pages ?? {})[0]?.imageinfo?.[0];
  const meta = ii?.extmetadata;
  const year = seasonYear ?? (meta && yearOf(meta));
  if (!year) return console.warn(`  ! ${title}: not found or no date`);
  const f = { file: title, thumb: thumbUrl(ii.thumburl), year, author: cleanAuthor(strip(meta.Artist?.value)), license: strip(meta.LicenseShortName?.value) };
  photos[key] = [...(photos[key] ?? []).filter((o) => Math.abs(o.year - year) > PHOTO_YEARS), f];
  console.log(`  ★ ${key}: ${title} (${year}, ${f.author}, ${f.license})`);
}
for (const [key, picks] of Object.entries(PICK)) for (const pick of picks) await addPick(key, pick);
writeFileSync(OUT, JSON.stringify({ source: 'Wikimedia Commons', photos }, null, 0) + '\n');
if (process.argv.includes('--picks-only')) process.exit(0);

for (const { era, year } of TARGETS) {
  const season = `${year - 1}-${String(year % 100).padStart(2, '0')}`;
  const data = JSON.parse(readFileSync(join(root, 'src', 'data', 'gameDay', `${era}-${season}.json`), 'utf8'));
  // The two best players of each team that season, by estimated OVR.
  const byTeam = {};
  for (const r of perGame.filter((r) => Number(r.season) === year && !/^(TOT|\dTM)$/.test(r.team))) {
    const key = normName(r.player);
    const ovr = data.players[key]?.[0];
    if (ovr) (byTeam[r.team] ??= []).push({ name: r.player, key, ovr });
  }
  const stars = Object.values(byTeam).flatMap((list) => list.sort((a, b) => b.ovr - a.ovr).slice(0, PER_TEAM));
  console.log(`${era} ${season}: ${stars.length} players`);

  for (const { name, key } of stars) {
    const done = photos[key] ?? [];
    if (done.some((f) => Math.abs(f.year - year) <= PHOTO_YEARS) || tried.has(`${key}|${year}`)) continue;
    tried.add(`${key}|${year}`);
    const res = await api({
      action: 'query',
      generator: 'search',
      gsrsearch: `"${name}" filetype:bitmap`,
      gsrnamespace: '6',
      gsrlimit: '25',
      prop: 'imageinfo',
      iiprop: 'url|extmetadata|size',
      iiurlwidth: String(THUMB_PX),
    });
    const last = normName(name).split(' ').pop();
    const found = Object.values(res.query?.pages ?? {})
      .map((p) => ({ p, ii: p.imageinfo?.[0] }))
      .filter(({ ii }) => ii?.extmetadata)
      .map(({ p, ii }) => {
        const meta = ii.extmetadata;
        const text = normName(`${p.title} ${strip(meta.ImageDescription?.value)} ${strip(meta.ObjectName?.value)}`);
        return {
          file: p.title.replace(/^File:/, ''),
          thumb: thumbUrl(ii.thumburl),
          year: yearOf(meta),
          author: cleanAuthor(strip(meta.Artist?.value)),
          license: strip(meta.LicenseShortName?.value),
          portrait: ii.height >= ii.width * 0.8,
          // Group photos and team shots name many players: prefer photos about him alone.
          about: text.includes(normName(name)) && normName(p.title).includes(last),
          // Group photos and team shots: the crop would not show him alone.
          crowd: /\b(team|v|vs|versus|and|with|game|playoffs|finals|celebrates|barrymore|high school|college|university|enquirer)\b/.test(normName(p.title)) || EXCLUDE.has(p.title.replace(/^File:/, '')),
        };
      })
      .filter((f) => f.about && !f.crowd && f.year && Math.abs(f.year - year) <= PHOTO_YEARS && FREE.test(f.license) && f.author && !/unknown/i.test(f.author))
      .sort((a, b) => Number(a.crowd) - Number(b.crowd) || Number(b.portrait) - Number(a.portrait) || Math.abs(a.year - year) - Math.abs(b.year - year));
    if (found[0]) {
      const { file, thumb, year: y, author, license } = found[0];
      photos[key] = [...(photos[key] ?? []), { file, thumb, year: y, author, license }];
      console.log(`  ✓ ${name}: ${file} (${y}, ${author}, ${license})`);
    } else {
      console.log(`  · ${name}: no photo from ${year - PHOTO_YEARS}-${year + PHOTO_YEARS}`);
    }
    writeFileSync(OUT, JSON.stringify({ source: 'Wikimedia Commons', photos }, null, 0) + '\n');
  }
}
console.log(`${Object.keys(photos).length} photos`);
