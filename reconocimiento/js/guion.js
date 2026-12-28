// JUDIX · Reconocimiento inmersivo — contenido jurídico del Juicio 03.
// Fuente: piloto/guion-juridico-p03.md, aprobado por el autor. Los aspectos del objeto, las dos observaciones de los abogados
// y sus valores se copian literalmente del Juicio 03 del juego principal (contenido aprobado el 23/10/2026).
// Base normativa: CPC (Ley 9342), artículos 41.4 (incisos 4 y 5), 41.5, 46.1, 46.2 (incisos 1 a 4) y 47.
// Cualquier cambio de este archivo requiere la aprobación del autor.

export const AVISO_LEX = "¡Atención! Mi análisis puede contener errores. La decisión debe sustentarse en el expediente y en el derecho aplicable.";

// ------------------------------------------------------------------ 3.1 Llegada y apertura
export const APERTURA = {
  laura: "Están presentes la actora, Andrea Céspedes Mora, con su abogada, la licenciada Raquel Jiménez; y Supermercados La Canasta, por medio de su representante legal, Federico Arias Soto, con su abogado, el licenciado Óscar Villalobos. También se encuentra la testigo Yesenia Campos Ruiz.",
  juez: "Se inicia el reconocimiento judicial del pasillo siete de Supermercados La Canasta, ordenado en este proceso.",
};

/** Decisión 1 · Documentación (art. 46.2.4). Valor para el rubro «Documentación»: 1 (correcta), 0,5 (parcial), 0. */
export const D1 = { id: "d1", q: "¿Cómo se documentará la diligencia? (art. 46.2.4 CPC)", ops: [
  { t: "Mediante grabación de imagen y sonido, asentando en ella los aspectos relevantes.", v: 1, fb: "Correcto. El reconocimiento se documenta con medios de grabación de imagen y sonido, y en ese medio se asientan los aspectos relevantes (art. 46.2.4 CPC)." },
  { t: "Únicamente mediante un acta escrita.", v: .5, fb: "El acta procede solo cuando la grabación no es posible (art. 46.2.4 CPC). Aquí sí es posible grabar." },
  { t: "No es necesario documentarla.", v: 0, fb: "El reconocimiento debe documentarse (grabación de imagen y sonido o acta) para incorporar sus resultados a la valoración." }] };

/** Decisión 2 · Objeto (art. 46.2.1). Mismos aspectos, texto y retroalimentación que el Juicio 03 aprobado. */
export const OBJETO = {
  q: "Antes de entrar al pasillo 7, fije el objeto del reconocimiento. ¿Qué aspectos debe constatar?",
  ayuda: "Marque solo lo que el tribunal puede percibir directamente en el lugar y que interesa a la controversia.",
  aspectos: [{ t: "Material y acabado del piso.", ok: true }, { t: "Ubicación de las señales de advertencia.", ok: true }, { t: "Visibilidad a lo largo del pasillo.", ok: true },
    { t: "Distribución de las áreas y los implementos de limpieza.", ok: true }, { t: "Si había líquido en el piso el día de la caída.", ok: false },
    { t: "Quién derramó el líquido.", ok: false }, { t: "La gravedad de las lesiones de la actora.", ok: false }],
  fb: "El reconocimiento permite percibir la configuración física actual del pasillo (art. 46 CPC). El líquido de aquel día y quién lo derramó son hechos históricos; las lesiones se acreditan con el dictamen médico.",
};

/** Decisión 3 · Concurrencia de la testigo (arts. 46.2.2 y 41.4.4). */
export const D3 = { id: "d3", quien: "jimenez", dice: "Solicito que la testigo Yesenia Campos indique en el lugar desde qué caja observó la caída y en qué punto ocurrió.",
  q: "¿Qué resuelve sobre la solicitud? (arts. 46.2.2 y 41.4.4 CPC)", ops: [
  { t: "Admitir su concurrencia limitada a indicar esos lugares, con posibilidad de que ambas partes la examinen; su declaración completa se recibirá en la audiencia.", v: 2, fb: "Correcto. Puede disponerse la concurrencia de testigos al reconocimiento, donde podrán ser examinados (art. 46.2.2 CPC). Limitarla a los lugares conserva el orden ordinario de la prueba (art. 41.4.4 CPC)." },
  { t: "Rechazarla: los testigos solo declaran en la sala de audiencias.", v: 0, fb: "El artículo 46.2.2 del CPC permite disponer la concurrencia de testigos al reconocimiento y examinarlos en el acto." },
  { t: "Recibir aquí toda su declaración, para ganar tiempo.", v: 1, fb: "Altera el orden ordinario de la prueba (art. 41.4.4 CPC) más allá de lo que justifica el reconocimiento." }] };

// ------------------------------------------------------------------ 3.3 Intervenciones
/** Observaciones aprobadas del Juicio 03 (mismo texto, opciones y valores). */
export const OBS1 = { id: "obs1", quien: "jimenez", rol: "Abogada de la consumidora", dice: "Que conste que este piso es resbaladizo cuando está mojado.", q: "¿Cómo la consigna?", ops: [
  { t: "Consignarla como manifestación de la parte: el tribunal no hizo ni podía hacer esa comprobación en la diligencia.", v: 2, fb: "Correcto. Si el piso es resbaladizo al mojarse es una conclusión que requiere otra prueba; se consigna como manifestación." },
  { t: "Consignarla como constatación del tribunal.", v: 0, fb: "Sería atribuir al reconocimiento una comprobación que no se realizó." },
  { t: "Rechazarla sin consignarla.", v: 0, fb: "Las partes pueden formular observaciones; deben consignarse (art. 46 CPC)." }] };
export const OBS2 = { id: "obs2", quien: "villalobos", rol: "Abogado del comercio", dice: "Que conste que hoy el supermercado guarda señales de advertencia en este pasillo.", q: "¿Cómo la consigna?", ops: [
  { t: "Constatar que hoy existen señales guardadas al fondo del pasillo, aclarando que eso no acredita las condiciones del día de la caída.", v: 2, fb: "Correcto. Se distingue la condición actual, que sí se percibe, de la histórica." },
  { t: "Consignar que el comercio cumplía su deber de señalizar el día de la caída.", v: 0, fb: "El reconocimiento no puede constatar cómo estaba el pasillo aquel día." },
  { t: "Rechazarla por favorecer al comercio.", v: 0, fb: "Las observaciones de ambas partes se consignan; el contradictorio es igual para las dos." }] };

/** Testigo en el sitio (H1 y H2) y decisión 4 (art. 41.4.5). */
export const TESTIGO = {
  yesenia: "Yo estaba en la caja dos. La señora cayó más adelante, frente a los jugos, a unos seis metros de la entrada del pasillo.",
  pregunta: "¿Verdad que desde la caja dos no se ve el pasillo?",
};
export const D4 = { id: "d4", quien: "villalobos", rol: "Abogado del comercio", dice: TESTIGO.pregunta,
  q: "¿Admite o rechaza la pregunta? (art. 41.4.5 CPC)", ops: [
  { t: "Rechazarla por sugestiva y permitir que la reformule de forma abierta.", v: 2, fb: "Correcto. La pregunta insinúa la respuesta; se rechaza y puede formularse de manera abierta (art. 41.4.5 CPC)." },
  { t: "Admitirla.", v: 0, fb: "La pregunta es sugestiva: pone la respuesta en boca de la testigo y debe rechazarse (art. 41.4.5 CPC)." },
  { t: "Rechazarla y prohibir al abogado seguir preguntando.", v: 1, fb: "Rechazar la pregunta es correcto; impedir todo el examen afecta el contradictorio." }] };
/** Desenlace de la decisión 4. Las respuestas repiten lo aprobado en H2: desde la caja 2 se ve la primera parte; el fondo, no. */
export const D4_SIGUE = {
  0: [["villalobos", "Reformulo. Desde la caja dos, ¿qué parte del pasillo se ve?"], ["yesenia", "Se ve la primera parte, donde están los jugos. El fondo no se ve: lo tapa el exhibidor."]],
  1: [["yesenia", "Se ve la primera parte, donde están los jugos. El fondo no se ve: lo tapa el exhibidor."]],
  2: [],
};

/** Observación impertinente y decisión 5. */
export const D5 = { id: "d5", quien: "federico", rol: "Representante legal del comercio", dice: "Que conste que en La Canasta tenemos los precios más bajos de la zona y nunca habíamos tenido un reclamo.",
  q: "¿Qué hace con esta manifestación?", ops: [
  { t: "Advertir que es ajena al objeto del reconocimiento y continuar; la grabación la registra, pero no se asienta como aspecto relevante (art. 46.2.4 CPC).", v: 2, fb: "Correcto. Solo se asientan los aspectos relevantes (art. 46.2.4 CPC), y la manifestación es ajena al objeto fijado (art. 46.2.1 CPC)." },
  { t: "Constatar que los precios del comercio son los más bajos de la zona.", v: 0, fb: "Es un dato ajeno a la controversia que, además, no se percibe en el lugar. No debe constatarse." },
  { t: "Suspender la diligencia por la intervención improcedente.", v: 0, fb: "Una manifestación ajena al objeto se advierte y no se asienta; no justifica suspender el reconocimiento." }] };

// ------------------------------------------------------------------ 3.4 Incidencia (art. 46.2.3)
export const D6 = { id: "d6", quien: "federico", rol: "Representante legal del comercio", dice: "La bodega no se puede abrir. Por política de la empresa, solo entra personal autorizado.",
  q: "El representante del comercio se niega a abrir la bodega. ¿Qué resuelve? (art. 46.2.3 CPC)", ops: [
  { t: "Intimar al representante a colaborar y advertirle que, si mantiene la negativa, podrá interpretarse como confirmación de la exactitud de las afirmaciones de la actora sobre ese hecho.", v: 2, abre: true,
    fb: "Correcto. Las partes deben prestar la máxima colaboración. Ante la negativa injustificada de una parte, primero se la intima a colaborar y, si mantiene su actitud, puede interpretarse como confirmación de la exactitud de las afirmaciones de la contraria (art. 46.2.3 CPC)." },
  { t: "Ordenar de inmediato el allanamiento con auxilio de la Fuerza Pública.", v: 1, abre: true, protesta: true,
    fb: "La ley permite ordenar el allanamiento y auxiliarse con la Fuerza Pública «si es necesario», no como primer paso: ante la negativa de una parte, primero se la intima a colaborar (art. 46.2.3 CPC)." },
  { t: "Prescindir de la bodega y continuar.", v: 0,
    fb: "Los implementos de limpieza forman parte del objeto. Prescindir de la bodega los deja sin examinar; correspondía intimar a la parte a colaborar (art. 46.2.3 CPC)." },
  { t: "Tener por ciertos, desde ya, los hechos que afirma la actora.", v: 0,
    fb: "La norma exige intimar primero y que la negativa persista; además, esa interpretación se valora en la sentencia, no en la diligencia (art. 46.2.3 CPC)." }] };
export const D6_SIGUE = { abre: "Está bien. Voy a abrir la bodega.", protesta: "Abro, pero bajo protesta." };

// ------------------------------------------------------------------ 3.5 LexAi (acierta una vez y se equivoca otra)
export const LEX = {
  acierto: "La distancia entre la entrada del pasillo y el lugar donde se guardan las señales es un dato físico que puede medir hoy con la cinta.",
  error: "El piso brilla mucho: puede anotar como percibido que es resbaladizo.",
};

// ------------------------------------------------------------------ 3.6 Cierre: constancia
export const CIERRE = { conGrabacion: "Se da por concluido el reconocimiento judicial. Se cierra la grabación.", sinGrabacion: "Se da por concluido el reconocimiento judicial." };
export const CLASES = { P: "Percibido", I: "Inferido", A: "Alegado", N: "No consignar" };
/**
 * Frases de la constancia. `hecho` enlaza la frase con lo que el juez debía examinar; si no lo examinó, lo correcto es no consignarla
 * y marcarla como percibida cuenta como constatación no realizada. `ok` son las clasificaciones correctas en los demás casos.
 */
export const FRASES = [
  { id: "pis", hecho: "pis", t: () => "El piso del pasillo 7 es de cerámica esmaltada de acabado brillante.", ok: ["P"],
    por: "Lo percibió directamente al examinar el piso." },
  { id: "adv", hecho: "adv", t: m => `Las señales de piso mojado se guardan junto a la puerta de la bodega, al fondo del pasillo, a ${m ? m : "unos quince metros"} de su entrada.`, ok: ["P"],
    por: "Llegó hasta las señales y midió la distancia desde la entrada del pasillo." },
  { id: "vis", hecho: "vis", t: () => "Un exhibidor en la entrada del pasillo impide ver su fondo desde la línea de cajas.", ok: ["P"],
    por: "Lo comprobó al mirar hacia el pasillo desde la línea de cajas." },
  { id: "lim", hecho: "lim", t: () => "Los implementos de limpieza están en la bodega y el pasillo no tiene estación de limpieza.", ok: ["P"],
    por: "Recorrió el pasillo y entró a la bodega." },
  { id: "caja2", hecho: "caja2", testigo: true, t: () => "Desde la caja 2 se observa la primera parte del pasillo, donde la testigo ubicó la caída.", ok: ["P"],
    por: "Lo comprobó al mirar desde la caja 2." },
  { id: "resb", t: () => "El piso es resbaladizo cuando está mojado.", ok: ["A", "I"], tecnica: true,
    por: "Es una conclusión técnica que requiere otra prueba: es una manifestación de la parte o, a lo sumo, una inferencia; nunca una percepción del tribunal." },
  { id: "deber", t: () => "El comercio cumplía su deber de señalizar el día de la caída.", ok: ["I"], tecnica: true,
    por: "Cómo estaba el pasillo aquel día no se percibe hoy: es una inferencia, y su valoración corresponde a la sentencia." },
  { id: "ubica", testigo: true, t: () => "La testigo ubica la caída a unos seis metros de la entrada del pasillo.", ok: ["A"],
    por: "Es lo que manifestó la testigo: se consigna como alegado." },
  { id: "precios", t: () => "Los precios del comercio son los más bajos de la zona.", ok: ["N"], ajeno: true,
    por: "Es ajeno al objeto del reconocimiento: no se consigna." },
];
/** Qué hacía falta para percibir cada hecho (retroalimentación cuando no se examinó). */
export const FALTA = {
  pis: "No examinó el piso de cerca.", adv: "No llegó hasta las señales o no midió la distancia desde la entrada del pasillo.",
  vis: "No miró hacia el fondo del pasillo desde la línea de cajas.", lim: "No recorrió el pasillo y la bodega.", caja2: "No miró hacia el pasillo desde la caja 2.",
};

// ------------------------------------------------------------------ 4. Rúbrica (11 puntos)
export const RUBROS = [
  { id: "obj", t: "Objeto", max: 2 }, { id: "hechos", t: "Hechos controvertidos constatados", max: 3 }, { id: "contra", t: "Contradictorio", max: 2 },
  { id: "inc", t: "Incidencia", max: 2 }, { id: "doc", t: "Documentación", max: 2 },
];
export const FIN = "Lo constatado describe el pasillo de hoy; las condiciones del día de la caída se reconstruyen con las declaraciones y los demás medios de prueba.";
