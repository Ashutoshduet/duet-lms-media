// DUET STEM Challenge (Build 9): the Robotics Lab 360 checker in a Web Worker (a module worker), so the page stays
// responsive while a submission is checked, and a check that runs too long can be stopped (dcrun.js). One message in:
// {task, sub, seed}; one message out: {res} (checkLab's result) or {err}.
import { checkLab } from './dccheck.js';
import { labTaskById } from './dctasks.js';

self.onmessage = (e) => {
  const { task, sub, seed } = e.data || {};
  try {
    const T = labTaskById(task);
    self.postMessage(T ? { res: checkLab(T, sub, seed) } : { err: 'unknown task' });
  } catch (x) { self.postMessage({ err: String((x && x.message) || x) }); }
};
