import { $ } from '../../util.js';

export default async () => {
  const version = process.env.ENGINE_VERSION;
  const arch = { x64: 'x86_64', arm64: 'arm' }[process.arch], os = { linux: 'linux', darwin: 'macos' }[process.platform];
  $(`curl -fsSL https://github.com/bytecodealliance/javy/releases/download/v${version}/javy-${arch}-${os}-v${version}.gz | gunzip > javy && chmod +x javy`);
  return { version };
};
