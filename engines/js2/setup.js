// Only on this branch: js2 is built from a chosen commit (see fork/README.md), not downloaded from its release.
import { $ } from '../../util.js';

export default async () => ({ version: $('./js2 --version').trim() });
