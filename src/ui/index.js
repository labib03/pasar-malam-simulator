// Merakit objek ui.

import { persistenceMethods } from './persistence.js';
import { hudMethods } from './hud.js';
import { sheetsMethods } from './sheets.js';
import { panelsMethods } from './panels.js';
import { careerMethods } from './career.js';
import { ui } from './core.js';

Object.assign(ui, persistenceMethods, hudMethods, sheetsMethods, panelsMethods, careerMethods);
export { ui };
