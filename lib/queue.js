/** Runs async jobs one after another, so overlapping events cannot undo each other. */
export function queue() {
  let tail = Promise.resolve();
  return (job) => (tail = tail.then(job).catch((error) => console.error(error)));
}
