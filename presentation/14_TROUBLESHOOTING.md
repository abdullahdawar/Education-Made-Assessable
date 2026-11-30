# Troubleshooting

- Use `bash scripts/ema-demo.sh status`, `health`, `db-check` and `logs`. If a port is occupied, identify its owner with `lsof -nPiTCP:5193 -sTCP:LISTEN`. Leave unrelated listeners alone.
- If MySQL is installed elsewhere, set `EMA_MYSQL_BIN` to its bin folder. If the prepared bundle is missing, use the [continuation checkpoint](../docs/presentation-readiness-checkpoint.md) to recover the local review inputs.
- To reset a meeting learner, close only its dedicated Chrome window and run the reset command. Completed results in other profiles are preserved.
- If inference fails, verify the Lab environment, weights and voice preset using the startup check, then play the labelled backup. The model runs on CPU and the first load takes extra time.
- If the Lab is already serving 8766, the launcher reuses it. The stop command only owns instances it started.
