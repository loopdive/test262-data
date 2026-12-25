import fs from 'node:fs';
import { Readable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { $ } from '../../util.js';

export default async () => {
  const assetName = `js2-${process.platform}-${process.arch}.tar.gz`;
  const assetResponse = await fetch(`https://github.com/loopdive/js2/releases/latest/download/${assetName}`);
  if (!assetResponse.ok) throw new Error(`Failed to download ${assetName}: ${assetResponse.status} ${assetResponse.statusText}`);

  await finished(Readable.fromWeb(assetResponse.body).pipe(fs.createWriteStream('js2.tar.gz')));
  fs.rmSync('js2', { force: true });
  $('tar -xzf js2.tar.gz');
  fs.rmSync('js2.tar.gz');

  return { version: $('./js2 --version').trim() };
};
