// ---------------------------------------------------------------------------
// Motor de comprobación de compatibilidad.
// IMPORTANTE (decisión didáctica): esto NO se ejecuta al añadir piezas.
// Sólo se llama cuando el alumnado pulsa el botón "Comprobar compatibilidad",
// para que primero razonen ellos y después contrasten.
// ---------------------------------------------------------------------------

import { BY_ID, adapterCables, keptCaseFans } from './data/catalog.js';
import { allocateExpansion, describePorts, describeSlots, portLabel } from './data/connectivity.js';

/** Consumo aproximado de cada unidad de almacenamiento, en vatios. */
const STORAGE_W = { nvme: 8, 'sata-ssd': 3, hdd: 9 };

function comps(build, cat) {
  return build.items.filter(i => BY_ID[i.compId].cat === cat).map(i => BY_ID[i.compId]);
}
function one(build, cat) {
  return comps(build, cat)[0] || null;
}

function issue(level, title, detail, parts) {
  return { level, title, detail, parts: parts || [] };
}

/** Potencia estimada del montaje y potencia de fuente recomendada. */
export function estimatePower(build) {
  const cpu = one(build, 'cpu');
  const gpu = one(build, 'gpu');
  const mb = one(build, 'motherboard');
  let total = 0;
  const rows = [];
  if (cpu) { total += cpu.specs.tdp; rows.push([cpu.name, cpu.specs.tdp]); }
  if (gpu) { total += gpu.specs.tdp; rows.push([gpu.name, gpu.specs.tdp]); }
  if (mb) { total += 40; rows.push(['Placa base y puertos', 40]); }
  const ram = comps(build, 'ram');
  if (ram.length) { const w = ram.length * 5; total += w; rows.push([ram.length + ' módulo(s) de RAM', w]); }
  const st = comps(build, 'storage');
  if (st.length) {
    const w = st.reduce((a, c) => a + STORAGE_W[c.specs.kind], 0);
    total += w; rows.push([st.length + ' unidad(es) de almacenamiento', w]);
  }
  const fans = comps(build, 'fan');
  const cooler = one(build, 'cooler');
  const caseFans = keptCaseFans(one(build, 'case'), cooler, fans.length);
  let fanCount = fans.length + caseFans.length + (cooler ? cooler.specs.fans : cpu?.specs.includedCooler ? 1 : 0);
  if (fanCount) { const w = Math.round(fanCount * 2.5); total += w; rows.push([fanCount + ' ventilador(es)', w]); }
  if (cooler && cooler.specs.radiator) { total += 5; rows.push(['Bomba de la refrigeración líquida', 5]); }
  const odd = one(build, 'optical');
  if (odd) { total += 15; rows.push([odd.name, 15]); }
  const exp = comps(build, 'expansion');
  if (exp.length) { const w = exp.length * 8; total += w; rows.push([exp.length + ' tarjeta(s) de expansión', w]); }

  // Margen del 40 %: picos de consumo, envejecimiento y eficiencia de la fuente.
  const recommended = Math.max(300, Math.ceil((total * 1.4) / 50) * 50);
  const monitor = one(build, 'monitor');
  return { total, recommended, rows, external: monitor?.specs.watts || 0 };
}

export function totalPrice(build) {
  return build.items.reduce((a, i) => a + BY_ID[i.compId].price, 0);
}

// Piezas sin las que no se puede comprobar el equipo, con la función que cubre
// cada una (se ofrece como pista sin decir su nombre). La tarjeta gráfica y el
// disipador NO están a propósito: exigirlos revelaría que esa CPU no lleva
// gráfica integrada o disipador, y eso es justo lo que hay que descubrir.
export const MAIN_PARTS = [
  { cat: 'case', name: 'la caja/torre', clue: 'Nada sujeta ni protege los componentes.' },
  { cat: 'motherboard', name: 'la placa base', clue: 'Las piezas no tienen dónde conectarse para comunicarse entre sí.' },
  { cat: 'cpu', name: 'el procesador', clue: 'Nadie ejecuta las instrucciones de los programas.' },
  { cat: 'ram', name: 'la memoria RAM', clue: 'Los programas en marcha no tienen dónde dejar sus datos mientras trabajan.' },
  { cat: 'storage', name: 'una unidad de almacenamiento', clue: 'Al apagar el equipo se perdería todo: no hay dónde guardar el sistema operativo ni los archivos.' },
  { cat: 'psu', name: 'la fuente de alimentación', clue: 'La corriente del enchufe no llega convertida a los componentes.' }
];
export const missingMainParts = build => MAIN_PARTS.filter(p => !one(build, p.cat));

/**
 * Comprueba todo el montaje.
 * @returns {{issues: Array, errors: number, warnings: number, power: object}}
 */
export function checkBuild(build) {
  const out = [];
  const box = one(build, 'case');
  const mb = one(build, 'motherboard');
  const cpu = one(build, 'cpu');
  const cooler = one(build, 'cooler');
  const rams = comps(build, 'ram');
  const gpu = one(build, 'gpu');
  const storages = comps(build, 'storage');
  const psu = one(build, 'psu');
  const fans = comps(build, 'fan');
  const exps = comps(build, 'expansion');
  const odd = one(build, 'optical');
  const monitor = one(build, 'monitor');
  const power = estimatePower(build);

  // ------------------------------------------------------ 1. Piezas que faltan
  const missing = missingMainParts(build).map(p => p.name);
  if (missing.length) {
    out.push(issue('warning', 'El montaje está incompleto',
      'Para completar la torre todavía falta ' + missing.join(', ') + '. Añade esas piezas y vuelve a comprobar.'));
  } else {
    out.push(issue('ok', 'No falta ninguna pieza esencial',
      'El montaje tiene todos los componentes mínimos para funcionar.'));
  }
  if (!monitor) out.push(issue('warning', 'Falta una pantalla para utilizar el equipo',
    'La torre puede encender sin monitor, pero para ver la imagen necesitas una pantalla y una conexión de vídeo compatible. Añade un monitor y elige dónde conectarlo.'));
  if (!cooler && cpu && !cpu.specs.includedCooler) {
    out.push(issue('error', 'La CPU no tiene refrigeración',
      cpu.name + ' se vende sin disipador y no has montado ninguno. Se calentaría en segundos y el equipo se apagaría para protegerse.',
      [cpu.name]));
  }
  // El disipador que el fabricante incluye con la CPU basta para ella.
  const stockCooler = !!(cooler?.specs.stock && cpu?.specs.includedCooler && cooler.specs.sockets.includes(cpu.specs.socket));
  if (cooler && cpu && cpu.specs.includedCooler) {
    out.push(issue('info', 'Disipador de serie', stockCooler
      ? cooler.name + ' es suficiente para el uso normal de ' + cpu.name + '. Con cargas largas la CPU puede bajar algo su velocidad turbo.'
      : cpu.name + ' ya incluye disipador, así que ' + cooler.name + ' es opcional (aunque suele refrigerar mejor).',
      [cpu.name, cooler.name]));
  }

  // ------------------------------------------------- 2. Procesador ↔ Placa base
  if (cpu && mb) {
    if (cpu.specs.socket !== mb.specs.socket) {
      out.push(issue('error', 'El procesador no encaja en el socket de la placa',
        cpu.name + ' usa socket ' + cpu.specs.socket + ' y ' + mb.name + ' tiene socket ' +
        mb.specs.socket + '. Los pines y el anclaje son físicamente distintos: no entra.',
        [cpu.name, mb.name]));
    } else {
      out.push(issue('ok', 'Procesador y placa base compatibles',
        'Ambos son socket ' + cpu.specs.socket + '.', [cpu.name, mb.name]));
    }
  }

  // ------------------------------------------------------- 3. Memoria RAM
  if (rams.length) {
    const types = [...new Set(rams.map(r => r.specs.memType))];
    if (types.length > 1) {
      out.push(issue('error', 'Has mezclado tipos de memoria distintos',
        'Hay módulos ' + types.join(' y ') + ' en el mismo montaje. Cada generación tiene una muesca ' +
        'en distinta posición y un número de contactos diferente, así que no se pueden combinar.',
        rams.map(r => r.name)));
    }
    if (mb) {
      const bad = rams.filter(r => r.specs.memType !== mb.specs.memType);
      if (bad.length) {
        out.push(issue('error', 'La RAM no es del tipo que admite la placa',
          mb.name + ' sólo acepta ' + mb.specs.memType + ', y has puesto ' +
          [...new Set(bad.map(r => r.specs.memType))].join('/') + '. La muesca de la ranura no coincide.',
          [mb.name, ...bad.map(r => r.name)]));
      } else {
        out.push(issue('ok', 'Tipo de memoria correcto',
          'Los módulos son ' + mb.specs.memType + ', igual que las ranuras de ' + mb.name + '.', [mb.name]));
      }
      if (rams.length > mb.specs.memSlots) {
        out.push(issue('error', 'No hay ranuras de RAM suficientes',
          'Has colocado ' + rams.length + ' módulos y ' + mb.name + ' sólo tiene ' +
          mb.specs.memSlots + ' ranuras DIMM.', [mb.name]));
      }
      const totalGb = rams.reduce((a, r) => a + r.specs.moduleGb, 0);
      if (totalGb > mb.specs.memMaxGb) {
        out.push(issue('error', 'Demasiada memoria para esta placa',
          'Has puesto ' + totalGb + ' GB y ' + mb.name + ' admite como máximo ' + mb.specs.memMaxGb + ' GB.',
          [mb.name]));
      }
      const fastest = Math.max(...rams.map(r => r.specs.speed));
      if (fastest > mb.specs.memMaxSpeed) {
        out.push(issue('warning', 'La RAM es más rápida de lo que soporta la placa',
          'Los módulos son de ' + fastest + ' MHz pero ' + mb.name + ' llega a ' + mb.specs.memMaxSpeed +
          ' MHz. Funcionarán, pero a menor velocidad de la que has pagado.', [mb.name]));
      }
    }
    if (cpu) {
      const bad = rams.filter(r => !cpu.specs.memTypes.includes(r.specs.memType));
      if (bad.length) {
        out.push(issue('error', 'El procesador no soporta ese tipo de memoria',
          cpu.name + ' lleva un controlador de memoria que sólo trabaja con ' +
          cpu.specs.memTypes.join(' o ') + '. El controlador de RAM está dentro de la CPU, no en la placa.',
          [cpu.name, ...bad.map(r => r.name)]));
      }
    }
    if (types.length === 1 && new Set(rams.map(r => r.id)).size > 1) {
      out.push(issue('warning', 'Los módulos de RAM no son iguales',
        'Has combinado ' + [...new Set(rams.map(r => r.name))].join(' y ') + '. Pueden funcionar, pero todos irán a la ' +
        'velocidad del más lento y a veces dan problemas de estabilidad. Lo recomendable es usar módulos idénticos.',
        [...new Set(rams.map(r => r.name))]));
    }
    if (rams.length === 1) {
      out.push(issue('warning', 'Sólo hay un módulo de RAM (single channel)',
        'Con un único módulo la memoria trabaja en canal simple y pierdes bastante rendimiento. ' +
        'Lo habitual es montar 2 módulos iguales para aprovechar el doble canal.'));
    } else if (rams.length % 2 !== 0) {
      out.push(issue('warning', 'Número impar de módulos de RAM',
        'Con ' + rams.length + ' módulos el doble canal no se aprovecha bien. Usa 2 o 4 módulos iguales.'));
    }
    const totalGb = rams.reduce((a, r) => a + r.specs.moduleGb, 0);
    if (totalGb < 8) {
      out.push(issue('warning', 'Poca memoria RAM',
        'El montaje tiene ' + totalGb + ' GB. Hoy en día 16 GB es lo razonable para un equipo de uso general.'));
    }
  }

  // -------------------------------------------------- 4. Placa base ↔ Caja
  if (mb && box) {
    if (!box.specs.formFactors.includes(mb.specs.formFactor)) {
      out.push(issue('error', 'La placa base no cabe en la caja',
        mb.name + ' es formato ' + mb.specs.formFactor + ' y ' + box.name + ' sólo admite ' +
        box.specs.formFactors.join(', ') + '. Los agujeros de los separadores y el hueco del panel trasero no coinciden.',
        [mb.name, box.name]));
    } else {
      out.push(issue('ok', 'La placa base cabe en la caja',
        box.name + ' admite placas ' + mb.specs.formFactor + '.', [mb.name, box.name]));
    }
  }

  // -------------------------------------------------- 5. Refrigeración
  if (cooler && cpu) {
    if (!cooler.specs.sockets.includes(cpu.specs.socket)) {
      out.push(issue('error', 'El disipador no tiene anclaje para ese socket',
        cooler.name + ' es compatible con ' + cooler.specs.sockets.join(', ') + ', pero ' + cpu.name +
        ' es ' + cpu.specs.socket + '. Los agujeros de sujeción alrededor del socket están a distinta distancia.',
        [cooler.name, cpu.name]));
    } else {
      out.push(issue('ok', 'El disipador encaja en el socket',
        cooler.name + ' incluye anclaje para ' + cpu.specs.socket + '.', [cooler.name, cpu.name]));
    }
    if (cooler.specs.tdpMax < cpu.specs.tdp && !stockCooler) {
      out.push(issue('warning', 'El disipador se queda corto para esta CPU',
        cpu.name + ' puede disipar hasta ' + cpu.specs.tdp + ' W y ' + cooler.name + ' está pensado para ' +
        cooler.specs.tdpMax + ' W. La CPU se calentará y bajará su frecuencia (throttling).',
        [cooler.name, cpu.name]));
    }
  }
  if (cooler && box) {
    if (cooler.specs.heightMm && cooler.specs.heightMm > box.specs.maxCoolerHeight) {
      out.push(issue('error', 'El disipador es demasiado alto para la caja',
        cooler.name + ' mide ' + cooler.specs.heightMm + ' mm de alto y en ' + box.name +
        ' caben como máximo ' + box.specs.maxCoolerHeight + ' mm. No podrás cerrar el panel lateral.',
        [cooler.name, box.name]));
    }
    if (cooler.specs.radiator) {
      if (!box.specs.radiators.includes(cooler.specs.radiator)) {
        out.push(issue('error', 'La caja no admite ese radiador',
          cooler.name + ' lleva un radiador de ' + cooler.specs.radiator + ' mm y ' + box.name +
          (box.specs.radiators.length ? ' sólo admite radiadores de ' + box.specs.radiators.join(', ') + ' mm.'
                                      : ' no tiene sitio para radiadores de refrigeración líquida.'),
          [cooler.name, box.name]));
      } else {
        out.push(issue('ok', 'El radiador cabe en la caja',
          box.name + ' admite radiadores de ' + cooler.specs.radiator + ' mm.', [cooler.name, box.name]));
      }
    }
  }
  if (cooler && cooler.specs.ramClearance && rams.length) {
    const tallest = Math.max(...rams.map(r => r.specs.heightMm));
    if (tallest > cooler.specs.ramClearance) {
      out.push(issue('warning', 'El disipador choca con los módulos de RAM',
        cooler.name + ' deja ' + cooler.specs.ramClearance + ' mm libres sobre las ranuras y tus módulos miden ' +
        tallest + ' mm. Tendrías que mover el ventilador del disipador o usar RAM de perfil bajo.',
        [cooler.name]));
    }
  }

  // -------------------------------------------------- 6. Tarjeta gráfica
  if (gpu) {
    if (box && gpu.specs.lengthMm > box.specs.maxGpuLen) {
      out.push(issue('error', 'La tarjeta gráfica no cabe en la caja',
        gpu.name + ' mide ' + gpu.specs.lengthMm + ' mm y en ' + box.name + ' caben ' +
        box.specs.maxGpuLen + ' mm. Chocaría con la jaula de discos o con los ventiladores frontales.',
        [gpu.name, box.name]));
    } else if (box && cooler?.specs.radiator && gpu.specs.lengthMm > (box.specs.maxGpuLenRad ?? Infinity)) {
      out.push(issue('error', 'La tarjeta gráfica choca con el radiador',
        box.name + ' solo admite el radiador en el frontal, y ahí resta espacio: quedan unos ' + box.specs.maxGpuLenRad +
        ' mm y ' + gpu.name + ' mide ' + gpu.specs.lengthMm + ' mm.', [gpu.name, box.name, cooler.name]));
    } else if (box && gpu.specs.slots > (box.specs.maxGpuSlots ?? Infinity)) {
      out.push(issue('error', 'La tarjeta gráfica es demasiado gruesa',
        gpu.name + ' ocupa ' + gpu.specs.slots + ' ranuras de grosor y en ' + box.name + ' solo caben ' +
        box.specs.maxGpuSlots + '. No basta con mirar la longitud.', [gpu.name, box.name]));
    } else if (box) {
      out.push(issue('ok', 'La tarjeta gráfica cabe en la caja',
        gpu.specs.lengthMm + ' mm de tarjeta para ' + box.specs.maxGpuLen + ' mm disponibles.',
        [gpu.name, box.name]));
    }
    if (mb && mb.specs.pcieX16 < 1) {
      out.push(issue('error', 'La placa no tiene ranura PCIe x16',
        mb.name + ' no dispone de ranura para tarjeta gráfica.', [mb.name, gpu.name]));
    }
    if (mb && parseFloat(gpu.specs.pcieVer) > parseFloat(mb.specs.pcieVer)) {
      out.push(issue('info', 'Versiones de PCIe distintas',
        gpu.name + ' es PCIe ' + gpu.specs.pcieVer + ' y la placa es PCIe ' + mb.specs.pcieVer +
        '. Funciona igualmente porque PCIe es compatible hacia atrás, sólo se reduce el ancho de banda.',
        [gpu.name, mb.name]));
    }
  }

  // ------------------------------------------- 7. ¿Habrá imagen en el monitor?
  if (cpu && !gpu) {
    if (!cpu.specs.igpu) {
      out.push(issue('error', 'No hay salida de vídeo',
        cpu.name + ' no lleva gráfica integrada y no has puesto tarjeta gráfica. El ordenador encendería, ' +
        'pero el monitor se quedaría en negro.', [cpu.name]));
    } else if (mb && mb.specs.videoPorts.length) {
      out.push(issue('ok', 'Habrá imagen sin tarjeta gráfica',
        cpu.name + ' incluye ' + cpu.specs.igpu + ', así que puedes usar las salidas de vídeo de la placa.',
        [cpu.name]));
    }
  }

  if (monitor) {
    const video = build.video || { source: '', port: '' };
    const source = video.source === 'gpu' ? gpu : video.source === 'motherboard' ? mb : null;
    if (!video.source || !video.port) {
      out.push(issue('warning', 'Elige la conexión de la pantalla',
        'Selecciona placa base o tarjeta gráfica y el cable en «Conexión de pantalla». Compara las salidas de esa pieza con las entradas del monitor: ' + describePorts(monitor.specs.videoPorts) + '.', [monitor.name]));
    }
    if (video.source && !source) {
      out.push(issue('error', 'La pantalla está conectada a una pieza que falta',
        'Has elegido ' + (video.source === 'gpu' ? 'la tarjeta gráfica' : 'la placa base') + ', pero no está montada. Añádela o cambia la conexión.', [monitor.name]));
    }
    if (video.source === 'motherboard' && mb && (!cpu || !cpu.specs.igpu)) {
      out.push(issue('error', 'Los puertos de la placa base no generan vídeo por sí solos',
        (cpu ? cpu.name + ' no tiene gráfica integrada.' : 'No hay CPU montada.') +
        ' Aunque veas un puerto HDMI, VGA o DisplayPort en la placa, necesita una CPU con gráfica integrada. ' +
        (gpu ? 'Conecta el monitor a la tarjeta gráfica y elige un puerto que compartan.' : 'Usa una CPU con gráfica integrada o añade una tarjeta gráfica.'), [mb.name, monitor.name, ...(cpu ? [cpu.name] : [])]));
    }
    if (source && video.port) {
      const outputOk = source.specs.videoPorts.includes(video.port);
      const inputOk = monitor.specs.videoPorts.includes(video.port);
      if (!outputOk || !inputOk) {
        out.push(issue('error', 'El cable de vídeo no coincide con los puertos',
          'Has elegido ' + portLabel(video.port) + '. ' + source.name + ' ofrece ' + describePorts(source.specs.videoPorts) +
          ' y ' + monitor.name + ' recibe ' + describePorts(monitor.specs.videoPorts) +
          '. Elige un conector común o cambia la pantalla o la salida. VGA es analógico; HDMI, DP y DVI-D son digitales. Los adaptadores no se simulan: no basta con cambiar la forma del enchufe.', [source.name, monitor.name]));
      } else if (video.source === 'gpu' || (cpu?.specs.igpu && cpu.specs.socket === mb.specs.socket)) {
        out.push(issue('ok', 'Conexión de pantalla compatible',
          'Conecta un cable ' + portLabel(video.port) + ' desde ' + source.name + ' a ' + monitor.name +
          (video.source === 'gpu' ? '. Usa los puertos de la tarjeta gráfica.' : '. La CPU genera la imagen y la placa proporciona el conector.') +
          ' Se comprueba el conector; la resolución y los Hz dependen también de las versiones del puerto y del cable.', [source.name, monitor.name]));
      }
    }
    out.push(issue('info', 'La pantalla se alimenta por separado',
      'Sus ' + monitor.specs.watts + ' W aproximados se toman de la red eléctrica, no de la fuente de la torre. Su precio sí cuenta en el equipo.', [monitor.name]));
    if (gpu && video.source === 'motherboard' && cpu?.specs.igpu) out.push(issue('info', 'Estás usando la gráfica integrada',
      'Si quieres aprovechar ' + gpu.name + ', conecta la pantalla a ella. El uso simultáneo de las salidas de la placa puede requerir activar la gráfica integrada en la BIOS.', [gpu.name, mb?.name].filter(Boolean)));
  }

  // -------------------------------------------- 8. Fuente de alimentación
  if (psu) {
    if (box && !box.specs.psuForm.includes(psu.specs.formFactor)) {
      out.push(issue('error', 'La fuente no encaja en la caja',
        psu.name + ' es formato ' + psu.specs.formFactor + ' y ' + box.name + ' necesita una fuente ' +
        box.specs.psuForm.join(' o ') + '.', [psu.name, box.name]));
    }
    if (power.total > 0) {
      if (psu.specs.watts < power.total) {
        out.push(issue('error', 'La fuente no da la potencia necesaria',
          'El montaje puede pedir unos ' + power.total + ' W y la fuente sólo entrega ' + psu.specs.watts +
          ' W. Se apagaría al exigirle carga. Se recomiendan al menos ' + power.recommended + ' W.',
          [psu.name]));
      } else if (psu.specs.watts < power.recommended) {
        out.push(issue('warning', 'La fuente va justa de potencia',
          'Consumo estimado: ' + power.total + ' W. La fuente da ' + psu.specs.watts +
          ' W, pero conviene dejar margen para los picos: se recomiendan ' + power.recommended + ' W.',
          [psu.name]));
      } else {
        out.push(issue('ok', 'Potencia de la fuente suficiente',
          'Consumo estimado ' + power.total + ' W y la fuente entrega ' + psu.specs.watts + ' W.', [psu.name]));
      }
      if (psu.specs.watts >= power.recommended * 2) {
        out.push(issue('info', 'Fuente sobredimensionada para este equipo',
          psu.name + ' entrega ' + psu.specs.watts + ' W, más del doble de los ' + power.recommended +
          ' W recomendados. Funcionará sin problemas, pero encarece el equipo sin necesidad.', [psu.name]));
      }
    }
    if (psu.specs.efficiency === 'Sin certificar') {
      out.push(issue('warning', 'Fuente sin certificación 80 Plus',
        psu.name + ' carece de certificación de eficiencia 80 Plus. Desperdicia más energía en forma de calor ' +
        'y suele incorporar menos protecciones eléctricas que una fuente Bronze o Gold.', [psu.name]));
    }
    const p = psu.specs.power || {};
    if (gpu && gpu.specs.power) {
      const need = gpu.specs.power;
      if (need.vhpwr && !p.vhpwr) {
        const cables = adapterCables(need);
        const equiv = (p.pcie8 || 0) >= cables;
        out.push(issue(equiv ? 'warning' : 'error', 'Falta el conector de alimentación de la gráfica',
          gpu.name + ' necesita un conector 12VHPWR de 16 pines y ' + psu.name + ' no lo tiene.' +
          (equiv ? ' Podrías usar un adaptador desde ' + cables + ' × PCIe 8 pines, pero no es lo ideal.'
                 : ' Además no tiene suficientes conectores PCIe para usar un adaptador.'),
          [gpu.name, psu.name]));
      }
      if (need.pcie8 && (p.pcie8 || 0) < need.pcie8) {
        out.push(issue('error', 'Faltan conectores PCIe para la gráfica',
          gpu.name + ' necesita ' + need.pcie8 + ' conector(es) PCIe de 8 pines y ' + psu.name +
          ' sólo ofrece ' + (p.pcie8 || 0) + '.', [gpu.name, psu.name]));
      }
      if ((need.pcie8 && (p.pcie8 || 0) >= need.pcie8) || (need.vhpwr && p.vhpwr)) {
        out.push(issue('ok', 'La fuente puede alimentar la gráfica',
          'Tiene los conectores que pide ' + gpu.name + '.', [gpu.name, psu.name]));
      }
    }
    if (mb && (p.eps8 || 0) < mb.specs.eps) {
      out.push(issue('error', 'Faltan conectores EPS para la placa base',
        mb.name + ' necesita ' + mb.specs.eps + ' conector(es) EPS de 8 pines para alimentar la CPU y ' +
        psu.name + ' sólo tiene ' + (p.eps8 || 0) + '.', [mb.name, psu.name]));
    }
    const sataDevices = storages.filter(s => s.specs.kind !== 'nvme').length + (odd ? 1 : 0);
    if (sataDevices > psu.specs.sata) {
      out.push(issue('error', 'Faltan conectores SATA de alimentación',
        'Hay ' + sataDevices + ' dispositivos SATA y ' + psu.name + ' trae ' + psu.specs.sata + ' conectores.',
        [psu.name]));
    }
  }

  // -------------------------------------------------- 9. Almacenamiento
  if ((storages.length || odd) && mb) {
    const nvme = storages.filter(s => s.specs.kind === 'nvme');
    if (nvme.length > mb.specs.m2Slots) {
      out.push(issue('error', 'No hay ranuras M.2 suficientes',
        'Has puesto ' + nvme.length + ' SSD NVMe y ' + mb.name + ' tiene ' + mb.specs.m2Slots +
        ' ranura(s) M.2.' + (mb.specs.m2Slots === 0 ? ' Esta placa es anterior al estándar M.2.' : ''),
        [mb.name, ...nvme.map(s => s.name)]));
    } else if (nvme.length) {
      out.push(issue('ok', 'Los SSD NVMe caben en las ranuras M.2',
        nvme.length + ' de ' + mb.specs.m2Slots + ' ranuras M.2 ocupadas.', [mb.name]));
    }
    const sata = storages.filter(s => s.specs.kind !== 'nvme').length + (odd ? 1 : 0);
    if (sata > mb.specs.sataPorts) {
      out.push(issue('error', 'No hay puertos SATA suficientes en la placa',
        'Necesitas ' + sata + ' puertos SATA y ' + mb.name + ' tiene ' + mb.specs.sataPorts + '.', [mb.name]));
    }
  }
  if (storages.length && box) {
    const hdd35 = storages.filter(s => s.specs.format === '3,5"').length;
    const ssd25 = storages.filter(s => s.specs.format === '2,5"').length;
    if (hdd35 > box.specs.bays35) {
      out.push(issue('error', 'No hay bahías de 3,5" suficientes',
        'Has puesto ' + hdd35 + ' disco(s) duro de 3,5" y ' + box.name + ' tiene ' + box.specs.bays35 +
        ' bahía(s) de ese tamaño.', [box.name]));
    }
    if (ssd25 > box.specs.bays25) {
      out.push(issue('error', 'No hay bahías de 2,5" suficientes',
        'Has puesto ' + ssd25 + ' SSD de 2,5" y ' + box.name + ' tiene ' + box.specs.bays25 + ' anclaje(s).',
        [box.name]));
    }
  }
  if (storages.length >= 2) {
    const byId = new Map();
    for (const s of storages) byId.set(s.id, (byId.get(s.id) || 0) + 1);
    const paired = [...byId.entries()].filter(([, n]) => n >= 2).map(([id]) => BY_ID[id].name);
    if (paired.length) {
      out.push(issue('info', 'Unidades iguales aptas para RAID 1',
        'Has montado dos o más unidades idénticas (' + paired.join(', ') + '), lo que permite configurar ' +
        'un espejo RAID 1 en el sistema operativo o la BIOS para tolerar el fallo de un disco (recuerda que RAID 1 no sustituye a las copias de seguridad).',
        paired));
    }
  }

  // ---------------------------------------------------- 10. Unidad óptica
  if (odd && box) {
    if (box.specs.bays525 < 1) {
      out.push(issue('error', 'La caja no tiene bahía de 5,25"',
        box.name + ' no tiene hueco frontal para ' + odd.name + '. Las cajas modernas han eliminado ' +
        'esa bahía; la alternativa sería una grabadora externa USB.', [odd.name, box.name]));
    } else {
      out.push(issue('ok', 'La unidad óptica tiene bahía',
        box.name + ' dispone de ' + box.specs.bays525 + ' bahía(s) de 5,25".', [odd.name, box.name]));
    }
  }

  // ----------------------------------------------- 11. Tarjetas de expansión
  if (exps.length && mb) {
    const allocation = allocateExpansion(mb, gpu, exps);
    if (allocation.unplaced.length) {
      out.push(issue('error', 'No hay ranuras PCIe suficientes',
        'No se pueden colocar: ' + allocation.unplaced.map(c => c.name + ' (' + c.specs.slotType + ')').join(', ') +
        '. La placa tiene ' + describeSlots(mb.specs.pcieSlots) + '. Una tarjeta x4 no entra en una ranura x1; una tarjeta x1 sí entra en una x4 o x16 libre. ' +
        (gpu ? 'La gráfica ocupa su ranura y puede tapar las contiguas. ' : '') +
        (mb.specs.legacyPci ? 'Las ranuras PCI antiguas no son PCIe. ' : '') + 'Quita una tarjeta o elige una placa con ranuras apropiadas.', [mb.name, ...allocation.unplaced.map(c => c.name)]));
    }
    for (const [index, slot] of allocation.assignments) {
      const exp = exps[index];
      const need = Number(exp.specs.slotType.match(/x(\d+)/)?.[1] || 1);
      if (slot.lanes < need) out.push(issue('warning', 'La ranura limita el ancho de banda',
        exp.name + ' cabe físicamente en la ranura x' + slot.size + ', pero ésta sólo tiene ' + slot.lanes +
        ' líneas eléctricas. La tarjeta pide x' + need + '; usa una ranura con más líneas para evitar limitarla.', [mb.name, exp.name]));
    }
  }
  if (exps.length && mb && mb.specs.wifi && exps.some(e => e.id === 'exp-wifi6')) {
    out.push(issue('info', 'Wi-Fi duplicado',
      mb.name + ' ya lleva Wi-Fi integrado, la tarjeta inalámbrica no es necesaria.', [mb.name]));
  }

  // ----------------------------------------------------- 12. Ventiladores
  if (box) {
    const used = fans.length + (cooler && cooler.specs.radiator ? cooler.specs.fans : 0);
    if (used > box.specs.fanMounts) {
      out.push(issue('error', 'No hay huecos suficientes para tantos ventiladores',
        'Necesitas ' + used + ' huecos (incluidos los del radiador) y ' + box.name + ' tiene ' +
        box.specs.fanMounts + '.', [box.name]));
    }
    const caseFans = keptCaseFans(box, cooler, fans.length);
    if (caseFans.length) {
      out.push(issue('ok', 'La caja ya trae ventiladores',
        box.name + ' aporta ' + caseFans.length + ' ventilador(es) de serie, así que ya hay flujo de aire.', [box.name]));
    } else if (fans.length === 0 && !cooler?.specs.radiator) {
      out.push(issue('warning', 'No has puesto ventiladores de caja',
        'Sin flujo de aire el calor se acumula dentro de la torre. Lo mínimo razonable es uno delante ' +
        '(entrada) y uno detrás (salida).'));
    }
  }

  // ------------------------------------------- 13. Detalles de configuración
  // Sólo tiene sentido hablar de chipset si la CPU entra en esa placa.
  if (cpu && mb && cpu.specs.socket === mb.specs.socket) {
    const intelK = cpu.brand === 'Intel' && /K$/.test(cpu.name.split(' ')[2] || cpu.name);
    if (intelK && !/^Z/.test(mb.specs.chipset)) {
      out.push(issue('warning', 'No podrás hacer overclock',
        cpu.name + ' tiene el multiplicador desbloqueado, pero el chipset ' + mb.specs.chipset +
        ' no permite overclock. Para eso hace falta un chipset Z.', [cpu.name, mb.name]));
    }
    if (cpu.specs.tdp >= 150 && ['A320', 'H610', 'H110'].includes(mb.specs.chipset)) {
      out.push(issue('warning', 'Placa de gama baja para un procesador potente',
        mb.name + ' tiene una fase de alimentación (VRM) modesta para los ' + cpu.specs.tdp + ' W de ' +
        cpu.name + '. Podría calentarse y limitar el rendimiento.', [cpu.name, mb.name]));
    }
  }

  // ------------------------------------------------- 14. Sistema operativo
  const os = one(build, 'os');
  if (!os) {
    out.push(issue('info', 'Sin sistema operativo',
      'El equipo puede encender, pero no cargará nada hasta que instales un sistema. Es una decisión válida: puedes poner una distribución de Linux gratuita o añadir más tarde una licencia que ya tengas.'));
  } else if (cpu && os.specs.family === 'Windows' && !cpu.specs.win11) {
    out.push(issue('error', 'El sistema operativo no admite ese procesador',
      os.name + ' exige un procesador de la lista de Microsoft (' + os.specs.cpu + ') y ' + cpu.name +
      ' es anterior: el instalador se detiene. El equipo sirve perfectamente con una distribución de Linux.', [os.name, cpu.name]));
  } else {
    out.push(issue('ok', 'Sistema operativo compatible',
      os.name + ' funciona en este equipo. ' + (os.price ? 'Su licencia cuesta ' + os.price + ' €, que se suman al presupuesto.' +
        (os.specs.oem ? ' Al ser OEM, queda ligada a esta placa base: si la cambias o montas otro equipo, tendrás que comprar otra.' : '')
        : 'Es gratuito, así que no aumenta el presupuesto.'), [os.name]));
  }

  const errors = out.filter(i => i.level === 'error').length;
  const warnings = out.filter(i => i.level === 'warning').length;
  return { issues: out, errors, warnings, power };
}
