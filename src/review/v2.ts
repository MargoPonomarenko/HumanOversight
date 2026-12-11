import { simpleMathMode } from './v1';
import { sampleDialogues } from './v2-dialogues';

export const designCycle2Mode = {
  ...simpleMathMode,
  id: 'v2',
  title: 'Design Cycle 2',
  description: 'Refinement of the Dashboard implementation',
  questions: [...simpleMathMode.questions, ...sampleDialogues],
} as const;
