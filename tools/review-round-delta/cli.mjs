#!/usr/bin/env node
import { main } from './src/cli.mjs';
try { main(); } catch (e) { console.error(`review-round-delta: ${e.message}`); process.exitCode = 2; }
