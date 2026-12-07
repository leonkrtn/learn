/** The models of the trainer, in lecture order. */
import type { Model } from '../core';
import { APT_MODEL } from './apt';
import { BL_MODEL } from './bl';
import { CAPM_MODEL } from './capm';
import { GALTON_MODEL } from './galton';
import { MEASURES_MODEL } from './measures';
import { PA_MODEL } from './pa';
import { PPP_MODEL } from './ppp';
import { SMLCML_MODEL } from './smlcml';
import { TB_MODEL } from './tb';

export const MODELS: Model[] = [CAPM_MODEL, SMLCML_MODEL, APT_MODEL, MEASURES_MODEL, TB_MODEL, BL_MODEL, GALTON_MODEL, PPP_MODEL, PA_MODEL];
