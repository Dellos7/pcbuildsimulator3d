# Uso educativo y evaluación

## Lo que ya permite esta versión

- Empezar con el **Modo Aprendizaje**: 13 pasos con explicación, pregunta y comparación de
  datos. La guía no elige piezas ni avisa de los fallos, así que cada alumno acaba con un equipo distinto.
- Reconocer las partes de una placa base con **🔎 Conoce tu placa**: hay 12 principales y 5 de detalle, según la placa,
  y una prueba de 8 preguntas. Sirve también para proyectarla y preguntar a la clase.
- Resolver **retos**: encargos y averías de la lista, o un archivo distinto para cada alumno.
  [Cómo crearlos con un agente de IA](crear-retos.md).
- Presentar el equipo a un «cliente» con el **informe y presupuesto** en PDF o .odt: el alumnado puede completarlo y defenderlo en clase.
- Montar primero y comprobar después, con explicaciones del motivo del error. No se
  puede comprobar hasta tener las seis piezas principales, así que no sirve ir probando
  pieza a pieza: antes hay que pensar un equipo completo.
- Observar el 3D: lo que no encaja queda levantado o en la mesa, sin mensaje. Una buena
  pregunta de clase es «¿por qué esa pieza no ha entrado?».
- Predecir antes de ver el resultado: si el equipo es compatible, dónde fallaría y por qué.
- Encender el equipo y ver el síntoma, sin la causa. Sirve para trabajar el diagnóstico
  antes de recurrir a «Comprobar compatibilidad».
- Elegir sistema operativo, o ninguno, y ver cuánto pesa la licencia en el presupuesto.
- Pedir ayuda por niveles en cada problema: zona, pista y explicación. Así se puede
  exigir más o menos según el grupo («hoy, sólo hasta la pista»).
- Revisar en «Mis decisiones» el historial de comprobaciones: predicción, resultado y
  ayudas usadas. Viaja con el JSON, de modo que se ve al importar la entrega.
- Elegir la salida y el cable de la pantalla. Aprender que la placa proporciona
  conectores, pero necesita una CPU con gráfica integrada para generar imagen.
- Justificar el uso del equipo, las decisiones y las correcciones en «Mis decisiones».
- Conservar piezas, conexión y explicaciones en el navegador o en JSON.

## Preparar la clase

- **Ordenadores compartidos.** Los montajes y el avance de la guía se guardan en el navegador. Al
  empezar, el alumno siguiente debe pulsar **Reiniciar** en Modo Aprendizaje; al terminar, cada uno exporta
  su JSON. Reiniciar borra también «Mis decisiones» y el historial.
- **Entregas.** Pide el JSON exportado: incluye piezas, conexión, explicaciones y comprobaciones. No incluye
  las respuestas de la guía. Para revisarlo, usa **Importar**.
- **De quién es un informe.** El nombre de «Preparado por» y la fecha y hora de creación van también en las propiedades del archivo, donde
  no se ven al leerlo. Si alguien cambia el nombre visible de un .odt ajeno, el original suele seguir dentro. Para verlos:
  en LibreOffice, *Archivo → Propiedades* (*Descripción* y *Propiedades personalizadas*); en Word, *Archivo → Información*;
  en un lector de PDF, *Propiedades del documento*. Es un indicio, no una prueba: se pueden cambiar, se pierden al copiar el
  contenido a otro documento y no delatan a quien importa el montaje de otro y hace su propio informe. Conviene avisar al
  alumnado de que el archivo guarda su nombre.
- **Preparar un equipo averiado.** Lo más completo es un [reto](crear-retos.md), que lleva enunciado y requisitos. Sin enunciado: en modo Libre, monta el equipo con el fallo, no lo compruebes (el
  historial viaja en el archivo y daría pistas) y pulsa **Exportar**. Reparte el JSON para que lo importen.
  Sirve de base el [ejemplo importable](example-build.json), que es compatible y no lleva sistema operativo:
  basta con cambiar una pieza.

## Actividades recomendadas

0. **Primera sesión con la guía.** Completar el Modo Aprendizaje y anotar, en la página
   «Compara» de cada paso, qué dato decidió la elección. Repartir usos distintos (oficina,
   juegos, crear) y comparar después los equipos: ¿por qué son diferentes?
   Al montar la placa, abrir «Conoce tu placa», hacer una ronda y repasar lo fallado. Después, buscar esas mismas
   partes en una placa real: ¿qué ha cambiado de sitio? Ayuda leer los rótulos impresos en ella.
1. **Predecir antes de comprobar.** El alumno marca en la aplicación qué cree que
   fallará y por qué, compara el resultado y explica qué cambió en su razonamiento.
2. **Reparar un equipo.** Entregar un JSON deliberadamente incompatible. Pedir la
   corrección mínima y justificar por qué no hace falta sustituir otras piezas.
   Con **⏻ Encender** se convierte en un caso de taller: anotar el síntoma, escribir al menos
   dos causas posibles, decir cómo descartar cada una y sólo entonces cambiar una pieza.
3. **Retos diferentes.** Repartir un [archivo de reto](crear-retos.md) distinto a cada alumno o equipo. Asignar uso, presupuesto orientativo, pantalla ya disponible
   y una pieza obligatoria distintos. Por ejemplo, reutilizar una pantalla sólo VGA
   o construir un equipo sin tarjeta gráfica. La compatibilidad es una restricción;
   también debe explicar si el equipo responde al encargo.
4. **Comparar alternativas.** Justificar dos montajes: coste, ampliación, potencia
   y conexión de vídeo. No hay una única combinación correcta.
   Otra versión: el mismo equipo con Windows y con Linux. ¿En qué se podría invertir lo que
   cuesta la licencia? ¿Cuándo merece la pena pagarla? Y si se paga, ¿completa u OEM? La OEM
   cuesta menos, pero no se puede pasar a otro equipo. Sirve también para hablar de las claves de
   18-50 € que se venden en internet: ¿quién las vende y qué garantías dan?
5. **Cambio inesperado.** Al entregar, cambiar una condición (pantalla sólo DP,
   caja más pequeña o CPU sin gráfica) y pedir adaptar el equipo en directo.
6. **Explicación breve.** Mostrar dos piezas o dos conectores al azar y pedir al
   alumno que explique su relación y una alternativa válida sin leer el JSON.

Una rúbrica posible: 40 % justificación técnica, 30 % diagnóstico y corrección,
20 % cumplimiento del encargo y 10 % claridad de la explicación. Ajustarla al
nivel del grupo. Un JSON que da «compatible» no acredita por sí solo aprendizaje.

El historial de comprobaciones sirve para conversar, no para poner nota directamente: si
las ayudas o los fallos al predecir restan, el alumnado dejará de pedirlas y de arriesgar.
Es más útil fijarse en la evolución, por ejemplo si cada vez necesita menos ayuda. El
historial se vacía al reiniciar el montaje y, como el resto del JSON, se puede editar.

## Solucionario: síntomas de «Encender»

Para el docente: la aplicación nunca dice estas causas. Si hay varias averías, se ve el primer síntoma
que corresponda en esta tabla, y al corregirla puede aparecer otro.

| Síntoma | Causas posibles |
|---|---|
| No puedes llegar a encenderlo | Algo no encaja o no tiene sitio: socket, tipo o número de módulos de RAM, anclaje o altura del disipador, radiador, placa, gráfica, fuente, bahías, ranuras M.2 o PCIe, ventiladores |
| Enciende, pero no hay imagen (la CPU no recibe corriente) | Faltan conectores EPS |
| Se apaga a los pocos segundos | La CPU no tiene refrigeración |
| Enciende, pero no puedes ver nada | No hay pantalla |
| Enciende, pero no hay imagen (resto de causas) | Gráfica sin alimentar, nadie genera la imagen, cable sin conectar o que no coincide, pantalla enchufada a la placa con una CPU sin gráfica, demasiada RAM para la placa, CPU que no admite esa memoria |
| Enciende, pero no carga nada | No hay sistema operativo |
| El sistema operativo se niega a instalarse | Windows 11 con un procesador no admitido |
| Arranca y se apaga de golpe | Potencia insuficiente |
| Arranca, pero falta algo | Faltan puertos SATA o su alimentación |

Un equipo que arranca puede tener avisos: módulos distintos, fuente justa, disipador escaso… Eso sólo se ve
en «Comprobar compatibilidad».

## JSON, copia e IA

Un archivo local editable no puede demostrar quién hizo el trabajo. También se
pueden copiar las explicaciones o generarlas con IA. Las fechas, los nombres,
las firmas creadas en el navegador y un historial local no prueban autoría.
Ofuscar o cifrar el JSON con una clave incluida en la aplicación sólo añade
fricción y dificulta reutilizar los montajes.

Recomendación: mantener JSON abierto para portabilidad y para ejercicios de
diagnóstico; evaluar las decisiones, la corrección en directo y la explicación.
Si se permite IA, pedir que indiquen qué ayuda utilizaron y qué comprobaron por
sí mismos. Si no se permite, evaluar una parte presencial, con reglas de aula claras.

Si más adelante hacen falta entregas identificadas o ejercicios restringidos,
se puede añadir un servidor con cuentas, retos por alumno, registro de eventos
en el servidor y entregas fechadas. Eso verifica el flujo de entrega, no garantiza
la autoría intelectual ni detecta automáticamente IA. No está implementado aquí.

## Próximas mejoras propuestas (no implementadas)

- Comparativa antes/después de corregir un error, para explicar la consecuencia.
- Cableado interactivo.
- Glosario contextual de controlador de memoria, PCIe, TDP y señal de vídeo.
- Comprobaciones de BIOS/generación de CPU y límites reales de resolución/Hz.

Mantener el montaje libre como modo de exploración; introducir ayudas y retos
de forma gradual según la edad y los conocimientos previos.
