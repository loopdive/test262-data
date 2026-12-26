// The projects behind the engines: stars, downloads and the time since the last commit, which goes on while the page is
// open. view/projects.json is from when the page was built. GitHub tells what changed since then.
import { el } from './ui.js';
import { projects } from './engines.js';

const MINUTE = 60_000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
/** GitHub answers without an account only 60 such questions an hour. */
const ASK_AGAIN = 10 * MINUTE;

export const ago = ms => {
  if (ms < MINUTE) return 'just now';
  if (ms < HOUR) return `${Math.floor(ms / MINUTE)} min ago`;
  if (ms < 2 * DAY) return `${Math.floor(ms / HOUR)} h ago`;
  return `${Math.floor(ms / DAY)} days ago`;
};
const freshness = ms => (ms < HOUR ? 'now' : ms < DAY ? 'today' : ms < 30 * DAY ? 'month' : 'old');

/** `about(id)` is what is known of an engine's project. `onchange` is called when GitHub knows something newer. */
export const liveProjects = ({ engines }, onchange) => {
  // an engine with flags on, a tier of V8 and another target of a compiler are the same project
  const about = id => engines[id] ?? engines[id.split('_')[0]] ?? {};

  /** A dot and the time since the last commit, which refresh() keeps up to date. */
  const signal = id => {
    const { commitAt } = about(id);
    if (!commitAt) return [];
    return [el('time', { class: 'commit', datetime: commitAt, title: `Last commit on the main branch: ${new Date(commitAt).toLocaleString('en-GB')}` })];
  };
  const refresh = () => {
    for (const node of document.querySelectorAll('time.commit')) {
      const age = Math.max(0, Date.now() - Date.parse(node.dateTime));
      node.dataset.age = freshness(age);
      node.textContent = ago(age);
    }
  };

  const ask = async path => {
    const response = await fetch(`https://api.github.com/${path}`);
    if (!response.ok) throw new Error(response.status);
    return response.json();
  };
  const update = async () => {
    if (document.hidden) return;
    const repositories = Object.entries(projects).filter(([id, { github }]) => github && engines[id]);
    // one question for all of them, and one more for each that got new commits, maybe on another branch
    const { items } = await ask(`search/repositories?per_page=100&q=${repositories.map(([, { github }]) => `repo:${github}`).join('+')}`);
    let changed = false;
    for (const [id, { github }] of repositories) {
      const found = items.find(x => x.full_name.toLowerCase() === github.toLowerCase()), known = engines[id];
      if (!found) continue;
      if (found.stargazers_count !== known.stars) { known.stars = found.stargazers_count; changed = true; }
      if (found.pushed_at === known.pushedAt) continue;
      const [{ commit }] = await ask(`repos/${github}/commits?per_page=1`);
      known.pushedAt = found.pushed_at;
      if (commit.committer.date !== known.commitAt) { known.commitAt = commit.committer.date; changed = true; }
    }
    if (changed) onchange();
  };
  const updateQuietly = () => update().catch(() => {}); // the page keeps what it has
  setInterval(refresh, 10_000);
  setInterval(updateQuietly, ASK_AGAIN);
  setTimeout(updateQuietly, 1000);
  return { about, signal, refresh };
};
