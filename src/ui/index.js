// Merakit objek ui.

import { persistenceMethods } from './persistence.js';
import { fieldSheetMethods } from './field-sheet.js';
import { hudMethods } from './hud.js';
import { sheetsMethods } from './sheets.js';
import { panelsMethods } from './panels.js';
import { careerMethods } from './career.js';
import { inboxMethods } from './inbox.js';
import { leaseMethods } from './lease.js';
import { bursaMethods } from './bursa.js';
import { minigameMethods } from './minigame.js';
import { ui } from './core.js';

Object.assign(ui, persistenceMethods, fieldSheetMethods, hudMethods, sheetsMethods, panelsMethods, careerMethods, inboxMethods, leaseMethods, bursaMethods, minigameMethods);
export { ui };
