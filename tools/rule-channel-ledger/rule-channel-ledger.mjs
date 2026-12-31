#!/usr/bin/env node
import { main } from './cli.mjs';
try { main(process.argv.slice(2)); } catch (error) { console.error(error.message); process.exitCode = 2; }
