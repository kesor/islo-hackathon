#!/usr/bin/env node
// Keep the specification's original executable name as an alias.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const result = spawnSync(process.execPath, [fileURLToPath(new URL('./cli.mjs', import.meta.url)), ...process.argv.slice(2)], {stdio:'inherit'});
process.exitCode = result.status ?? 1;
