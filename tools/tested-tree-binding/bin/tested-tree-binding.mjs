#!/usr/bin/env node
import {main} from '../cli.mjs';
try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(`Error: ${e.message}`); process.exitCode = 2; }
