import { timesRuns } from "../../fork/times.mjs";
import { $$ } from "../../util.js";

// only on this branch: timesRuns, see fork/README.md
export default timesRuns((file, module = false) => {
  const args = ["--no-strict", "--expose-internals", file];
  if (module) args.unshift("--module");

  return $$("./nova", ["eval", ...args]);
});
