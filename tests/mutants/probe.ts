// @vitest-environment happy-dom
// The questions of ask.ts put to the app as it is built here, and the models' own answers: written to $OUT, for tools/process/mutants.mjs and noop.mjs to compare.
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { answers } from '../modelAnswers';
import { askAll } from './ask';

it('asks every part', () => { const out = askAll();
  writeFileSync(process.env.OUT!, JSON.stringify({ out, answers: (() => { try { return answers(); } catch (e) { return [`STOPPED: ${String(e)}`]; } })() })); });
