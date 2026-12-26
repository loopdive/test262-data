// What GitHub, Codeberg and npm know about the projects behind the engines: node fork/projects.mjs <projects.json>
// The page asks GitHub again while it is open (site/js/projects.js). Needs GH_TOKEN. A value that a site does not give
// is left out, so that the page is published in any case.
import { writeFileSync } from 'node:fs';
import { projects } from '../site/js/engines.js';

const json = async (url, headers = {}) => {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
};
const github = path => json(`https://api.github.com/repos/${path}`, { Authorization: `Bearer ${process.env.GH_TOKEN}` });

const about = async ({ github: repository, codeberg, npm }) => {
  const parts = await Promise.allSettled([
    repository && Promise.all([ github(repository), github(`${repository}/commits?per_page=1`) ])
      .then(([ { stargazers_count: stars, pushed_at: pushedAt }, [ { commit } ] ]) => ({ stars, pushedAt, commitAt: commit.committer.date })),
    codeberg && json(`https://codeberg.org/api/v1/repos/${codeberg}/commits?limit=1&stat=false&files=false`).then(([ { commit } ]) => ({ commitAt: commit.committer.date })),
    npm && json(`https://api.npmjs.org/downloads/point/last-week/${npm}`).then(({ downloads }) => ({ downloads })),
  ]);
  for (const { reason } of parts) if (reason) console.log(`::warning::${reason.message}`);
  return Object.assign({}, ...parts.map(({ value }) => value));
};

const engines = Object.fromEntries(await Promise.all(Object.entries(projects).map(async ([ id, project ]) => [ id, await about(project) ])));
writeFileSync(process.argv[2], JSON.stringify({ generatedAt: Date.now(), engines }));
console.log(engines);
