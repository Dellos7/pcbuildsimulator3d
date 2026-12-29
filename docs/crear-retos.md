# Crear retos personalizados con un agente de IA

Un reto es un archivo JSON que el alumnado abre desde **🏆 Retos**. Si cada uno recibe el suyo, no
pueden copiarse la solución. La primera parte es para el docente; la segunda, para el agente de IA.

## Para el docente

### 1. Pide los retos

- **Con un agente que trabaje en esta carpeta** (Claude Code o similar): pídele que siga
  `docs/crear-retos.md`. Puede comprobar por sí mismo que el reto tiene solución.
- **Con un chat de IA:** adjunta este archivo y `js/data/catalog.js`, que es la lista de piezas.

Basta con indicar lo mínimo. Lo que no digas, lo decide la IA:

> Sigue las instrucciones de crear-retos.md. Necesito 12 retos distintos, uno por equipo (Equipo 1 a
> Equipo 12). Tema: ordenadores para pequeños negocios del barrio. Nivel medio. Presupuestos
> entre 700 y 1500 €. La mitad, averías.

Otros datos que puedes dar: qué se está estudiando (memoria, fuentes, conexión de la pantalla…),
piezas obligatorias, tiempo disponible o errores que quieres que aparezcan.

No des a la IA nombres completos ni otros datos personales del alumnado: usa «Equipo 3» o un número de lista.

### 2. Comprueba que se pueden resolver

La IA puede equivocarse. Lo más seguro es revisar cada reto junto con su solución (hace falta Node.js 24):

```
npm run reto -- retos/equipo-01.json soluciones/equipo-01.json
```

Dice si el formato es correcto y qué requisitos cumple la solución. Sin Node.js, abre el reto en la
aplicación e intenta resolverlo. Si el archivo tiene fallos, la aplicación los enumera: copia el mensaje y
pásaselo a la IA para que lo corrija.

### 3. Reparte y recoge

1. Da a cada alumno **sólo su archivo de reto**, nunca la solución.
2. El alumno lo abre en **🏆 Retos**, lo resuelve, lo justifica en «Mis decisiones» y pulsa **Exportar**.
3. Para corregir, usa **Importar** y pulsa **Comprobar**: verás qué requisitos cumple. La entrega lleva
   dentro el enunciado, las explicaciones y el historial de comprobaciones.

El JSON se puede editar, también los requisitos. Si tienes dudas, compara la entrega con el archivo que
repartiste y pide al alumno que explique una decisión en persona.

Los precios cambian al revisar el catálogo: vuelve a comprobar los retos antiguos antes de reutilizarlos.

---

## Instrucciones para el agente de IA

Tu tarea es crear uno o varios archivos de reto para un simulador de montaje de ordenadores que usa
alumnado de ESO y Bachillerato (12-18 años). Escribe en español, con frases claras.

### Qué debes entregar

- Por cada reto, un archivo JSON con el formato de abajo, en UTF-8 y sin comentarios.
- **Aparte**, para el docente, una solución de cada uno. Nunca dentro del reto ni insinuada en su texto.
- Si trabajas en la carpeta del proyecto, guarda los retos en `retos/` y las soluciones en `soluciones/`, y
  ejecuta `npm run reto -- <reto> <solución>` con cada pareja. Corrige hasta que termine en «El reto se puede resolver».
- Si no puedes ejecutarlo, dilo expresamente y muestra las cuentas: precio de cada pieza, suma total y cómo
  se cumple cada requisito.

No inventes identificadores ni datos: usa sólo los de `js/data/catalog.js`. Si falta información, decide tú y resume
al final lo que has supuesto.

### Formato

```json
{
  "format": "pcsim3d-reto",
  "version": 1,
  "challenge": {
    "code": "BARRIO-03",
    "title": "Un equipo para la papelería",
    "student": "Equipo 3",
    "level": 2,
    "brief": "Situación y encargo.\n\nOtro párrafo.",
    "requirements": [
      { "type": "budget", "max": 900 },
      { "type": "boots" }
    ]
  }
}
```

| Campo | Obligatorio | Contenido |
|---|---|---|
| `title` | Sí | Hasta 80 caracteres. En una avería, no debe delatar la causa. |
| `brief` | Sí | Enunciado, hasta 1500 caracteres. Texto sin formato; `\n\n` separa párrafos. |
| `requirements` | Sí | Hasta 12 requisitos. El alumnado los ve todos desde el principio. |
| `level` | No | 1 fácil, 2 medio, 3 difícil. |
| `student` | No | A quién va dirigido, sin datos personales. Hasta 60 caracteres. |
| `code` | No | Código para reconocer la entrega. Hasta 40 caracteres. |
| `start` | No | Equipo de partida. Sólo en los retos de reparar o ampliar. |

Cualquier otro campo hace que el archivo se rechace.

### Requisitos

| `type` | Campos | Se cumple si… |
|---|---|---|
| `compatible` | | No hay incompatibilidades. Se añade solo aunque no lo pongas. |
| `warnings` | `max` | Al comprobar salen como mucho esos avisos. |
| `boots` | | El equipo enciende y carga el sistema: exige pantalla bien conectada y sistema operativo. |
| `budget` | `max` | El precio total, en euros, no lo supera. Incluye pantalla y sistema operativo. |
| `count` | `cat`, `min` y/o `max` | El número de piezas de esa categoría está entre los límites. `"max": 0` la prohíbe. |
| `total` | `of`: `"ram"` o `"storage"`, `min` y/o `max` | La capacidad sumada, en GB, está entre los límites. 1 TB son 1000. |
| `spec` | `cat`, `key`, `op`, `value`, `all` | Alguna pieza montada de esa categoría lo cumple. Con `"all": true`, todas. |
| `use` / `avoid` | `id` | Esa pieza está / no está montada. |
| `changes` | `max` | Sólo con `start`. Piezas cambiadas, añadidas o quitadas; una sustitución cuenta una vez. Cambiar el cable no cuenta. |
| `spend` | `max` | Sólo con `start`. Precio de las piezas nuevas; lo que se retira no se descuenta. |

- `cat`: `case`, `motherboard`, `cpu`, `cooler`, `ram`, `gpu`, `storage`, `psu`, `fan`, `expansion`, `optical`, `monitor`, `os`.
- `key`: un dato de `specs` que aparezca en `SPEC_FIELDS` para esa categoría, al principio de `catalog.js`.
- `op`: `min` y `max` (números), `is` (igual, o contenido si el dato es una lista), `not` (distinto), `has` (lo
  tiene; no lleva `value`).
- Todos admiten `text`: sustituye el texto automático, hasta 200 caracteres. Úsalo sólo si aclara, y sin
  cambiar el significado.

Ejemplos:

```json
{ "type": "spec", "cat": "gpu", "key": "vramGb", "op": "min", "value": 12 }
{ "type": "spec", "cat": "monitor", "key": "videoPorts", "op": "is", "value": "DisplayPort" }
{ "type": "spec", "cat": "cpu", "key": "igpu", "op": "has" }
{ "type": "spec", "cat": "storage", "key": "kind", "op": "is", "value": "nvme" }
```

### Averías: el equipo de partida

```json
"start": {
  "items": [{ "compId": "case-basic" }, { "compId": "mb-h610m" }],
  "video": { "source": "motherboard", "port": "HDMI" }
}
```

- `items`: todas las piezas, incluidos pantalla y sistema operativo. Un módulo de RAM por entrada: dos módulos
  son dos entradas.
- `source`: `"motherboard"`, `"gpu"` o `""`. `port`: `"HDMI"`, `"DisplayPort"`, `"VGA"`, `"DVI-D"` o `""`.
- Incluye las seis piezas principales (caja, placa, procesador, RAM, almacenamiento y fuente): sin ellas no se puede encender.
- Pon uno o dos fallos, y que el resto funcione. El [solucionario de síntomas](teaching-guide.md#solucionario-síntomas-de-encender)
  indica qué se ve con cada uno.
- Limita la reparación con `changes` y, si conviene, con `spend` o `use`, para que no se monte otro equipo entero.
- En el texto cuenta lo que nota el cliente, nunca la causa.

### Reglas del simulador que más fallan

- **Procesador y placa:** mismo `socket`. **RAM:** el `memType` de la placa y admitido por el procesador, sin pasar de `memSlots`.
- **Disipador:** si el procesador tiene `includedCooler: false`, hay que montar uno con su socket y que quepa en la caja.
- **Imagen:** sin `igpu` hace falta tarjeta gráfica, y la pantalla se conecta a ella. El puerto debe existir en los dos extremos.
- **Fuente:** formato admitido por la caja, conectores EPS de la placa y PCIe de la gráfica, y margen de potencia de un 40 %.
- **Windows 11:** no admite los procesadores con `win11: false`.
- **Placas y algunos valores** de `catalog.js` se completan en `js/data/connectivity.js` (salidas de vídeo y ranuras). Si no lo tienes,
  evita requisitos que dependan de ellos.
- **Avisos:** un solo módulo de RAM o una caja sin ventiladores no impiden que funcione, pero cuentan en `warnings`.

### Cómo hacer un buen reto

1. Parte de una situación creíble: quién lo pide, para qué y qué le preocupa.
2. Monta primero una solución y fija después los límites. Deja entre un 5 y un 10 % de margen en el presupuesto: ajustado,
   pero con más de una respuesta.
3. Usa entre 4 y 7 requisitos, y que al menos dos tiren en direcciones opuestas (por ejemplo, potencia y precio).
4. Todo lo que se vaya a exigir debe estar en `requirements`. Lo que no se pueda comprobar, pídelo en el texto para que lo
   justifique en «Mis decisiones».
5. Con varios retos, cambia la situación, las piezas obligatorias y los límites, no sólo los nombres: la solución de uno no debe
   servir para otro. Mantén una dificultad parecida si son para el mismo grupo.
6. Nivel 1: una condición técnica principal. Nivel 2: varias que se combinan. Nivel 3: piezas con poco margen (Mini-ITX, gráficas grandes)
   o dos averías a la vez.
7. Evita estereotipos y datos personales reales.

Ejemplo completo: [example-challenge.json](example-challenge.json). Los retos incluidos en la aplicación, en `js/data/challenges.js`,
usan los mismos campos.
