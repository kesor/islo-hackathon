#!/usr/bin/env node
import {main} from '../cli.mjs';
try { process.stdout.write(main(process.argv.slice(2))); } catch(e) { console.error(e.message); process.exitCode = e.constructor.name === 'InputError' ? 2 : 1; }
