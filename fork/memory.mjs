// In place of controller/oom-killer.js: test262.fyi stops a test at 1 GB, we only note it and stop at 3 GB.
import { execFile } from 'node:child_process';

const GB = 1024 * 1024; // ps counts in KB
const NOTED = GB, STOPPED = 3 * GB;

/** Watches the processes of all tests. The returned function stops that and names the tests that went over 1 GB. */
export const watchMemory = () => {
  const large = new Set();
  let running = false;
  const interval = setInterval(() => {
    if (running) return;
    running = true;
    execFile('ps', [ '-axo', 'pid=,rss=,command=' ], { maxBuffer: 16 * 1024 * 1024 }, (error, stdout) => {
      running = false;
      if (error) return;
      for (const [ , pid, rss, file ] of stdout.matchAll(/^\s*(\d+)\s+(\d+)\s.*test262\/test\/(\S+)/gm)) {
        if (+rss >= NOTED) large.add(file);
        if (+rss < STOPPED) continue;
        console.error(`stopped at ${(rss / GB).toFixed(1)} GB: ${file}`);
        try {
          process.kill(+pid, 'SIGKILL');
        } catch {
          // it ended by itself
        }
      }
    });
  }, 500);

  return () => {
    clearInterval(interval);
    return [ ...large ];
  };
};
