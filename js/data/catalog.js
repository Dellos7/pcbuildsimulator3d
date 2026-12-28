// ---------------------------------------------------------------------------
// Catálogo de componentes del simulador.
// Las especificaciones son las que luego usan las reglas de compatibilidad
// (js/compat.js) y el generador de piezas 3D (js/scene/parts.js).
// Medidas: longitudes en mm, dimensiones de caja en cm, potencia en W.
// ---------------------------------------------------------------------------

import { BOARD_CONNECTIONS, describePorts, describeSlots } from './connectivity.js';

export const CATEGORIES = [
  { id: 'case',        name: 'Caja / Torre',           icon: '🗄️', max: 1,  color: '#8a93a5' },
  { id: 'motherboard', name: 'Placa base',             icon: '🧩', max: 1,  color: '#2f6b3f' },
  { id: 'cpu',         name: 'Procesador (CPU)',       icon: '🧠', max: 1,  color: '#b9bec7' },
  { id: 'cooler',      name: 'Refrigeración',          icon: '❄️', max: 1,  color: '#9aa4b2' },
  { id: 'ram',         name: 'Memoria RAM',            icon: '💾', max: 8,  color: '#3f7d5c' },
  { id: 'gpu',         name: 'Tarjeta gráfica',        icon: '🎮', max: 1,  color: '#4a4f59' },
  { id: 'storage',     name: 'Almacenamiento',         icon: '🗃️', max: 8,  color: '#5b6472' },
  { id: 'psu',         name: 'Fuente de alimentación', icon: '🔌', max: 1,  color: '#7c8085' },
  { id: 'fan',         name: 'Ventiladores de caja',   icon: '🌀', max: 10, color: '#6b7280' },
  { id: 'expansion',   name: 'Tarjetas de expansión',  icon: '📶', max: 4,  color: '#2f4858' },
  { id: 'optical',     name: 'Unidad óptica',          icon: '💿', max: 1,  color: '#4b5563' },
  { id: 'monitor',     name: 'Monitor / Pantalla',     icon: '🖥️', max: 1,  color: '#384b65' },
  // No es una pieza: se instala en el almacenamiento, así que no se dibuja en la torre.
  { id: 'os',          name: 'Sistema operativo',      icon: '💽', max: 1,  color: '#5a6b8c' }
];

export const CAT = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));

const KIND_LABEL = { nvme: 'SSD NVMe', 'sata-ssd': 'SSD SATA', hdd: 'Disco duro' };

// Etiquetas y formato de las especificaciones mostradas en las fichas.
export const SPEC_FIELDS = {
  case: [
    ['formFactors', 'Placas admitidas', v => v.join(', ')],
    ['psuForm', 'Formato de fuente', v => v.join(' / ')],
    ['maxGpuLen', 'GPU máxima', v => v + ' mm'],
    ['maxGpuLenRad', 'GPU máxima con radiador delante', v => v + ' mm'],
    ['maxGpuSlots', 'Grosor máximo de GPU', v => v + ' ranuras'],
    ['maxCoolerHeight', 'Disipador máximo', v => v + ' mm'],
    ['radiators', 'Radiadores', v => v.length ? v.join(', ') + ' mm' : 'No admite'],
    ['bays35', 'Bahías 3,5"', v => v],
    ['bays25', 'Bahías 2,5"', v => v],
    ['bays525', 'Bahías 5,25"', v => v],
    ['fanMounts', 'Huecos de ventilador', v => v],
    ['includedFans', 'Ventiladores incluidos', describeFans],
    ['psuPos', 'Posición de la fuente', v => ({ top: 'Arriba', front: 'En el frontal' })[v]],
    ['dims', 'Medidas (An×Al×Pr)', v => v[0] + ' × ' + v[1] + ' × ' + v[2] + ' cm']
  ],
  motherboard: [
    ['socket', 'Socket', v => v],
    ['chipset', 'Chipset', v => v],
    ['formFactor', 'Formato', v => v],
    ['memType', 'Tipo de RAM', v => v],
    ['memSlots', 'Ranuras de RAM', v => v],
    ['memMaxSpeed', 'RAM máxima', v => v + ' MHz'],
    ['memMaxGb', 'RAM máxima total', v => v + ' GB'],
    ['m2Slots', 'Ranuras M.2', v => v],
    ['sataPorts', 'Puertos SATA', v => v],
    ['pcieX16', 'Ranuras PCIe x16', v => v],
    ['pcieSlots', 'Ranuras PCIe (física y eléctrica)', describeSlots],
    ['legacyPci', 'Ranuras PCI antiguas (no PCIe)', v => v],
    ['videoPorts', 'Salidas de vídeo (requieren CPU con gráfica)', describePorts],
    ['pcieVer', 'Versión PCIe', v => v],
    ['eps', 'Conectores EPS de 8 pines', v => v],
    ['lan', 'Red Ethernet integrada', v => v],
    ['wifi', 'Wi-Fi integrado', v => v ? 'Sí' : 'No']
  ],
  cpu: [
    ['socket', 'Socket', v => v],
    ['cores', 'Núcleos', v => v],
    ['threads', 'Hilos', v => v],
    ['baseGhz', 'Frecuencia base', v => v + ' GHz'],
    ['boostGhz', 'Frecuencia turbo', v => v + ' GHz'],
    ['tdp', 'Consumo (TDP)', v => v + ' W'],
    ['memTypes', 'RAM compatible', v => v.join(' o ')],
    ['igpu', 'Gráfica integrada', v => v ? v : 'No tiene'],
    ['includedCooler', 'Disipador incluido', v => v ? 'Sí' : 'No'],
    ['win11', 'Admitida por Windows 11', v => v ? 'Sí' : 'No']
  ],
  cooler: [
    ['type', 'Tipo', v => v],
    ['sockets', 'Sockets compatibles', v => v.join(', ')],
    ['heightMm', 'Altura', v => v ? v + ' mm' : '—'],
    ['radiator', 'Radiador', v => v ? v + ' mm' : '—'],
    ['tdpMax', 'Disipación máxima', v => v + ' W'],
    ['fans', 'Ventiladores', v => v]
  ],
  ram: [
    ['memType', 'Tipo', v => v],
    ['kit', 'Contenido del kit', v => v.count + ' módulos iguales'],
    ['moduleGb', 'Capacidad del módulo', v => v + ' GB'],
    ['speed', 'Velocidad', v => v + ' MHz'],
    ['casLatency', 'Latencia', v => 'CL' + v],
    ['heightMm', 'Altura del módulo', v => v + ' mm'],
    ['voltage', 'Voltaje', v => v + ' V']
  ],
  gpu: [
    ['vramGb', 'Memoria de vídeo (VRAM)', v => v + ' GB'],
    ['lengthMm', 'Longitud', v => v + ' mm'],
    ['slots', 'Ranuras que ocupa', v => v],
    ['tdp', 'Consumo (TDP)', v => v + ' W'],
    ['pcieVer', 'Interfaz', v => 'PCIe ' + v + ' x16'],
    ['power', 'Conectores de alimentación', v => describePower(v)],
    ['videoPorts', 'Salidas de vídeo', describePorts]
  ],
  storage: [
    ['kind', 'Tipo', v => KIND_LABEL[v]],
    ['capacityGb', 'Capacidad', v => v >= 1000 ? (v / 1000) + ' TB' : v + ' GB'],
    ['interface', 'Interfaz', v => v],
    ['format', 'Formato', v => v],
    ['speed', 'Velocidad', v => v]
  ],
  psu: [
    ['watts', 'Potencia', v => v + ' W'],
    ['formFactor', 'Formato', v => v],
    ['atx', 'Norma', v => v],
    ['efficiency', 'Certificación', v => v],
    ['modular', 'Modular', v => v],
    ['depthMm', 'Profundidad', v => v + ' mm'],
    ['power', 'Conectores', v => describePower(v)],
    ['sata', 'Conectores SATA', v => v]
  ],
  fan: [
    ['sizeMm', 'Tamaño', v => v + ' mm'],
    ['rpm', 'Velocidad', v => v + ' rpm'],
    ['rgb', 'Iluminación RGB', v => v ? 'Sí' : 'No'],
    ['connector', 'Conector', v => v]
  ],
  expansion: [
    ['kind', 'Función', v => v],
    ['slotType', 'Ranura necesaria', v => v]
  ],
  monitor: [
    ['inches', 'Diagonal', v => v + ' pulgadas'],
    ['resolution', 'Resolución', v => v],
    ['refreshHz', 'Frecuencia', v => v + ' Hz'],
    ['videoPorts', 'Entradas de vídeo', describePorts],
    ['watts', 'Consumo externo a la torre', v => v + ' W']
  ],
  optical: [
    ['kind', 'Tipo', v => v],
    ['interface', 'Interfaz', v => v],
    ['format', 'Bahía necesaria', v => v]
  ],
  os: [
    ['family', 'Familia', v => v],
    ['license', 'Licencia', v => v],
    ['transfer', 'Se puede pasar a otro PC', v => v],
    ['minRamGb', 'RAM mínima', v => v + ' GB'],
    ['minDiskGb', 'Espacio mínimo en disco', v => v + ' GB'],
    ['cpu', 'Procesador', v => v],
    ['use', 'Indicado para', v => v]
  ]
};

export function describePower(p) {
  if (!p) return 'No necesita';
  const parts = [];
  if (p.pcie8) parts.push(p.pcie8 + ' × PCIe 8 pines');
  if (p.pcie6) parts.push(p.pcie6 + ' × PCIe 6 pines');
  if (p.vhpwr) parts.push(p.vhpwr + ' × 12VHPWR (16 pines)');
  if (p.eps8) parts.push(p.eps8 + ' × EPS 8 pines (CPU)');
  return parts.length ? parts.join(' + ') : 'No necesita';
}

/** Conector de la gráfica en pocas palabras, para verlo sin abrir la ficha. */
export function shortPower(p) {
  if (!p) return 'Sin cable';
  return p.vhpwr ? '12VHPWR' : p.pcie8 + ' × 8-pin';
}

/**
 * Cables PCIe de 8 pines que necesita el adaptador a 12VHPWR de una gráfica.
 * Depende de su consumo: cada cable de 8 pines da hasta 150 W.
 */
export const adapterCables = p => p.adapter ?? 4;

function describeFans(sizes) {
  const count = new Map();
  for (const mm of sizes) count.set(mm, (count.get(mm) || 0) + 1);
  return [...count].map(([mm, n]) => n + ' × ' + mm + ' mm').join(' + ');
}

/**
 * Ventiladores de serie que siguen puestos. Se pueden quitar, así que ceden su
 * hueco al radiador y a los ventiladores que añada el alumnado.
 */
export function keptCaseFans(box, cooler, addedFans) {
  const radiatorFans = cooler?.specs.radiator ? cooler.specs.fans : 0;
  const room = Math.max(0, (box?.specs.fanMounts || 0) - radiatorFans - addedFans);
  return (box?.specs.includedFans || []).slice(0, room);
}

/** Fecha de los precios. Cámbiala cada vez que los revises. */
export const PRICE_DATE = 'diciembre de 2026';

// price: precio en tiendas de España. priceEst: true si es una estimación
// (pieza descatalogada, genérica o que no se encontró a la venta).
const FREE_LICENSE = { license: 'Gratuita y de código abierto', transfer: 'Sí, en todos los que quieras' };
const RETAIL_LICENSE = { license: 'Completa (retail)', transfer: 'Sí, si la quitas del anterior' };
const OEM_LICENSE = { license: 'OEM, para equipos nuevos', transfer: 'No: se liga a la placa base', oem: true };
const WIN11_CPU = 'Intel de 8.ª generación, AMD Ryzen 2000 o posterior';

export const COMPONENTS = [
  // ------------------------------------------------------------------ CAJAS
  { id: 'case-h5flow', cat: 'case', name: 'NZXT H5 Flow', brand: 'NZXT', price: 113, color: '#e8eaee',
    specs: { formFactors: ['ATX', 'MicroATX', 'MiniITX'], psuForm: ['ATX'], maxGpuLen: 365, maxCoolerHeight: 165,
             radiators: [240, 280], bays35: 1, bays25: 2, bays525: 0, fanMounts: 4, dims: [22.7, 46, 44.5] } },
  { id: 'case-pop-air', cat: 'case', name: 'Fractal Design Pop Air', brand: 'Fractal Design', price: 108, color: '#dfe3e8',
    specs: { formFactors: ['ATX', 'MicroATX', 'MiniITX'], psuForm: ['ATX'], maxGpuLen: 405, maxCoolerHeight: 170,
             radiators: [240, 280, 360], bays35: 2, bays25: 2, bays525: 1, fanMounts: 6, dims: [21.5, 47.5, 45] } },
  { id: 'case-purebase500', cat: 'case', name: 'be quiet! Pure Base 500 (silenciosa)', brand: 'be quiet!', price: 120, priceEst: true, color: '#d4d8df',
    specs: { formFactors: ['ATX', 'MicroATX', 'MiniITX'], psuForm: ['ATX'], maxGpuLen: 369, maxCoolerHeight: 190,
             radiators: [240, 280, 360], bays35: 2, bays25: 5, bays525: 0, fanMounts: 5, dims: [23.2, 46.3, 45] } },
  { id: 'case-q300l', cat: 'case', name: 'Cooler Master MasterBox Q300L', brand: 'Cooler Master', price: 77, color: '#cfd4db',
    specs: { formFactors: ['MicroATX', 'MiniITX'], psuForm: ['ATX'], maxGpuLen: 360, maxGpuLenRad: 295, maxCoolerHeight: 159,
             radiators: [240], bays35: 1, bays25: 2, bays525: 0, fanMounts: 4, dims: [23, 38.7, 38.1] } },
  { id: 'case-nr200', cat: 'case', name: 'Cooler Master NR200 (Mini-ITX)', brand: 'Cooler Master', price: 95, priceEst: true, color: '#eceff3',
    specs: { formFactors: ['MiniITX'], psuForm: ['SFX'], maxGpuLen: 330, maxGpuSlots: 3, maxCoolerHeight: 155,
             radiators: [240], bays35: 0, bays25: 2, bays525: 0, fanMounts: 4, dims: [18, 29.2, 37.6], psuPos: 'front' } },
  { id: 'case-4000d', cat: 'case', name: 'Corsair 4000D Airflow', brand: 'Corsair', price: 109, color: '#d7dbe2',
    specs: { formFactors: ['ATX', 'MicroATX', 'MiniITX'], psuForm: ['ATX'], maxGpuLen: 360, maxCoolerHeight: 170,
             radiators: [240, 280, 360], bays35: 2, bays25: 2, bays525: 0, fanMounts: 6, includedFans: [120, 120], dims: [23, 45.3, 46.6] } },
  { id: 'case-lancool216', cat: 'case', name: 'Lian Li Lancool 216 (frontal de rejilla)', brand: 'Lian Li', price: 83, color: '#cdd2da',
    specs: { formFactors: ['ATX', 'MicroATX', 'MiniITX', 'E-ATX'], psuForm: ['ATX'], maxGpuLen: 392, maxCoolerHeight: 180,
             radiators: [240, 280, 360], bays35: 2, bays25: 4, bays525: 0, fanMounts: 7, includedFans: [140, 160, 160], dims: [23.5, 49.2, 48.1] } },
  { id: 'case-o11evo', cat: 'case', name: 'Lian Li O11 Dynamic EVO', brand: 'Lian Li', price: 140, color: '#f0f2f5',
    specs: { formFactors: ['ATX', 'MicroATX', 'MiniITX', 'E-ATX'], psuForm: ['ATX', 'SFX'], maxGpuLen: 423, maxCoolerHeight: 167,
             radiators: [240, 280, 360], bays35: 2, bays25: 4, bays525: 0, fanMounts: 10, dims: [28.5, 46.5, 46.5] } },
  { id: 'case-basic', cat: 'case', name: 'Torre básica de oficina (con bahía DVD)', brand: 'Genérica', price: 32, priceEst: true, color: '#c9ced6',
    specs: { formFactors: ['MicroATX', 'MiniITX'], psuForm: ['ATX'], maxGpuLen: 290, maxCoolerHeight: 150,
             radiators: [], bays35: 2, bays25: 1, bays525: 2, fanMounts: 2, dims: [20.5, 41, 40], psuPos: 'top' } },

  // ------------------------------------------------------------ PLACAS BASE
  { id: 'mb-b650m-k', cat: 'motherboard', name: 'ASUS PRIME B650M-K', brand: 'ASUS', price: 121, color: '#1c4a37',
    specs: { socket: 'AM5', chipset: 'B650', formFactor: 'MicroATX', memType: 'DDR5', memSlots: 2, memMaxSpeed: 6400,
             memMaxGb: 96, m2Slots: 2, sataPorts: 4, pcieX16: 1, pcieSmall: 1, pcieVer: '4.0', eps: 1, lan: '2,5 Gbps', wifi: false } },
  { id: 'mb-b650m-pro-rs', cat: 'motherboard', name: 'ASRock B650M Pro RS', brand: 'ASRock', price: 171, color: '#1d3c47',
    specs: { socket: 'AM5', chipset: 'B650', formFactor: 'MicroATX', memType: 'DDR5', memSlots: 4, memMaxSpeed: 7200,
             memMaxGb: 192, m2Slots: 3, sataPorts: 4, pcieX16: 2, pcieSmall: 0, pcieVer: '4.0', eps: 1, lan: '2,5 Gbps', wifi: false } },
  { id: 'mb-b650-tomahawk', cat: 'motherboard', name: 'MSI MAG B650 TOMAHAWK WIFI', brand: 'MSI', price: 220, priceEst: true, color: '#16303f',
    specs: { socket: 'AM5', chipset: 'B650', formFactor: 'ATX', memType: 'DDR5', memSlots: 4, memMaxSpeed: 6600,
             memMaxGb: 128, m2Slots: 3, sataPorts: 6, pcieX16: 2, pcieSmall: 2, pcieVer: '4.0', eps: 2, lan: '2,5 Gbps', wifi: true } },
  { id: 'mb-b650-plus', cat: 'motherboard', name: 'ASUS TUF GAMING B650-PLUS WIFI', brand: 'ASUS', price: 183, color: '#22262d',
    specs: { socket: 'AM5', chipset: 'B650', formFactor: 'ATX', memType: 'DDR5', memSlots: 4, memMaxSpeed: 7600,
             memMaxGb: 256, m2Slots: 3, sataPorts: 4, pcieVer: '4.0', eps: 1, lan: '2,5 Gbps', wifi: true } },
  { id: 'mb-x670e-plus', cat: 'motherboard', name: 'ASUS TUF GAMING X670E-PLUS', brand: 'ASUS', price: 290, priceEst: true, color: '#23272e',
    specs: { socket: 'AM5', chipset: 'X670E', formFactor: 'ATX', memType: 'DDR5', memSlots: 4, memMaxSpeed: 6400,
             memMaxGb: 128, m2Slots: 4, sataPorts: 6, pcieX16: 2, pcieSmall: 1, pcieVer: '5.0', eps: 2, lan: '2,5 Gbps', wifi: true } },
  { id: 'mb-b550-aorus', cat: 'motherboard', name: 'Gigabyte B550 AORUS ELITE V2', brand: 'Gigabyte', price: 180, priceEst: true, color: '#1a2b38',
    specs: { socket: 'AM4', chipset: 'B550', formFactor: 'ATX', memType: 'DDR4', memSlots: 4, memMaxSpeed: 4400,
             memMaxGb: 128, m2Slots: 2, sataPorts: 6, pcieX16: 2, pcieSmall: 3, pcieVer: '4.0', eps: 1, lan: '2,5 Gbps', wifi: false } },
  { id: 'mb-b550m-pro', cat: 'motherboard', name: 'MSI PRO B550M-P GEN3', brand: 'MSI', price: 105, color: '#1c3e32',
    specs: { socket: 'AM4', chipset: 'B550', formFactor: 'MicroATX', memType: 'DDR4', memSlots: 4, memMaxSpeed: 4400,
             memMaxGb: 128, m2Slots: 1, sataPorts: 4, pcieX16: 1, pcieSmall: 2, pcieVer: '3.0', eps: 1, lan: '1 Gbps', wifi: false } },
  { id: 'mb-a320m', cat: 'motherboard', name: 'ASRock A320M-HDV', brand: 'ASRock', price: 75, priceEst: true, color: '#1d4633',
    specs: { socket: 'AM4', chipset: 'A320', formFactor: 'MicroATX', memType: 'DDR4', memSlots: 2, memMaxSpeed: 3200,
             memMaxGb: 32, m2Slots: 1, sataPorts: 4, pcieX16: 1, pcieSmall: 1, pcieVer: '3.0', eps: 1, lan: '1 Gbps', wifi: false } },
  { id: 'mb-z790a', cat: 'motherboard', name: 'ASUS ROG STRIX Z790-A GAMING', brand: 'ASUS', price: 320, priceEst: true, color: '#262b33',
    specs: { socket: 'LGA1700', chipset: 'Z790', formFactor: 'ATX', memType: 'DDR5', memSlots: 4, memMaxSpeed: 7800,
             memMaxGb: 128, m2Slots: 4, sataPorts: 4, pcieX16: 2, pcieSmall: 1, pcieVer: '5.0', eps: 2, lan: '2,5 Gbps', wifi: true } },
  { id: 'mb-z690-ud-ddr4', cat: 'motherboard', name: 'Gigabyte Z690 UD DDR4', brand: 'Gigabyte', price: 170, priceEst: true, color: '#1e2a36',
    specs: { socket: 'LGA1700', chipset: 'Z690', formFactor: 'ATX', memType: 'DDR4', memSlots: 4, memMaxSpeed: 5333,
             memMaxGb: 128, m2Slots: 3, sataPorts: 6, pcieX16: 2, pcieSmall: 2, pcieVer: '5.0', eps: 2, lan: '2,5 Gbps', wifi: false } },
  { id: 'mb-b760-plus-d4', cat: 'motherboard', name: 'ASUS TUF GAMING B760-PLUS WIFI D4 (DDR4)', brand: 'ASUS', price: 190, priceEst: true, color: '#22262d',
    specs: { socket: 'LGA1700', chipset: 'B760', formFactor: 'ATX', memType: 'DDR4', memSlots: 4, memMaxSpeed: 5333,
             memMaxGb: 192, m2Slots: 3, sataPorts: 4, pcieVer: '5.0', eps: 1, lan: '2,5 Gbps', wifi: true } },
  { id: 'mb-b760-plus', cat: 'motherboard', name: 'ASUS TUF GAMING B760-PLUS WIFI (DDR5)', brand: 'ASUS', price: 200, color: '#22262d',
    specs: { socket: 'LGA1700', chipset: 'B760', formFactor: 'ATX', memType: 'DDR5', memSlots: 4, memMaxSpeed: 7200,
             memMaxGb: 192, m2Slots: 3, sataPorts: 4, pcieVer: '5.0', eps: 1, lan: '2,5 Gbps', wifi: true } },
  { id: 'mb-b760m-p', cat: 'motherboard', name: 'MSI PRO B760M-P DDR4', brand: 'MSI', price: 91, color: '#1b3b42',
    specs: { socket: 'LGA1700', chipset: 'B760', formFactor: 'MicroATX', memType: 'DDR4', memSlots: 4, memMaxSpeed: 4800,
             memMaxGb: 128, m2Slots: 2, sataPorts: 4, pcieX16: 1, pcieSmall: 2, pcieVer: '4.0', eps: 1, lan: '1 Gbps', wifi: false } },
  { id: 'mb-h610m', cat: 'motherboard', name: 'MSI PRO H610M-B DDR4', brand: 'MSI', price: 75, priceEst: true, color: '#1b4234',
    specs: { socket: 'LGA1700', chipset: 'H610', formFactor: 'MicroATX', memType: 'DDR4', memSlots: 2, memMaxSpeed: 3200,
             memMaxGb: 64, m2Slots: 1, sataPorts: 4, pcieX16: 1, pcieSmall: 1, pcieVer: '4.0', eps: 1, lan: '1 Gbps', wifi: false } },
  { id: 'mb-b760i', cat: 'motherboard', name: 'ASUS ROG STRIX B760-I (Mini-ITX)', brand: 'ASUS', price: 189, color: '#2a2f37',
    specs: { socket: 'LGA1700', chipset: 'B760', formFactor: 'MiniITX', memType: 'DDR5', memSlots: 2, memMaxSpeed: 7200,
             memMaxGb: 96, m2Slots: 2, sataPorts: 4, pcieX16: 1, pcieSmall: 0, pcieVer: '5.0', eps: 1, lan: '2,5 Gbps', wifi: true } },
  { id: 'mb-h110m', cat: 'motherboard', name: 'ASUS H110M-K (antigua, 2016)', brand: 'ASUS', price: 45, priceEst: true, color: '#255540',
    specs: { socket: 'LGA1151', chipset: 'H110', formFactor: 'MicroATX', memType: 'DDR4', memSlots: 2, memMaxSpeed: 2133,
             memMaxGb: 32, m2Slots: 0, sataPorts: 4, pcieX16: 1, pcieSmall: 2, pcieVer: '3.0', eps: 1, lan: '1 Gbps', wifi: false } },

  // ------------------------------------------------------------ PROCESADORES
  { id: 'cpu-7600', cat: 'cpu', name: 'AMD Ryzen 5 7600', brand: 'AMD', price: 179, color: '#c8cdd6',
    specs: { socket: 'AM5', cores: 6, threads: 12, baseGhz: 3.8, boostGhz: 5.1, tdp: 65, memTypes: ['DDR5'],
             igpu: 'Radeon Graphics (2 CU)', includedCooler: true } },
  { id: 'cpu-7600x', cat: 'cpu', name: 'AMD Ryzen 5 7600X', brand: 'AMD', price: 191, color: '#c8cdd6',
    specs: { socket: 'AM5', cores: 6, threads: 12, baseGhz: 4.7, boostGhz: 5.3, tdp: 105, memTypes: ['DDR5'],
             igpu: 'Radeon Graphics (2 CU)', includedCooler: false } },
  { id: 'cpu-7700', cat: 'cpu', name: 'AMD Ryzen 7 7700', brand: 'AMD', price: 329, color: '#c8cdd6',
    specs: { socket: 'AM5', cores: 8, threads: 16, baseGhz: 3.8, boostGhz: 5.3, tdp: 65, memTypes: ['DDR5'],
             igpu: 'Radeon Graphics (2 CU)', includedCooler: true } },
  { id: 'cpu-9700x', cat: 'cpu', name: 'AMD Ryzen 7 9700X', brand: 'AMD', price: 308, color: '#c8cdd6',
    specs: { socket: 'AM5', cores: 8, threads: 16, baseGhz: 3.8, boostGhz: 5.5, tdp: 65, memTypes: ['DDR5'],
             igpu: 'Radeon Graphics (2 CU)', includedCooler: false } },
  { id: 'cpu-7800x3d', cat: 'cpu', name: 'AMD Ryzen 7 7800X3D', brand: 'AMD', price: 356, color: '#c8cdd6',
    specs: { socket: 'AM5', cores: 8, threads: 16, baseGhz: 4.2, boostGhz: 5.0, tdp: 120, memTypes: ['DDR5'],
             igpu: 'Radeon Graphics (2 CU)', includedCooler: false } },
  { id: 'cpu-7900', cat: 'cpu', name: 'AMD Ryzen 9 7900', brand: 'AMD', price: 380, color: '#c8cdd6',
    specs: { socket: 'AM5', cores: 12, threads: 24, baseGhz: 3.7, boostGhz: 5.4, tdp: 65, memTypes: ['DDR5'],
             igpu: 'Radeon Graphics (2 CU)', includedCooler: true } },
  { id: 'cpu-7950x', cat: 'cpu', name: 'AMD Ryzen 9 7950X', brand: 'AMD', price: 489, priceEst: true, color: '#c8cdd6',
    specs: { socket: 'AM5', cores: 16, threads: 32, baseGhz: 4.5, boostGhz: 5.7, tdp: 170, memTypes: ['DDR5'],
             igpu: 'Radeon Graphics (2 CU)', includedCooler: false } },
  { id: 'cpu-5600g', cat: 'cpu', name: 'AMD Ryzen 5 5600G', brand: 'AMD', price: 165, priceEst: true, color: '#d2d7de',
    specs: { socket: 'AM4', cores: 6, threads: 12, baseGhz: 3.9, boostGhz: 4.4, tdp: 65, memTypes: ['DDR4'],
             igpu: 'Radeon Vega 7', includedCooler: true } },
  { id: 'cpu-5600', cat: 'cpu', name: 'AMD Ryzen 5 5600', brand: 'AMD', price: 156, color: '#d2d7de',
    specs: { socket: 'AM4', cores: 6, threads: 12, baseGhz: 3.5, boostGhz: 4.4, tdp: 65, memTypes: ['DDR4'],
             igpu: null, includedCooler: true } },
  { id: 'cpu-5950x', cat: 'cpu', name: 'AMD Ryzen 9 5950X', brand: 'AMD', price: 377, color: '#d2d7de',
    specs: { socket: 'AM4', cores: 16, threads: 32, baseGhz: 3.4, boostGhz: 4.9, tdp: 105, memTypes: ['DDR4'],
             igpu: null, includedCooler: false } },
  { id: 'cpu-3200g', cat: 'cpu', name: 'AMD Ryzen 3 3200G', brand: 'AMD', price: 75, color: '#d2d7de',
    specs: { socket: 'AM4', cores: 4, threads: 4, baseGhz: 3.6, boostGhz: 4.0, tdp: 65, memTypes: ['DDR4'],
             igpu: 'Radeon Vega 8', includedCooler: true } },
  { id: 'cpu-12100', cat: 'cpu', name: 'Intel Core i3-12100', brand: 'Intel', price: 146, color: '#b8c4d2',
    specs: { socket: 'LGA1700', cores: 4, threads: 8, baseGhz: 3.3, boostGhz: 4.3, tdp: 89, memTypes: ['DDR4', 'DDR5'],
             igpu: 'Intel UHD 730', includedCooler: true } },
  { id: 'cpu-12400', cat: 'cpu', name: 'Intel Core i5-12400', brand: 'Intel', price: 184, color: '#b8c4d2',
    specs: { socket: 'LGA1700', cores: 6, threads: 12, baseGhz: 2.5, boostGhz: 4.4, tdp: 117, memTypes: ['DDR4', 'DDR5'],
             igpu: 'Intel UHD 730', includedCooler: true } },
  { id: 'cpu-13400f', cat: 'cpu', name: 'Intel Core i5-13400F', brand: 'Intel', price: 165, priceEst: true, color: '#b8c4d2',
    specs: { socket: 'LGA1700', cores: 10, threads: 16, baseGhz: 2.5, boostGhz: 4.6, tdp: 148, memTypes: ['DDR4', 'DDR5'],
             igpu: null, includedCooler: true } },
  { id: 'cpu-14400', cat: 'cpu', name: 'Intel Core i5-14400', brand: 'Intel', price: 173, color: '#b8c4d2',
    specs: { socket: 'LGA1700', cores: 10, threads: 16, baseGhz: 2.5, boostGhz: 4.7, tdp: 148, memTypes: ['DDR4', 'DDR5'],
             igpu: 'Intel UHD 730', includedCooler: true } },
  { id: 'cpu-14500', cat: 'cpu', name: 'Intel Core i5-14500', brand: 'Intel', price: 273, color: '#b8c4d2',
    specs: { socket: 'LGA1700', cores: 14, threads: 20, baseGhz: 2.6, boostGhz: 5, tdp: 154, memTypes: ['DDR4', 'DDR5'],
             igpu: 'Intel UHD 770', includedCooler: true } },
  { id: 'cpu-14700', cat: 'cpu', name: 'Intel Core i7-14700', brand: 'Intel', price: 366, color: '#b8c4d2',
    specs: { socket: 'LGA1700', cores: 20, threads: 28, baseGhz: 2.1, boostGhz: 5.4, tdp: 219, memTypes: ['DDR4', 'DDR5'],
             igpu: 'Intel UHD 770', includedCooler: true } },
  { id: 'cpu-14700k', cat: 'cpu', name: 'Intel Core i7-14700K', brand: 'Intel', price: 389, color: '#b8c4d2',
    specs: { socket: 'LGA1700', cores: 20, threads: 28, baseGhz: 3.4, boostGhz: 5.6, tdp: 253, memTypes: ['DDR4', 'DDR5'],
             igpu: 'Intel UHD 770', includedCooler: false } },
  { id: 'cpu-14900k', cat: 'cpu', name: 'Intel Core i9-14900K', brand: 'Intel', price: 512, color: '#b8c4d2',
    specs: { socket: 'LGA1700', cores: 24, threads: 32, baseGhz: 3.2, boostGhz: 6.0, tdp: 253, memTypes: ['DDR4', 'DDR5'],
             igpu: 'Intel UHD 770', includedCooler: false } },
  { id: 'cpu-i3-6100', cat: 'cpu', name: 'Intel Core i3-6100 (antiguo, 2015)', brand: 'Intel', price: 30, priceEst: true, color: '#c3ccd8',
    specs: { socket: 'LGA1151', cores: 2, threads: 4, baseGhz: 3.7, boostGhz: 3.7, tdp: 51, memTypes: ['DDR4'],
             igpu: 'Intel HD 530', includedCooler: true, win11: false } },

  // ---------------------------------------------------------- REFRIGERACIÓN
  { id: 'cool-wraith', cat: 'cooler', name: 'AMD Wraith Stealth (el que viene con la CPU)', brand: 'AMD', price: 0, color: '#808388',
    specs: { type: 'Aire', sockets: ['AM4', 'AM5'], heightMm: 54, radiator: null, tdpMax: 65, fans: 1, stock: true } },
  { id: 'cool-laminar', cat: 'cooler', name: 'Intel Laminar RM1 (el que viene con la CPU)', brand: 'Intel', price: 0, color: '#808388',
    specs: { type: 'Aire', sockets: ['LGA1700'], heightMm: 47, radiator: null, tdpMax: 65, fans: 1, stock: true } },
  { id: 'cool-freezer36', cat: 'cooler', name: 'Arctic Freezer 36', brand: 'Arctic', price: 26, color: '#748091',
    specs: { type: 'Aire', sockets: ['AM4', 'AM5', 'LGA1700'], heightMm: 159, radiator: null, tdpMax: 220, fans: 2, ramClearance: 42 } },
  { id: 'cool-212', cat: 'cooler', name: 'Cooler Master Hyper 212 Black', brand: 'Cooler Master', price: 13, color: '#7e8794',
    specs: { type: 'Aire', sockets: ['AM4', 'AM5', 'LGA1700', 'LGA1200', 'LGA1151'], heightMm: 159, radiator: null, tdpMax: 150, fans: 1, ramClearance: 38 } },
  { id: 'cool-nhd15', cat: 'cooler', name: 'Noctua NH-D15 (doble torre)', brand: 'Noctua', price: 130, color: '#8d99a8',
    specs: { type: 'Aire', sockets: ['AM4', 'AM5', 'LGA1700', 'LGA1200'], heightMm: 165, radiator: null, tdpMax: 250, fans: 2, towers: 2, ramClearance: 32 } },
  { id: 'cool-pa120se', cat: 'cooler', name: 'Thermalright Peerless Assassin 120 SE (doble torre)', brand: 'Thermalright', price: 45, color: '#858e9a',
    specs: { type: 'Aire', sockets: ['AM4', 'AM5', 'LGA1700'], heightMm: 155, radiator: null, tdpMax: 265, fans: 2, towers: 2, ramClearance: 35 } },
  { id: 'cool-nhl9i', cat: 'cooler', name: 'Noctua NH-L9i (perfil bajo)', brand: 'Noctua', price: 52, color: '#8d99a8',
    specs: { type: 'Aire', sockets: ['LGA1700', 'LGA1200'], heightMm: 37, radiator: null, tdpMax: 65, fans: 1 } },
  { id: 'cool-purerock2', cat: 'cooler', name: 'be quiet! Pure Rock 2', brand: 'be quiet!', price: 40, priceEst: true, color: '#6f7784',
    specs: { type: 'Aire', sockets: ['AM4', 'AM5', 'LGA1700', 'LGA1200', 'LGA1151'], heightMm: 155, radiator: null, tdpMax: 150, fans: 1, ramClearance: 40 } },
  { id: 'cool-h100i', cat: 'cooler', name: 'Corsair iCUE H100i (líquida 240)', brand: 'Corsair', price: 120, priceEst: true, color: '#586374',
    specs: { type: 'Líquida (AIO)', sockets: ['AM4', 'AM5', 'LGA1700', 'LGA1200'], heightMm: null, radiator: 240, tdpMax: 250, fans: 2 } },
  { id: 'cool-lf2-280', cat: 'cooler', name: 'Arctic Liquid Freezer II 280 (líquida)', brand: 'Arctic', price: 80, priceEst: true, color: '#586374',
    specs: { type: 'Líquida (AIO)', sockets: ['AM4', 'AM5', 'LGA1700'], heightMm: null, radiator: 280, tdpMax: 300, fans: 2 } },
  { id: 'cool-kraken360', cat: 'cooler', name: 'NZXT Kraken 360 (líquida 360)', brand: 'NZXT', price: 190, priceEst: true, color: '#586374',
    specs: { type: 'Líquida (AIO)', sockets: ['AM4', 'AM5', 'LGA1700'], heightMm: null, radiator: 360, tdpMax: 300, fans: 3 } },

  // ------------------------------------------------------------- MEMORIA RAM
  { id: 'ram-lpx8-3200', cat: 'ram', name: 'Corsair Vengeance LPX 8 GB DDR4-3200', brand: 'Corsair', price: 78, color: '#2f3b4a',
    specs: { memType: 'DDR4', moduleGb: 8, speed: 3200, casLatency: 16, heightMm: 34, voltage: 1.35 } },
  { id: 'ram-lpx16-3200', cat: 'ram', name: 'Corsair Vengeance LPX 16 GB DDR4-3200', brand: 'Corsair', price: 138, color: '#2f3b4a',
    specs: { memType: 'DDR4', moduleGb: 16, speed: 3200, casLatency: 16, heightMm: 34, voltage: 1.35 } },
  { id: 'ram-lpx32-3200', cat: 'ram', name: 'Corsair Vengeance LPX 32 GB DDR4-3200', brand: 'Corsair', price: 320, priceEst: true, color: '#2f3b4a',
    specs: { memType: 'DDR4', moduleGb: 32, speed: 3200, casLatency: 16, heightMm: 34, voltage: 1.35 } },
  { id: 'ram-tz16-3600', cat: 'ram', name: 'G.Skill Trident Z RGB 16 GB DDR4-3600', brand: 'G.Skill', price: 170, priceEst: true, color: '#4a4f5c',
    specs: { memType: 'DDR4', moduleGb: 16, speed: 3600, casLatency: 18, heightMm: 44, voltage: 1.35 } },
  { id: 'ram-value8-2666', cat: 'ram', name: 'Kingston ValueRAM 8 GB DDR4-2666', brand: 'Kingston', price: 80, priceEst: true, color: '#2b3543',
    specs: { memType: 'DDR4', moduleGb: 8, speed: 2666, casLatency: 19, heightMm: 31, voltage: 1.2 } },
  { id: 'ram-crucial8-5600', cat: 'ram', name: 'Crucial 8 GB DDR5-5600', brand: 'Crucial', price: 175, priceEst: true, color: '#1f4a3c',
    specs: { memType: 'DDR5', moduleGb: 8, speed: 5600, casLatency: 46, heightMm: 32, voltage: 1.1 } },
  { id: 'ram-fury16-5600', cat: 'ram', name: 'Kingston Fury Beast 16 GB DDR5-5600', brand: 'Kingston', price: 341, color: '#1f4a3c',
    specs: { memType: 'DDR5', moduleGb: 16, speed: 5600, casLatency: 36, heightMm: 35, voltage: 1.25 } },
  { id: 'ram-veng32-6000', cat: 'ram', name: 'Corsair Vengeance 32 GB DDR5-6000', brand: 'Corsair', price: 570, color: '#1f4a3c',
    specs: { memType: 'DDR5', moduleGb: 32, speed: 6000, casLatency: 30, heightMm: 35, voltage: 1.35 } },
  { id: 'ram-tz5-16-6400', cat: 'ram', name: 'G.Skill Trident Z5 RGB 16 GB DDR5-6400', brand: 'G.Skill', price: 393, priceEst: true, color: '#3d5b52',
    specs: { memType: 'DDR5', moduleGb: 16, speed: 6400, casLatency: 32, heightMm: 44, voltage: 1.4 } },
  { id: 'ram-dom32-7200', cat: 'ram', name: 'Corsair Dominator Titanium 32 GB DDR5-7200', brand: 'Corsair', price: 800, priceEst: true, color: '#3d5b52',
    specs: { memType: 'DDR5', moduleGb: 32, speed: 7200, casLatency: 34, heightMm: 56, voltage: 1.45 } },
  { id: 'ram-ddr3-8', cat: 'ram', name: 'Crucial 8 GB DDR3-1600 (antigua)', brand: 'Crucial', price: 35, priceEst: true, color: '#3a3f4a',
    specs: { memType: 'DDR3', moduleGb: 8, speed: 1600, casLatency: 11, heightMm: 30, voltage: 1.5 } },

  // -------------------------------------------------------- TARJETAS GRÁFICAS
  { id: 'gpu-4060', cat: 'gpu', name: 'NVIDIA RTX 4060 (ASUS Dual)', brand: 'NVIDIA', price: 650, priceEst: true, color: '#3b4049',
    specs: { vramGb: 8, lengthMm: 227, slots: 2, tdp: 115, pcieVer: '4.0', power: { pcie8: 1 } } },
  { id: 'gpu-4060ti', cat: 'gpu', name: 'NVIDIA RTX 4060 Ti 8 GB', brand: 'NVIDIA', price: 750, priceEst: true, color: '#383d46',
    specs: { vramGb: 8, lengthMm: 240, slots: 2, tdp: 160, pcieVer: '4.0', power: { pcie8: 1 } } },
  { id: 'gpu-4060ti-16', cat: 'gpu', name: 'NVIDIA RTX 4060 Ti 16 GB (MSI Ventus 2X)', brand: 'NVIDIA', price: 1000, priceEst: true, color: '#383d46',
    specs: { vramGb: 16, lengthMm: 199, slots: 2, tdp: 165, pcieVer: '4.0', power: { pcie8: 1 } } },
  { id: 'gpu-3060-12', cat: 'gpu', name: 'NVIDIA RTX 3060 12 GB (MSI Ventus 2X)', brand: 'NVIDIA', price: 480, color: '#3e434c',
    specs: { vramGb: 12, lengthMm: 235, slots: 2, tdp: 170, pcieVer: '4.0', power: { pcie8: 1 } } },
  { id: 'gpu-4070s', cat: 'gpu', name: 'NVIDIA RTX 4070 SUPER (MSI Ventus 3X)', brand: 'NVIDIA', price: 1200, priceEst: true, color: '#33383f',
    specs: { vramGb: 12, lengthMm: 308, slots: 3, tdp: 220, pcieVer: '4.0', power: { vhpwr: 1, adapter: 2 } } },
  { id: 'gpu-4070tis', cat: 'gpu', name: 'NVIDIA RTX 4070 Ti SUPER 16 GB (MSI Ventus 3X)', brand: 'NVIDIA', price: 1600, priceEst: true, color: '#31363d',
    specs: { vramGb: 16, lengthMm: 308, slots: 3, tdp: 285, pcieVer: '4.0', power: { vhpwr: 1, adapter: 2 } } },
  { id: 'gpu-4080s', cat: 'gpu', name: 'NVIDIA RTX 4080 SUPER', brand: 'NVIDIA', price: 1790, priceEst: true, color: '#2e333a',
    specs: { vramGb: 16, lengthMm: 336, slots: 3, tdp: 320, pcieVer: '4.0', power: { vhpwr: 1 } } },
  { id: 'gpu-4090', cat: 'gpu', name: 'NVIDIA RTX 4090 (Gigabyte Gaming OC)', brand: 'NVIDIA', price: 3990, priceEst: true, color: '#292d34',
    specs: { vramGb: 24, lengthMm: 340, slots: 4, tdp: 450, pcieVer: '4.0', power: { vhpwr: 1 } } },
  { id: 'gpu-3090', cat: 'gpu', name: 'NVIDIA RTX 3090 24 GB (ASUS TUF, segunda mano)', brand: 'NVIDIA', price: 1000, priceEst: true, color: '#2c3138',
    specs: { vramGb: 24, lengthMm: 300, slots: 3, tdp: 350, pcieVer: '4.0', power: { pcie8: 2 } } },
  { id: 'gpu-5090', cat: 'gpu', name: 'NVIDIA RTX 5090 32 GB (MSI Ventus 3X)', brand: 'NVIDIA', price: 10000, color: '#262a31',
    specs: { vramGb: 32, lengthMm: 325, slots: 4, tdp: 575, pcieVer: '5.0', power: { vhpwr: 1 } } },
  { id: 'gpu-a5000', cat: 'gpu', name: 'NVIDIA RTX A5000 24 GB (estación de trabajo)', brand: 'NVIDIA', price: 2600, priceEst: true, color: '#3a4038',
    specs: { vramGb: 24, lengthMm: 267, slots: 2, tdp: 230, pcieVer: '4.0', power: { pcie8: 1 }, videoPorts: ['DisplayPort'] } },
  { id: 'gpu-4000ada', cat: 'gpu', name: 'NVIDIA RTX 4000 Ada 20 GB (estación de trabajo)', brand: 'NVIDIA', price: 2000, priceEst: true, color: '#3a4038',
    specs: { vramGb: 20, lengthMm: 241, slots: 1, tdp: 130, pcieVer: '4.0', power: { vhpwr: 1, adapter: 1 }, videoPorts: ['DisplayPort'] } },
  { id: 'gpu-3050', cat: 'gpu', name: 'NVIDIA RTX 3050 6 GB', brand: 'NVIDIA', price: 290, color: '#41464f',
    specs: { vramGb: 6, lengthMm: 170, slots: 2, tdp: 70, pcieVer: '4.0', power: null } },
  { id: 'gpu-1650lp', cat: 'gpu', name: 'NVIDIA GTX 1650 (perfil bajo)', brand: 'NVIDIA', price: 220, priceEst: true, color: '#474c55',
    specs: { vramGb: 4, lengthMm: 145, slots: 2, tdp: 75, pcieVer: '3.0', power: null } },
  { id: 'gpu-rx6600', cat: 'gpu', name: 'AMD Radeon RX 6600', brand: 'AMD', price: 510, priceEst: true, color: '#4b3b3d',
    specs: { vramGb: 8, lengthMm: 200, slots: 2, tdp: 132, pcieVer: '4.0', power: { pcie8: 1 } } },
  { id: 'gpu-7600', cat: 'gpu', name: 'AMD Radeon RX 7600 (Sapphire Pulse)', brand: 'AMD', price: 519, color: '#4a3a3c',
    specs: { vramGb: 8, lengthMm: 240, slots: 2, tdp: 165, pcieVer: '4.0', power: { pcie8: 1 } } },
  { id: 'gpu-7800xt', cat: 'gpu', name: 'AMD Radeon RX 7800 XT 16 GB (Sapphire Pulse)', brand: 'AMD', price: 940, priceEst: true, color: '#46312f',
    specs: { vramGb: 16, lengthMm: 280, slots: 3, tdp: 266, pcieVer: '4.0', power: { pcie8: 2 } } },
  { id: 'gpu-7900xt', cat: 'gpu', name: 'AMD Radeon RX 7900 XT 20 GB (Sapphire Pulse)', brand: 'AMD', price: 990, priceEst: true, color: '#442c2d',
    specs: { vramGb: 20, lengthMm: 313, slots: 3, tdp: 331, pcieVer: '4.0', power: { pcie8: 2 } } },
  { id: 'gpu-7900xtx', cat: 'gpu', name: 'AMD Radeon RX 7900 XTX (XFX)', brand: 'AMD', price: 1350, priceEst: true, color: '#42292b',
    specs: { vramGb: 24, lengthMm: 344, slots: 3, tdp: 355, pcieVer: '4.0', power: { pcie8: 2 } } },
  { id: 'gpu-arc750', cat: 'gpu', name: 'Intel Arc A750', brand: 'Intel', price: 225, priceEst: true, color: '#2f3a48',
    specs: { vramGb: 8, lengthMm: 270, slots: 2, tdp: 225, pcieVer: '4.0', power: { pcie8: 2 } } },

  // ----------------------------------------------------------- ALMACENAMIENTO
  { id: 'ssd-990pro-1t', cat: 'storage', name: 'Samsung 990 PRO 1 TB', brand: 'Samsung', price: 247, color: '#28394a',
    specs: { kind: 'nvme', capacityGb: 1000, interface: 'PCIe 4.0 x4 (NVMe)', format: 'M.2 2280', speed: '7450 MB/s' } },
  { id: 'ssd-990pro-2t', cat: 'storage', name: 'Samsung 990 PRO 2 TB', brand: 'Samsung', price: 465, color: '#28394a',
    specs: { kind: 'nvme', capacityGb: 2000, interface: 'PCIe 4.0 x4 (NVMe)', format: 'M.2 2280', speed: '7450 MB/s' } },
  { id: 'ssd-sn580-1t', cat: 'storage', name: 'WD Blue SN580 1 TB', brand: 'Western Digital', price: 170, priceEst: true, color: '#253952',
    specs: { kind: 'nvme', capacityGb: 1000, interface: 'PCIe 4.0 x4 (NVMe)', format: 'M.2 2280', speed: '4150 MB/s' } },
  { id: 'ssd-sn580-500', cat: 'storage', name: 'WD Blue SN580 500 GB', brand: 'Western Digital', price: 110, priceEst: true, color: '#253952',
    specs: { kind: 'nvme', capacityGb: 500, interface: 'PCIe 4.0 x4 (NVMe)', format: 'M.2 2280', speed: '4000 MB/s' } },
  { id: 'ssd-980-500', cat: 'storage', name: 'Samsung 980 500 GB', brand: 'Samsung', price: 130, priceEst: true, color: '#28394a',
    specs: { kind: 'nvme', capacityGb: 500, interface: 'PCIe 3.0 x4 (NVMe)', format: 'M.2 2280', speed: '3100 MB/s' } },
  { id: 'ssd-sn850x-2t', cat: 'storage', name: 'WD Black SN850X 2 TB', brand: 'Western Digital', price: 492, color: '#233042',
    specs: { kind: 'nvme', capacityGb: 2000, interface: 'PCIe 4.0 x4 (NVMe)', format: 'M.2 2280', speed: '7300 MB/s' } },
  { id: 'ssd-kc3000-1t', cat: 'storage', name: 'Kingston KC3000 1 TB', brand: 'Kingston', price: 226, color: '#2b3846',
    specs: { kind: 'nvme', capacityGb: 1000, interface: 'PCIe 4.0 x4 (NVMe)', format: 'M.2 2280', speed: '7000 MB/s' } },
  { id: 'ssd-kc3000-2t', cat: 'storage', name: 'Kingston KC3000 2 TB', brand: 'Kingston', price: 428, color: '#2b3846',
    specs: { kind: 'nvme', capacityGb: 2000, interface: 'PCIe 4.0 x4 (NVMe)', format: 'M.2 2280', speed: '7000 MB/s' } },
  { id: 'ssd-mx500-1t', cat: 'storage', name: 'Crucial MX500 1 TB', brand: 'Crucial', price: 190, priceEst: true, color: '#455160',
    specs: { kind: 'sata-ssd', capacityGb: 1000, interface: 'SATA III', format: '2,5"', speed: '560 MB/s' } },
  { id: 'ssd-a400-480', cat: 'storage', name: 'Kingston A400 480 GB', brand: 'Kingston', price: 97, color: '#455160',
    specs: { kind: 'sata-ssd', capacityGb: 480, interface: 'SATA III', format: '2,5"', speed: '500 MB/s' } },
  { id: 'hdd-barracuda-2t', cat: 'storage', name: 'Seagate BarraCuda 2 TB', brand: 'Seagate', price: 140, color: '#5d646e',
    specs: { kind: 'hdd', capacityGb: 2000, interface: 'SATA III', format: '3,5"', speed: '7200 rpm' } },
  { id: 'hdd-blue-4t', cat: 'storage', name: 'WD Blue 4 TB', brand: 'Western Digital', price: 200, priceEst: true, color: '#4e5761',
    specs: { kind: 'hdd', capacityGb: 4000, interface: 'SATA III', format: '3,5"', speed: '5400 rpm' } },
  { id: 'hdd-ironwolf-4t', cat: 'storage', name: 'Seagate IronWolf 4 TB (NAS 24/7)', brand: 'Seagate', price: 215, color: '#535c66',
    specs: { kind: 'hdd', capacityGb: 4000, interface: 'SATA III', format: '3,5"', speed: '5400 rpm' } },
  { id: 'hdd-redplus-2t', cat: 'storage', name: 'WD Red Plus 2 TB (NAS 24/7)', brand: 'Western Digital', price: 167, color: '#5a4a4c',
    specs: { kind: 'hdd', capacityGb: 2000, interface: 'SATA III', format: '3,5"', speed: '5400 rpm' } },
  { id: 'hdd-ironwolf-8t', cat: 'storage', name: 'Seagate IronWolf 8 TB (NAS 24/7)', brand: 'Seagate', price: 375, color: '#535c66',
    specs: { kind: 'hdd', capacityGb: 8000, interface: 'SATA III', format: '3,5"', speed: '7200 rpm' } },

  // -------------------------------------------------- FUENTES DE ALIMENTACIÓN
  { id: 'psu-generic400', cat: 'psu', name: 'Fuente genérica 400 W (sin certificar)', brand: 'Genérica', price: 19, priceEst: true, color: '#4b5058',
    specs: { watts: 400, formFactor: 'ATX', efficiency: 'Sin certificar', modular: 'No', depthMm: 140, sata: 2,
             power: { eps8: 1, pcie8: 0 } } },
  { id: 'psu-sp10-450', cat: 'psu', name: 'be quiet! System Power 10 450 W', brand: 'be quiet!', price: 50, priceEst: true, color: '#383d45',
    specs: { watts: 450, formFactor: 'ATX', efficiency: '80 PLUS Bronze', modular: 'No', depthMm: 140, sata: 4,
             power: { eps8: 1, pcie8: 1 } } },
  { id: 'psu-cx550', cat: 'psu', name: 'Corsair CX550', brand: 'Corsair', price: 60, color: '#3a3f47',
    specs: { watts: 550, formFactor: 'ATX', efficiency: '80 PLUS Bronze', modular: 'No', depthMm: 140, sata: 4,
             power: { eps8: 1, pcie8: 2 } } },
  { id: 'psu-pp12m-550', cat: 'psu', name: 'be quiet! Pure Power 12 M 550 W', brand: 'be quiet!', price: 90, priceEst: true, color: '#33383f',
    specs: { watts: 550, formFactor: 'ATX', efficiency: '80 PLUS Gold', modular: 'Sí (total)', depthMm: 160, sata: 5,
             power: { eps8: 2, pcie8: 2, vhpwr: 1 } } },
  { id: 'psu-focus650', cat: 'psu', name: 'Seasonic Focus GX-650', brand: 'Seasonic', price: 95, priceEst: true, color: '#33383f',
    specs: { watts: 650, formFactor: 'ATX', efficiency: '80 PLUS Gold', modular: 'Sí (total)', depthMm: 140, sata: 6,
             power: { eps8: 2, pcie8: 4 } } },
  { id: 'psu-rm750e', cat: 'psu', name: 'Corsair RM750e', brand: 'Corsair', price: 104, color: '#33383f',
    specs: { watts: 750, formFactor: 'ATX', atx: 'ATX 3.1', efficiency: '80 PLUS Gold', modular: 'Sí (total)', depthMm: 140, sata: 8,
             power: { eps8: 2, pcie8: 4, vhpwr: 1 } } },
  { id: 'psu-a750gl', cat: 'psu', name: 'MSI MAG A750GL PCIE5 750 W', brand: 'MSI', price: 112, color: '#30353c',
    specs: { watts: 750, formFactor: 'ATX', atx: 'ATX 3.0', efficiency: '80 PLUS Gold', modular: 'Sí (total)', depthMm: 140, sata: 8,
             power: { eps8: 2, pcie8: 3, vhpwr: 1 } } },
  { id: 'psu-a850gl', cat: 'psu', name: 'MSI MAG A850GL PCIE5 850 W', brand: 'MSI', price: 121, color: '#30353c',
    specs: { watts: 850, formFactor: 'ATX', atx: 'ATX 3.0', efficiency: '80 PLUS Gold', modular: 'Sí (total)', depthMm: 140, sata: 8,
             power: { eps8: 2, pcie8: 4, vhpwr: 1 } } },
  { id: 'psu-a1000g', cat: 'psu', name: 'MSI MPG A1000G PCIE5', brand: 'MSI', price: 185, priceEst: true, color: '#2d323a',
    specs: { watts: 1000, formFactor: 'ATX', atx: 'ATX 3.0', efficiency: '80 PLUS Gold', modular: 'Sí (total)', depthMm: 160, sata: 10,
             power: { eps8: 2, pcie8: 6, vhpwr: 1 } } },
  { id: 'psu-rm1000x', cat: 'psu', name: 'Corsair RM1000x 1000 W (ATX 3.1)', brand: 'Corsair', price: 185, color: '#30353c',
    specs: { watts: 1000, formFactor: 'ATX', atx: 'ATX 3.1', efficiency: '80 PLUS Gold', modular: 'Sí (total)', depthMm: 160, sata: 12,
             power: { eps8: 2, pcie8: 4, vhpwr: 1 } } },
  { id: 'psu-pp12m-1200', cat: 'psu', name: 'be quiet! Pure Power 12 M 1200 W', brand: 'be quiet!', price: 195, priceEst: true, color: '#30353c',
    specs: { watts: 1200, formFactor: 'ATX', atx: 'ATX 3.0', efficiency: '80 PLUS Gold', modular: 'Sí (total)', depthMm: 160, sata: 6,
             power: { eps8: 2, pcie8: 4, vhpwr: 1 } } },
  { id: 'psu-v850sfx', cat: 'psu', name: 'Cooler Master V850 SFX Gold', brand: 'Cooler Master', price: 160, priceEst: true, color: '#383d45',
    specs: { watts: 850, formFactor: 'SFX', efficiency: '80 PLUS Gold', modular: 'Sí (total)', depthMm: 100, sata: 6,
             power: { eps8: 2, pcie8: 4, vhpwr: 1 } } },

  // ------------------------------------------------------------ VENTILADORES
  { id: 'fan-p12', cat: 'fan', name: 'Arctic P12 PWM 120 mm', brand: 'Arctic', price: 8, priceEst: true, color: '#5b6270',
    specs: { sizeMm: 120, rpm: 1800, rgb: false, connector: '4 pines PWM' } },
  { id: 'fan-nfa12', cat: 'fan', name: 'Noctua NF-A12x25 120 mm', brand: 'Noctua', price: 33, color: '#9c7e6e',
    specs: { sizeMm: 120, rpm: 2000, rgb: false, connector: '4 pines PWM' } },
  { id: 'fan-sp140rgb', cat: 'fan', name: 'Corsair iCUE SP140 RGB 140 mm', brand: 'Corsair', price: 27, priceEst: true, color: '#7d8593',
    specs: { sizeMm: 140, rpm: 1400, rgb: true, connector: '4 pines PWM + RGB' } },
  { id: 'fan-p12-argb', cat: 'fan', name: 'Arctic P12 PWM PST A-RGB 120 mm', brand: 'Arctic', price: 12, priceEst: true, color: '#5b6270',
    specs: { sizeMm: 120, rpm: 2000, rgb: true, connector: '4 pines PWM + A-RGB 5 V' } },
  { id: 'fan-sickleflow-argb', cat: 'fan', name: 'Cooler Master SickleFlow 120 ARGB', brand: 'Cooler Master', price: 18, priceEst: true, color: '#6a717c',
    specs: { sizeMm: 120, rpm: 1800, rgb: true, connector: '4 pines PWM + A-RGB 5 V' } },
  { id: 'fan-basic120', cat: 'fan', name: 'Ventilador genérico 120 mm', brand: 'Genérica', price: 5, priceEst: true, color: '#6a717c',
    specs: { sizeMm: 120, rpm: 1200, rgb: false, connector: '3 pines' } },

  // ------------------------------------------------------ TARJETAS DE EXPANSIÓN
  { id: 'exp-wifi6', cat: 'expansion', name: 'TP-Link Archer TX50E (Wi-Fi 6)', brand: 'TP-Link', price: 35, priceEst: true, color: '#26333f',
    specs: { kind: 'Tarjeta de red inalámbrica Wi-Fi 6 + Bluetooth', slotType: 'PCIe x1' } },
  { id: 'exp-lan', cat: 'expansion', name: 'TP-Link TG-3468 (Ethernet Gigabit)', brand: 'TP-Link', price: 14, priceEst: true, color: '#26333f',
    specs: { kind: 'Tarjeta de red por cable 1 Gbps (RJ-45)', slotType: 'PCIe x1' } },
  { id: 'exp-lan25', cat: 'expansion', name: 'TP-Link TX201 (Ethernet 2,5 Gbps)', brand: 'TP-Link', price: 25, priceEst: true, color: '#26333f',
    specs: { kind: 'Tarjeta de red por cable 2,5 Gbps (RJ-45)', slotType: 'PCIe x1' } },
  { id: 'exp-sound', cat: 'expansion', name: 'Creative Sound Blaster Audigy FX', brand: 'Creative', price: 42, priceEst: true, color: '#332f42',
    specs: { kind: 'Tarjeta de sonido 5.1', slotType: 'PCIe x1' } },
  { id: 'exp-capture', cat: 'expansion', name: 'Elgato 4K60 Pro MK.2', brand: 'Elgato', price: 229, priceEst: true, color: '#22303a',
    specs: { kind: 'Capturadora de vídeo 4K', slotType: 'PCIe x4' } },

  // ---------------------------------------------------------- UNIDAD ÓPTICA
  { id: 'odd-dvd', cat: 'optical', name: 'LG GH24NSD5 (grabadora DVD)', brand: 'LG', price: 22, priceEst: true, color: '#3b414a',
    specs: { kind: 'Grabadora de DVD ±RW', interface: 'SATA', format: 'Bahía 5,25"' } },
  { id: 'odd-bluray', cat: 'optical', name: 'ASUS BW-16D1HT (grabadora Blu-ray)', brand: 'ASUS', price: 89, priceEst: true, color: '#333941',
    specs: { kind: 'Grabadora de Blu-ray', interface: 'SATA', format: 'Bahía 5,25"' } },

  // Perfiles genéricos para comparar conectores; precios orientativos, no modelos comerciales.
  { id: 'monitor-vga', cat: 'monitor', name: 'Pantalla de aula 19" — sólo VGA', brand: 'Genérica', price: 60, priceEst: true, color: '#303844',
    specs: { inches: 19, resolution: '1280 × 1024', refreshHz: 60, videoPorts: ['VGA'], watts: 20 } },
  { id: 'monitor-hdmi', cat: 'monitor', name: 'Pantalla Full HD 24" — HDMI', brand: 'Genérica', price: 110, priceEst: true, color: '#303844',
    specs: { inches: 24, resolution: '1920 × 1080', refreshHz: 75, videoPorts: ['HDMI'], watts: 25 } },
  { id: 'monitor-dp', cat: 'monitor', name: 'Pantalla QHD 27" — DisplayPort', brand: 'Genérica', price: 200, priceEst: true, color: '#303844',
    specs: { inches: 27, resolution: '2560 × 1440', refreshHz: 144, videoPorts: ['DisplayPort'], watts: 40 } },
  { id: 'monitor-multi', cat: 'monitor', name: 'Pantalla Full HD 24" — HDMI / DP / VGA', brand: 'Genérica', price: 150, priceEst: true, color: '#303844',
    specs: { inches: 24, resolution: '1920 × 1080', refreshHz: 60, videoPorts: ['HDMI', 'DisplayPort', 'VGA'], watts: 25 } },
  { id: 'monitor-dvi', cat: 'monitor', name: 'Pantalla de oficina 22" — DVI-D / VGA', brand: 'Genérica', price: 80, priceEst: true, color: '#303844',
    specs: { inches: 22, resolution: '1920 × 1080', refreshHz: 60, videoPorts: ['DVI-D', 'VGA'], watts: 22 } },

  // ------------------------------------------------------ SISTEMA OPERATIVO
  { id: 'os-win11-home', cat: 'os', name: 'Windows 11 Home', brand: 'Microsoft', price: 145, color: '#2f9bf0',
    specs: { family: 'Windows', ...RETAIL_LICENSE, minRamGb: 4, minDiskGb: 64, cpu: WIN11_CPU, use: 'Casa, estudios y juegos', logo: 'windows' } },
  { id: 'os-win11-home-oem', cat: 'os', name: 'Windows 11 Home (OEM)', brand: 'Microsoft', price: 96, color: '#2f9bf0',
    specs: { family: 'Windows', ...OEM_LICENSE, minRamGb: 4, minDiskGb: 64, cpu: WIN11_CPU, use: 'Casa, estudios y juegos', logo: 'windows' } },
  { id: 'os-win11-pro', cat: 'os', name: 'Windows 11 Pro', brand: 'Microsoft', price: 235, color: '#2f9bf0',
    specs: { family: 'Windows', ...RETAIL_LICENSE, minRamGb: 4, minDiskGb: 64, cpu: WIN11_CPU, use: 'Empresas: dominio, cifrado y escritorio remoto', logo: 'windows' } },
  { id: 'os-win11-pro-oem', cat: 'os', name: 'Windows 11 Pro (OEM)', brand: 'Microsoft', price: 113, color: '#2f9bf0',
    specs: { family: 'Windows', ...OEM_LICENSE, minRamGb: 4, minDiskGb: 64, cpu: WIN11_CPU, use: 'Empresas: dominio, cifrado y escritorio remoto', logo: 'windows' } },
  { id: 'os-ubuntu', cat: 'os', name: 'Ubuntu 26.04 LTS', brand: 'Canonical', price: 0, color: '#e95420',
    specs: { family: 'Linux', ...FREE_LICENSE, minRamGb: 6, minDiskGb: 25, cpu: 'De 64 bits', use: 'Uso general, programación e IA', logo: 'ubuntu' } },
  { id: 'os-mint', cat: 'os', name: 'Linux Mint 27', brand: 'Linux Mint', price: 0, color: '#69b53f',
    specs: { family: 'Linux', ...FREE_LICENSE, minRamGb: 2, minDiskGb: 20, cpu: 'De 64 bits', use: 'Quien viene de Windows y equipos modestos', logo: 'mint' } },
  { id: 'os-debian', cat: 'os', name: 'Debian 13', brand: 'Debian', price: 0, color: '#d70a53',
    specs: { family: 'Linux', ...FREE_LICENSE, minRamGb: 1, minDiskGb: 10, cpu: 'De 64 bits', use: 'Servidores y equipos que deben ser muy estables', logo: 'debian' } },
  { id: 'os-fedora', cat: 'os', name: 'Fedora Workstation', brand: 'Fedora', price: 0, color: '#3c6eb4',
    specs: { family: 'Linux', ...FREE_LICENSE, minRamGb: 2, minDiskGb: 20, cpu: 'De 64 bits', use: 'Programación, con las versiones más recientes', logo: 'fedora' } }
];

for (const c of COMPONENTS) {
  if (c.cat === 'motherboard') {
    Object.assign(c.specs, BOARD_CONNECTIONS[c.id]);
    c.specs.pcieX16 = c.specs.pcieSlots.filter(s => s.size === 16).length;
    c.specs.pcieSmall = c.specs.pcieSlots.filter(s => s.size < 16).length;
  }
  // Windows 11 sólo admite Intel de 8.ª generación o Ryzen 2000 en adelante.
  if (c.cat === 'cpu') c.specs.win11 ??= true;
  // Perfil común HDMI/DP para las GPU: comprobar la variante exacta en una compra real.
  if (c.cat === 'gpu') c.specs.videoPorts ??= ['HDMI', 'DisplayPort'];
}

export const BY_ID = Object.fromEntries(COMPONENTS.map(c => [c.id, c]));

// Kits de RAM: un solo clic coloca los dos módulos, que siguen siendo piezas
// independientes (cada uno ocupa su ranura y así se guardan en el JSON).
const kit = (id, compId, count = 2) => {
  const m = BY_ID[compId], gb = m.specs.moduleGb;
  return { ...m, id, name: 'Kit ' + gb * count + ' GB (' + count + ' × ' + gb + ' GB) ' + m.name.replace(' ' + gb + ' GB', ''),
    price: m.price * count, specs: { ...m.specs, kit: { compId, count } } };
};
export const RAM_KITS = [
  kit('kit-ddr4-32', 'ram-lpx16-3200'), kit('kit-ddr4-64', 'ram-lpx32-3200'),
  kit('kit-ddr5-32', 'ram-fury16-5600'), kit('kit-ddr5-64', 'ram-veng32-6000')
];
export const KIT_BY_ID = Object.fromEntries(RAM_KITS.map(k => [k.id, k]));

/** Precio para mostrar; «≈» avisa de que es una estimación. */
export const formatPrice = (euros, estimated) => (estimated ? '≈ ' : '') + euros.toLocaleString('es-ES') + ' €';

/** Texto corto que resume la pieza (se muestra bajo el nombre en el menú). */
export function shortSummary(c) {
  const s = c.specs;
  switch (c.cat) {
    case 'case': return s.formFactors[0] + ' · GPU ≤ ' + s.maxGpuLen + ' mm';
    case 'motherboard': return s.socket + ' · ' + s.chipset + ' · ' + s.memType + ' · ' + s.formFactor;
    case 'cpu': return s.socket + ' · ' + s.cores + ' núcleos · ' + s.tdp + ' W';
    case 'cooler': return s.type + ' · hasta ' + s.tdpMax + ' W';
    case 'ram': return s.kit ? s.memType + ' · ' + s.kit.count + ' × ' + s.moduleGb + ' GB · ' + s.speed + ' MHz' : s.memType + ' · ' + s.moduleGb + ' GB · ' + s.speed + ' MHz';
    case 'gpu': return s.vramGb + ' GB VRAM · ' + s.lengthMm + ' mm · ' + s.tdp + ' W';
    case 'storage': return KIND_LABEL[s.kind] + ' · ' + s.format;
    case 'psu': return s.watts + ' W · ' + s.efficiency;
    case 'fan': return s.sizeMm + ' mm' + (s.rgb ? ' · RGB' : '');
    case 'expansion': return s.slotType;
    case 'monitor': return s.inches + '" · ' + describePorts(s.videoPorts);
    case 'optical': return s.kind;
    case 'os': return s.family + ' · ' + (s.oem ? 'licencia OEM' : c.price ? 'licencia completa' : 'gratuito');
    default: return '';
  }
}

/** Palabras por las que se puede buscar una pieza en el menú lateral. */
export function searchText(c) {
  return (c.name + ' ' + c.brand + ' ' + CAT[c.cat].name + ' ' + shortSummary(c) +
          ' ' + JSON.stringify(c.specs) + (c.specs.videoPorts?.includes('VGA') ? ' D-SUB' : '')).toLowerCase();
}
