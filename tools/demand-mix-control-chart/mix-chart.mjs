#!/usr/bin/env node
import { main } from './cli.mjs';
export * from './core.mjs';
try { main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exitCode = 2; }
