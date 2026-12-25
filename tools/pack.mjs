/*
 * Makes the web version to hand out: release/bring-back-the-wind.zip, with index.html at its top the way
 * itch.io wants it.
 *
 *     npm run pack
 *
 * It builds outside dist/, so the loose copy of src/assets that dist/ gets stays out of it.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { crc32, deflateRawSync } from 'node:zlib';

const OUT = 'release/web';
const ZIP = 'release/bring-back-the-wind.zip';
// What itch.io takes for a game played in the page
const MOST_FILES = 1000;
const MOST_BYTES = 500 * 1024 * 1024;

mkdirSync(OUT, { recursive: true });
execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', OUT, '--emptyOutDir'], { stdio: ['ignore', 'ignore', 'inherit'] });

const list = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? list(join(dir, e.name)) : [join(dir, e.name)]));
const files = list(OUT).map((path) => ({ name: relative(OUT, path).split(sep).join('/'), data: readFileSync(path) }));
const total = files.reduce((sum, f) => sum + f.data.length, 0);
if (!files.some((f) => f.name === 'index.html')) throw new Error('No index.html at the top');
if (files.length > MOST_FILES || total > MOST_BYTES) throw new Error(`Too much for itch.io: ${files.length} files, ${total} bytes`);

const UTF8 = 0x0800;
const DATE = 0x5a21; // 1 January 2025, so the same game always gives the same file
const parts = [];
const index = [];
let at = 0;
for (const { name, data } of files) {
  const label = Buffer.from(name);
  const body = deflateRawSync(data, { level: 9 });
  const about = Buffer.alloc(26);
  about.writeUInt16LE(20, 0);
  about.writeUInt16LE(UTF8, 2);
  about.writeUInt16LE(8, 4);
  about.writeUInt16LE(DATE, 8);
  about.writeUInt32LE(crc32(data), 10);
  about.writeUInt32LE(body.length, 14);
  about.writeUInt32LE(data.length, 18);
  about.writeUInt16LE(label.length, 22);
  parts.push(Buffer.from('PK\x03\x04'), about, label, body);
  const tail = Buffer.alloc(14);
  tail.writeUInt32LE(at, 10);
  index.push(Buffer.from('PK\x01\x02\x14\x00', 'latin1'), about, tail, label);
  at += 30 + label.length + body.length;
}
const directory = Buffer.concat(index);
const end = Buffer.alloc(18);
end.writeUInt16LE(files.length, 4);
end.writeUInt16LE(files.length, 6);
end.writeUInt32LE(directory.length, 8);
end.writeUInt32LE(at, 12);
writeFileSync(ZIP, Buffer.concat([...parts, directory, Buffer.from('PK\x05\x06'), end]));
console.log(`${ZIP}: ${files.length} files, ${(statSync(ZIP).size / 1048576).toFixed(1)} MB`);
