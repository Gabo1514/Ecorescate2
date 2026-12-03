// Cada misión usa el mismo mapa, evaluación, preguntas y recompensas que el juego principal.
function nivelesExpedicion(titulos, crearNivel) {
    return titulos.map((titulo, i) => ({
        numero: i + 1, titulo, err2: 3, err3: 1, ...crearNivel(i + 1)
    }));
}

JUEGOS.MAREA = {
    id: 'MAREA', nombre: 'Marea de Paracas', lugar: 'Bahía de Paracas',
    color: '#086579', colorSecundario: '#104956', colorFondo: '#D5F4ED', medidor: 'Calma', burbujas: false, mascota: false,
    descripcion: 'Rema entre las olas, evita a la fauna y lleva la carga a un punto de entrega.',
    concepto: 'Recoge residuos sin acercarte a la fauna. Llévalos a tierra para disponer de ellos.',
    consejo: 'Vigila tu carga y busca el punto verde de entrega.',
    unidadImpacto: 'residuos retirados', impactoPorAcierto: 1, impactoPorNivel: 0,
    datos: [
        'La corriente puede llevar una botella desde la playa hasta mar adentro.',
        'Observar a los lobos marinos desde lejos les deja espacio para descansar.',
        'Una botella reutilizable te ayuda a llevar menos envases a la playa.'
    ],
    preguntas: [
        { pregunta: '¿Qué haces si un lobo marino cruza tu ruta?', opciones: ['Lo sigo', 'Le doy espacio', 'Le doy comida'], correcta: 1, explicacion: 'Al mantener distancia permites que el animal siga su camino.' },
        { pregunta: '¿Qué te llevas de la playa al terminar una visita?', opciones: ['Mis residuos', 'Un cangrejo vivo', 'Un nido'], correcta: 0, explicacion: 'Llevar tus residuos contigo evita que lleguen al agua.' },
        { pregunta: '¿Qué llevarías para usar menos plástico?', opciones: ['Varios vasos descartables', 'Más bolsas', 'Una botella reutilizable'], correcta: 2, explicacion: 'Puedes llenar la misma botella muchas veces.' }
    ],
    niveles: nivelesExpedicion(['Primeras remadas', 'Agua turquesa', 'Vecinos de la bahía', 'La orilla dorada',
        'Brisa de la tarde', 'Entre dos olas', 'La ensenada', 'El paso del lobo', 'Vuelta al muelle',
        'Mar abierto', 'La última cala', 'Guardacostas de Paracas'], n => {
        const meta = 3 + Math.floor(n * .55);
        return { tiempo: 67 + meta * 3, velocidad: 145 + n * 11, intervalo: 2.6 - n * .077,
            cupo: n < 8 ? 3 : 2, oleadasMuelle: n < 5 ? 4 : 5,
            novedad: ({ 2: 'Ahora cruzan lobos marinos. Dales espacio.', 4: 'El punto de entrega cambia de carril.',
                8: 'El kayak lleva dos residuos. Llénalo cuando se acerca una entrega.' })[n] || null,
            retos: [{ clave: 'RESIDUOS', meta, corto: 'En tierra', desc: 'Entrega ' + meta + ' residuos en los puntos verdes.' }] };
    })
};

JUEGOS.POLEN = {
    id: 'POLEN', nombre: 'El baile del polen', lugar: 'Jardín de Ica',
    color: '#85445B', colorSecundario: '#6B314B', colorFondo: '#FBE9D9', medidor: 'Energía', burbujas: false, mascota: false,
    descripcion: 'Repite la ruta de la abeja y lleva el polen a otra flor de la misma especie.',
    concepto: 'La abeja lleva polen adherido a su cuerpo. En la última visita busca otra flor de la misma especie.',
    consejo: 'Recuerda el recorrido y termina en la pareja de la primera flor.',
    unidadImpacto: 'rutas de polinización', impactoPorAcierto: 1, impactoPorNivel: 0,
    datos: [
        'El polen puede quedarse pegado a los pelitos del cuerpo de una abeja.',
        'Al visitar otra flor, una abeja puede dejar parte del polen que transporta.',
        'Un jardín con flores de distintas formas ofrece alimento a distintos polinizadores.'
    ],
    preguntas: [
        { pregunta: '¿Qué puede transportar la abeja entre las flores?', opciones: ['Arena', 'Sal', 'Polen'], correcta: 2, explicacion: 'Parte del polen queda en su cuerpo y viaja con ella.' },
        { pregunta: '¿Qué haría que un jardín ayude a los polinizadores?', opciones: ['Sembrar flores variadas', 'Tapar las flores', 'Quitar todas las plantas'], correcta: 0, explicacion: 'Una variedad de flores ofrece alimento a diferentes insectos.' },
        { pregunta: '¿Cómo miras una abeja que visita una flor?', opciones: ['La atrapo', 'La observo con calma', 'Sacudo la flor'], correcta: 1, explicacion: 'Darle espacio permite que siga visitando flores.' }
    ],
    niveles: nivelesExpedicion(['Dos flores amigas', 'Aleteo suave', 'Un nuevo brote', 'Trío de pétalos',
        'Sendero de néctar', 'El vuelo dorado', 'Vuelta al jardín', 'Cuatro colores', 'Pétalos al viento',
        'Memoria en flor', 'La gran ronda', 'Fiesta de polen'], n => {
        const meta = 2 + Math.floor((n - 1) / 4);
        return { tiempo: 57 + 5 * n, longitud: 2 + Math.floor((n - 1) / 2),
            flores: 4, pulso: 1.10 - (n - 1) * .033, costoPista: n >= 4 ? 3 : 0,
            novedad: ({ 3: 'Verás solo las primeras paradas. Elige la flor hermana para terminar.',
                4: 'Volver a mirar una ruta cuesta 3 segundos.', 8: 'Los vuelos tienen más paradas y la abeja va más rápido.' })[n] || null,
            retos: [{ clave: 'RUTAS', meta, corto: 'Rutas', desc: 'Completa ' + meta + ' rutas de polinización entre flores de la misma especie.' }] };
    })
};

const poderesEco = {
    LIMPIEZA: { nombre: 'Imán reciclador', efecto: 'Atrae residuos cercanos y acelera tus pasos.', meta: 3, duracion: 7, color: '#FFD675' },
    AGUA: { nombre: 'Radar de fugas', efecto: 'Resalta los caños que desperdician agua y frena la pérdida del tanque.', meta: 3, duracion: 7, color: '#74E8FF' },
    ENERGIA: { nombre: 'Escudo solar', efecto: 'Pausa la pérdida de energía y señala equipos encendidos que puedes apagar.', meta: 3, duracion: 7, color: '#FFD568' },
    VERDE: { nombre: 'Regadera de rocío', efecto: 'Recarga la regadera, conserva la humedad y señala la tierra seca.', meta: 3, duracion: 7, color: '#95F5AD' },
    MAREA: { nombre: 'Remo de marea', efecto: 'Rema entre carriles más rápido mientras la corriente pierde velocidad.', meta: 3, duracion: 7, color: '#8BF8E7' },
    POLEN: { nombre: 'Sendero de polen', efecto: 'Repasa la ruta sin gastar tiempo. Busca tú la flor hermana.', meta: 1, duracion: 8, color: '#FFB9D9' }
};
for (const [id, poder] of Object.entries(poderesEco)) JUEGOS[id].poder = poder;

const aprendizajesEco = {
    LIMPIEZA: { titulo: 'Separar permite reciclar', practica: 'En casa o en el colegio, separa los materiales según las indicaciones de sus tachos.', logro: j => `Residuos que clasificaste: ${j.aciertos}.` },
    AGUA: { titulo: 'Cierra el caño cuando el agua no se usa', practica: 'Puedes cerrar el caño mientras te cepillas o te enjabonas y abrirlo cuando necesites enjuagarte.', logro: j => `Agua ahorrada en el juego: ${j.litrosAhorrados} L.` },
    ENERGIA: { titulo: 'Ahorrar energía empieza por observar', practica: 'Apaga la luz de un ambiente vacío y deja encendidos los equipos que alguien está usando.', logro: j => `Equipos que apagaste o desconectaste: ${j.apagadosTotales}.` },
    VERDE: { titulo: 'Riega según la humedad de la tierra', practica: 'Toca la tierra antes de regar. Si sigue húmeda, espera antes de volver a echarle agua.', logro: j => `Plantas que llegaron a florecer: ${j.plantasFlorecidasTotales}.` },
    MAREA: { titulo: 'Lleva tus residuos de vuelta a tierra', practica: 'Cuando visites una playa, recoge tus residuos y dale espacio a la fauna.', logro: j => `Residuos que entregaste en tierra: ${j.aciertos}.` },
    POLEN: { titulo: 'Las abejas llevan polen de flor en flor', practica: 'Observa cómo los polinizadores visitan las flores de un jardín y déjalos seguir su recorrido.', logro: j => `Rutas de polinización que completaste: ${j.aciertos}.` }
};
const observacionesAula = {
    LIMPIEZA: ['Identifica el material de cada residuo antes de escoger su tacho.', '¿Dónde pondrías una lata y cómo sabes de qué material es?'],
    AGUA: ['Distingue cuándo se está usando el agua y cuándo se desperdicia.', '¿En qué momento del lavado de manos puedes cerrar el caño?'],
    ENERGIA: ['Comprueba si el ambiente está ocupado antes de apagar una luz o equipo.', '¿Qué revisarías antes de apagar las luces del aula?'],
    VERDE: ['Observa la humedad de la tierra y decide cuándo regar o esperar.', 'Si la tierra sigue húmeda, ¿qué harías con la regadera?'],
    MAREA: ['Recoge los residuos, mantiene distancia de la fauna y lleva la carga al punto verde.', '¿Cómo recogerías una botella si hay un lobo marino cerca?'],
    POLEN: ['Lleva el polen de la primera flor a otra de la misma especie.', '¿Qué transportó la abeja y qué encontró al final del recorrido?']
};
for (const [id, aprendizaje] of Object.entries(aprendizajesEco)) {
    const [observar, conversar] = observacionesAula[id];
    JUEGOS[id].aprendizaje = { ...aprendizaje, observar, conversar };
}

const TOTAL_NIVELES_ECO = Object.values(JUEGOS).reduce((total, juego) => total + juego.niveles.length, 0);
const TOTAL_ESTRELLAS_ECO = TOTAL_NIVELES_ECO * 3;
