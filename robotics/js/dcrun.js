// DUET STEM Challenge (Build 9): runs a Robotics Lab 360 check in a Web Worker (dcworker.js) with a time limit, so a
// sketch that keeps the simulator busy (a loop without a pause, a flood of Serial prints) can neither freeze the page
// nor hold up the organiser's re-verify. Where a module worker cannot start (an old browser), the check runs on the page.
//   checkSoon(taskId, sub, seed, {ms}) -> Promise<result>; rejects with {timeout: true} when the time runs out
import { checkLab } from './dccheck.js';
import { labTaskById } from './dctasks.js';

export const CHECK_MS = 60000;
let worker = null, broken = false;

function fresh() {
  if (worker || broken) return worker;
  try { worker = new Worker(new URL('./dcworker.js', import.meta.url), { type: 'module' }); }
  catch (e) { broken = true; worker = null; }
  return worker;
}
let chain = Promise.resolve();
/** one check at a time (the worker is reused while it answers in time; after a time-out it is closed and made again) */
export function checkSoon(taskId, sub, seed, { ms = CHECK_MS } = {}) {
  const job = chain.then(() => run(taskId, sub, seed, ms));
  chain = job.catch(() => {});
  return job;
}
function run(taskId, sub, seed, ms) {
  const w = fresh();
  if (!w) { const T = labTaskById(taskId); return Promise.resolve(T ? checkLab(T, sub, seed) : null); }
  return new Promise((ok, no) => {
    const done = (fn, v) => { clearTimeout(timer); w.onmessage = null; w.onerror = null; fn(v); };
    const timer = setTimeout(() => { w.terminate(); worker = null; done(no, { timeout: true }); }, ms);
    w.onmessage = (e) => (e.data && e.data.err ? done(no, new Error(e.data.err)) : done(ok, e.data.res));
    w.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); w.terminate(); worker = null; broken = true; // (no module workers here: check on the page)
      clearTimeout(timer); const T = labTaskById(taskId); try { ok(T ? checkLab(T, sub, seed) : null); } catch (x) { no(x); } };
    w.postMessage({ task: taskId, sub, seed });
  });
}
