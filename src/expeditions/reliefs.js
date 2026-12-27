/** Relieves por identificador, sin nada más: es lo único que necesita el Web Worker del terreno. */
import * as marianas from './marianas/relief.js';
import * as marRojo from './mar-rojo/relief.js';

export const RELIEFS = { marianas, 'mar-rojo': marRojo };
