// A discovery started before Off stays cancelled even if the player switches
// back on before the chain replies. Manual jobs share the list, not the switch.
export function automaticJobs(jobs, stop) {
  let generation = 0;
  return {
    cancel() {
      generation++;
      for (const e of jobs.values()) {
        if (e.status !== "running" || !e.auto) continue;
        e.job.aborted = true;
        stop(e.job.id);
      }
    },
    async discover(read, ready) {
      if (!ready()) return;
      const start = generation;
      const found = await read().catch(() => null);
      if (start === generation && ready()) return found;
    },
  };
}
