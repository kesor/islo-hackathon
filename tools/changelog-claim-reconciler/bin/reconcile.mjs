#!/usr/bin/env node
import { run } from '../cli.mjs';
try { process.exitCode = run(process.argv.slice(2)); } catch (e) { console.error(`Error: ${e.message}`); process.exitCode = 2; }
