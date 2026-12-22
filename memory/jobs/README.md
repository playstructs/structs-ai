# Background Jobs

Keep one private `.json`, `.log` and `.pid` set per attempt, such as `mine-5-31-4` for rig `5-31`. See the [record shape](../README.md#jobs--background-proof-of-work-jobs) and [launch and resume guide](../../awareness/async-operations.md#reconnecting-to-a-long-job).

`scripts/job-status.sh` reports local processes. Verify any broadcast on chain before retrying. For production, distinguish a confirmed step from a payout. Keep runtime records out of version control.
