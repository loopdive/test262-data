import { $ } from '../../util.js';

export default async () => {
  const version = process.env.ENGINE_VERSION;
  $(`mkdir -p tools/tsn && curl -fsSL https://github.com/typenoon/tsn/releases/download/v${version}/tsn-linux-x86_64.tar.gz | tar -xz --strip-components=1 -C tools/tsn`);
  return { version };
};
