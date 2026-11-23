/**
 * Operación EcoRescate - Gestor de Almacenamiento Local (localStorage)
 * Maneja perfiles de alumnos, desbloqueo de niveles, estrellas, EcoMonedas,
 * 14 medallas, historial de partidas y exportación a CSV.
 */
class GestorAlmacenamiento {
    constructor() {
        this.CLAVE_PERFILES = 'ecorescate_perfiles_v1';
        this.CLAVE_ACTIVO = 'ecorescate_estudiante_activo_v1';
        this.CLAVE_DOCENTE = 'ecorescate_docente_sesion_v1';
        this.CLAVE_AUTH_DOCENTE = 'ecorescate_docente_auth_v2';
        this.CLAVE_INTENTOS_DOCENTE = 'ecorescate_docente_intentos_v1';
        this.perfiles = this.cargarPerfiles();
        this.inicializarDatosReferencia();
        this.estudianteActivo = this.cargarEstudianteActivo();
        this.sesionDocente = this.cargarSesionDocente();
    }

    cargarPerfiles() {
        try {
            const raw = localStorage.getItem(this.CLAVE_PERFILES);
            if (raw) return JSON.parse(raw);
        } catch (e) {
            console.error('Error al leer perfiles de localStorage:', e);
        }
        return {};
    }

    guardarPerfiles() {
        try {
            localStorage.setItem(this.CLAVE_PERFILES, JSON.stringify(this.perfiles));
        } catch (e) {
            console.error('Error al guardar perfiles:', e);
        }
    }

    inicializarDatosReferencia() {
        // Sembrar alumnos de ejemplo para que el docente y las aulas tengan datos iniciales
        if (Object.keys(this.perfiles).length > 1) return;

        const base = [
            { dni: '74839201', nombre: 'Mateo Quispe', grado: 5, seccion: 'A', monedas: 248, accesorio: 'GORRA', polo: 1, calificacionDocente: 18, observacionDocente: 'Muy buen desempeño en el cuidado de recursos hídricos en Ica.', estrellas: { LIMPIEZA: [3,3,3,3,2,3,2,3,2,0], AGUA: [3,3,3,2,3,2,0,0,0,0], ENERGIA: [3,3,2,2,0,0,0,0,0,0], VERDE: [3,3,2,0,0,0,0,0,0,0] } },
            { dni: '71234567', nombre: 'Camila Huamán', grado: 5, seccion: 'A', monedas: 310, accesorio: 'CORONA', polo: 2, calificacionDocente: 19, observacionDocente: 'Liderazgo ecológico ejemplar y excelente respuesta en biohuerto.', estrellas: { LIMPIEZA: [3,3,3,3,3,3,3,3,2,2], AGUA: [3,3,3,3,3,2,2,0,0,0], ENERGIA: [3,3,3,2,2,0,0,0,0,0], VERDE: [3,3,3,2,0,0,0,0,0,0] } },
            { dni: '72345678', nombre: 'Luciana Flores', grado: 5, seccion: 'A', monedas: 180, accesorio: 'LENTES', polo: 0, calificacionDocente: 17, observacionDocente: 'Buen avance en reciclaje de residuos sólidos.', estrellas: { LIMPIEZA: [3,3,3,2,2,2,0,0,0,0], AGUA: [3,3,3,3,2,0,0,0,0,0], ENERGIA: [3,2,2,0,0,0,0,0,0,0], VERDE: [3,2,0,0,0,0,0,0,0,0] } },
            { dni: '73456789', nombre: 'Diego Mendoza', grado: 5, seccion: 'B', monedas: 140, accesorio: 'VISERA', polo: 3, calificacionDocente: 16, observacionDocente: 'Participa activamente en brigada escolar del agua.', estrellas: { LIMPIEZA: [3,3,2,2,0,0,0,0,0,0], AGUA: [3,3,2,0,0,0,0,0,0,0], ENERGIA: [3,2,0,0,0,0,0,0,0,0], VERDE: [2,2,0,0,0,0,0,0,0,0] } },
            { dni: '75678901', nombre: 'Valeria Ramos', grado: 5, seccion: 'B', monedas: 120, accesorio: 'NINGUNO', polo: 4, calificacionDocente: 15, observacionDocente: 'Requiere reforzar conocimientos de consumo fantasma.', estrellas: { LIMPIEZA: [3,3,2,0,0,0,0,0,0,0], AGUA: [3,2,0,0,0,0,0,0,0,0], ENERGIA: [2,2,0,0,0,0,0,0,0,0], VERDE: [2,0,0,0,0,0,0,0,0,0] } },
            { dni: '76789012', nombre: 'Sebastián Rojas', grado: 6, seccion: 'A', monedas: 195, accesorio: 'SOMBRERO', polo: 0, calificacionDocente: 17, observacionDocente: 'Constante y comprometido con el biohuerto escolar.', estrellas: { LIMPIEZA: [3,3,3,3,2,0,0,0,0,0], AGUA: [3,3,3,2,0,0,0,0,0,0], ENERGIA: [3,3,0,0,0,0,0,0,0,0], VERDE: [3,2,0,0,0,0,0,0,0,0] } },
            { dni: '77890123', nombre: 'Andrea Gutiérrez', grado: 4, seccion: 'A', monedas: 90, accesorio: 'NINGUNO', polo: 1, calificacionDocente: 14, observacionDocente: 'Progreso favorable en la clasificación de residuos.', estrellas: { LIMPIEZA: [3,2,2,0,0,0,0,0,0,0], AGUA: [2,2,0,0,0,0,0,0,0,0], ENERGIA: [2,0,0,0,0,0,0,0,0,0], VERDE: [2,0,0,0,0,0,0,0,0,0] } }
        ];

        base.forEach(b => {
            const clave = `cod_${b.dni}`;
            if (!this.perfiles[clave]) {
                this.perfiles[clave] = {
                    dni: b.dni,
                    codigo: b.dni,
                    nombre: b.nombre,
                    grado: b.grado,
                    seccion: b.seccion,
                    monedas: b.monedas,
                    accesorio: b.accesorio,
                    polo: b.polo,
                    calificacionDocente: b.calificacionDocente,
                    observacionDocente: b.observacionDocente,
                    fechaCalificacionDocente: '2026-11-14',
                    polosComprados: [0, b.polo],
                    comprados: ['NINGUNO', b.accesorio],
                    estrellas: b.estrellas,
                    medallas: ['PRIMERA_ESTRELLA'],
                    partidas: [
                        { fecha: '2026-11-14 09:30:15', juegoId: 'LIMPIEZA', minijuego: 'Limpieza Monstruosa', puntaje: 420, nivel: 1, superado: true, aciertos: 14, errores: 1, precisionPct: 93, duracionSeg: 48, impacto: 7.0, unidadImpacto: 'kg residuos', preguntaCorrecta: true, estrellas: 3, nota: 19, escala: 'AD' },
                        { fecha: '2026-11-14 09:42:10', juegoId: 'AGUA', minijuego: 'Guardián del Agua', puntaje: 380, nivel: 1, superado: true, aciertos: 12, errores: 0, precisionPct: 100, duracionSeg: 52, impacto: 45.0, unidadImpacto: 'litros agua', preguntaCorrecta: true, estrellas: 3, nota: 20, escala: 'AD' }
                    ]
                };
            }
        });
        this.guardarPerfiles();
    }

    cargarEstudianteActivo() {
        try {
            const raw = localStorage.getItem(this.CLAVE_ACTIVO);
            if (raw) return JSON.parse(raw);
        } catch (e) {}
        return null;
    }

    establecerEstudianteActivo(estudiante) {
        this.estudianteActivo = estudiante;
        try {
            localStorage.setItem(this.CLAVE_ACTIVO, JSON.stringify(estudiante));
        } catch (e) {}
        this.obtenerPerfil(estudiante); // asegura que exista
    }

    cerrarSesionEstudiante() {
        this.estudianteActivo = null;
        try {
            localStorage.removeItem(this.CLAVE_ACTIVO);
        } catch (e) {}
    }

    // ========================================================
    // SEGURIDAD CRIPTOGRÁFICA Y CONTROL DE ACCESO DOCENTE
    // ========================================================

    /**
     * Algoritmo de Hashing Criptográfico SHA-256 puro y estándar.
     * Protege las credenciales sin exponer ninguna contraseña en código fuente ni texto plano.
     */
    sha256(ascii) {
        function rightRotate(value, amount) {
            return (value >>> amount) | (value << (32 - amount));
        }
        const mathPow = Math.pow;
        const maxWord = mathPow(2, 32);
        const lengthProperty = 'length';
        let i, j;
        let result = '';
        const words = [];
        const asciiBitLength = ascii[lengthProperty] * 8;
        let hash = [];
        const k = [];
        let primeCounter = 0;
        const isComposite = {};
        for (let candidate = 2; primeCounter < 64; candidate++) {
            if (!isComposite[candidate]) {
                for (i = 0; i < 313; i += candidate) {
                    isComposite[i] = candidate;
                }
                hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
                k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
            }
        }
        ascii += '\x80';
        while (ascii[lengthProperty] % 64 - 56) ascii += '\x00';
        for (i = 0; i < ascii[lengthProperty]; i++) {
            j = ascii.charCodeAt(i);
            if (j >> 8) return '';
            words[i >> 2] |= j << ((3 - i) % 4) * 8;
        }
        words[words[lengthProperty]] = (asciiBitLength / maxWord) | 0;
        words[words[lengthProperty]] = asciiBitLength;
        for (j = 0; j < words[lengthProperty]; ) {
            const w = words.slice(j, (j += 16));
            const oldHash = hash;
            hash = hash.slice(0, 8);
            for (i = 0; i < 64; i++) {
                const w15 = w[i - 15], w2 = w[i - 2];
                const a = hash[0], e = hash[4];
                const temp1 = hash[7]
                    + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25))
                    + ((e & hash[5]) ^ (~e & hash[6]))
                    + k[i]
                    + (w[i] = (i < 16) ? w[i] : (
                        w[i - 16]
                        + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3))
                        + w[i - 7]
                        + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
                    ) | 0);
                const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22))
                    + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
                hash = [(temp1 + temp2) | 0].concat(hash);
                hash[4] = (hash[4] + temp1) | 0;
            }
            for (i = 0; i < 8; i++) {
                hash[i] = (hash[i] + oldHash[i]) | 0;
            }
        }
        for (i = 0; i < 8; i++) {
            for (let b = 3; b >= 0; b--) {
                const byte = (hash[i] >> (b * 8)) & 255;
                result += ((byte < 16) ? '0' : '') + byte.toString(16);
            }
        }
        return result;
    }

    hashClave(clave) {
        return this.sha256(`eco_ica_auth_salt_2026_${String(clave).trim()}_edu_pe`);
    }

    tieneClaveDocenteConfigurada() {
        try {
            const auth = localStorage.getItem(this.CLAVE_AUTH_DOCENTE);
            return !!auth;
        } catch (e) {
            return false;
        }
    }

    obtenerEstadoBloqueoDocente() {
        try {
            const raw = localStorage.getItem(this.CLAVE_INTENTOS_DOCENTE);
            if (!raw) return { bloqueado: false, segundosRestantes: 0 };
            const data = JSON.parse(raw);
            const ahora = Date.now();
            if (data.bloqueadoHasta && data.bloqueadoHasta > ahora) {
                const segs = Math.ceil((data.bloqueadoHasta - ahora) / 1000);
                return { bloqueado: true, segundosRestantes: segs };
            }
        } catch (e) {}
        return { bloqueado: false, segundosRestantes: 0 };
    }

    registrarIntentoFallidoDocente() {
        try {
            let data = { intentos: 0, bloqueadoHasta: 0 };
            const raw = localStorage.getItem(this.CLAVE_INTENTOS_DOCENTE);
            if (raw) data = JSON.parse(raw);
            data.intentos = (data.intentos || 0) + 1;
            if (data.intentos >= 3) {
                data.bloqueadoHasta = Date.now() + 30000; // 30 segundos de penalización
                data.intentos = 0;
            }
            localStorage.setItem(this.CLAVE_INTENTOS_DOCENTE, JSON.stringify(data));
            return data.bloqueadoHasta > Date.now() ? 30 : Math.max(0, 3 - data.intentos);
        } catch (e) {
            return 0;
        }
    }

    limpiarIntentosFallidosDocente() {
        try {
            localStorage.removeItem(this.CLAVE_INTENTOS_DOCENTE);
        } catch (e) {}
    }

    configurarClaveDocente(usuario = 'Docente', clave = '') {
        const pass = String(clave).trim();
        if (pass.length < 4) {
            return { exito: false, mensaje: 'La contraseña debe tener al menos 4 caracteres.' };
        }
        const hash = this.hashClave(pass);
        const data = {
            usuario: usuario.trim() || 'Docente Responsable',
            hash: hash,
            creado: new Date().toISOString()
        };
        try {
            localStorage.setItem(this.CLAVE_AUTH_DOCENTE, JSON.stringify(data));
        } catch (e) {
            return { exito: false, mensaje: 'Error al almacenar credenciales.' };
        }

        // Iniciar sesión inmediatamente
        return this.crearSesionDocente(data.usuario);
    }

    cambiarClaveDocente(claveActual, claveNueva) {
        if (!this.tieneClaveDocenteConfigurada()) {
            return this.configurarClaveDocente('Docente', claveNueva);
        }
        try {
            const auth = JSON.parse(localStorage.getItem(this.CLAVE_AUTH_DOCENTE));
            if (auth.hash !== this.hashClave(claveActual)) {
                return { exito: false, mensaje: 'La contraseña actual ingresada es incorrecta.' };
            }
            if (String(claveNueva).trim().length < 4) {
                return { exito: false, mensaje: 'La nueva contraseña debe tener al menos 4 caracteres.' };
            }
            auth.hash = this.hashClave(claveNueva);
            auth.actualizado = new Date().toISOString();
            localStorage.setItem(this.CLAVE_AUTH_DOCENTE, JSON.stringify(auth));
            return { exito: true, mensaje: 'Contraseña actualizada con éxito.' };
        } catch (e) {
            return { exito: false, mensaje: 'Error al actualizar credenciales.' };
        }
    }

    crearSesionDocente(usuario) {
        const sesion = {
            usuario: usuario.trim() || 'Profesor de Primaria',
            rol: 'DOCENTE',
            fecha: new Date().toISOString()
        };
        this.sesionDocente = sesion;
        try {
            localStorage.setItem(this.CLAVE_DOCENTE, JSON.stringify(sesion));
        } catch (e) {}
        this.limpiarIntentosFallidosDocente();
        return { exito: true };
    }

    iniciarSesionDocente(usuario = 'Docente', clave = '') {
        // Verificar bloqueo por fuerza bruta
        const estado = this.obtenerEstadoBloqueoDocente();
        if (estado.bloqueado) {
            return {
                exito: false,
                bloqueado: true,
                segundosRestantes: estado.segundosRestantes,
                mensaje: `Acceso suspendido temporalmente. Espera ${estado.segundosRestantes}s.`
            };
        }

        // Si no está configurada, solicitar configuración inicial
        if (!this.tieneClaveDocenteConfigurada()) {
            return { exito: false, requiereConfiguracion: true };
        }

        try {
            const auth = JSON.parse(localStorage.getItem(this.CLAVE_AUTH_DOCENTE));
            const hashIngresado = this.hashClave(clave);
            if (auth.hash === hashIngresado) {
                return this.crearSesionDocente(usuario.trim() || auth.usuario || 'Docente');
            }
        } catch (e) {}

        const restantes = this.registrarIntentoFallidoDocente();
        if (restantes === 30) {
            return {
                exito: false,
                bloqueado: true,
                segundosRestantes: 30,
                mensaje: 'Demasiados intentos fallidos. Suspendido por 30 segundos.'
            };
        }
        return {
            exito: false,
            bloqueado: false,
            intentosRestantes: restantes,
            mensaje: `Contraseña incorrecta. Te quedan ${restantes} intento(s).`
        };
    }

    // Sesión de docente
    cargarSesionDocente() {
        try {
            const raw = localStorage.getItem(this.CLAVE_DOCENTE);
            if (raw) return JSON.parse(raw);
        } catch (e) {}
        return null;
    }

    cerrarSesionDocente() {
        this.sesionDocente = null;
        try {
            localStorage.removeItem(this.CLAVE_DOCENTE);
        } catch (e) {}
    }

    esSesionDocente() {
        return !!(this.sesionDocente && this.sesionDocente.rol === 'DOCENTE');
    }

    crearClave(estudiante) {
        if (!estudiante) return 'anonimo';
        if (estudiante.dni || estudiante.codigo) {
            const cod = String(estudiante.dni || estudiante.codigo).trim().replace(/[^a-z0-9]/gi, '').toLowerCase();
            if (cod) return `cod_${cod}`;
        }
        const norm = (str) => (str || '').toLowerCase().trim().replace(/[^a-z0-9]/g, '_');
        return `${norm(estudiante.nombre)}_${estudiante.grado}_${norm(estudiante.seccion)}`;
    }

    buscarEstudiante(termino) {
        if (!termino) return null;
        const clean = String(termino).trim().toLowerCase();
        const codClean = clean.replace(/[^a-z0-9]/g, '');

        // 1. Por DNI o código exacto
        for (const k in this.perfiles) {
            const p = this.perfiles[k];
            const pDni = String(p.dni || p.codigo || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            if (pDni && (pDni === codClean || pDni === clean)) {
                return { clave: k, perfil: p };
            }
            if (k === `cod_${codClean}`) {
                return { clave: k, perfil: p };
            }
        }

        // 2. Por nombre exacto
        for (const k in this.perfiles) {
            const p = this.perfiles[k];
            if ((p.nombre || '').toLowerCase().trim() === clean) {
                return { clave: k, perfil: p };
            }
        }
        return null;
    }

    listarAlumnosRecientes() {
        const lista = [];
        for (const k in this.perfiles) {
            const p = this.perfiles[k];
            lista.push({
                clave: k,
                dni: p.dni || p.codigo || '',
                codigo: p.codigo || p.dni || '',
                nombre: p.nombre,
                grado: p.grado,
                seccion: p.seccion,
                estrellas: this.totalEstrellasGeneral(p),
                monedas: p.monedas || 0,
                polo: p.polo || 0,
                accesorio: p.accesorio || 'NINGUNO'
            });
        }
        lista.sort((a, b) => b.estrellas - a.estrellas);
        return lista.slice(0, 10);
    }

    obtenerPerfil(estudiante = this.estudianteActivo) {
        if (!estudiante) return null;
        const clave = this.crearClave(estudiante);
        if (!this.perfiles[clave]) {
            // Revisar si ya existía bajo la clave antigua por nombre
            const norm = (str) => (str || '').toLowerCase().trim().replace(/[^a-z0-9]/g, '_');
            const claveNombre = `${norm(estudiante.nombre)}_${estudiante.grado}_${norm(estudiante.seccion)}`;
            if (this.perfiles[claveNombre]) {
                this.perfiles[clave] = this.perfiles[claveNombre];
                delete this.perfiles[claveNombre];
            } else {
                this.perfiles[clave] = {
                    dni: estudiante.dni || estudiante.codigo || '',
                    codigo: estudiante.codigo || estudiante.dni || '',
                    nombre: estudiante.nombre.trim(),
                    grado: parseInt(estudiante.grado, 10) || 1,
                    seccion: (estudiante.seccion || 'A').toUpperCase().trim(),
                    monedas: 0,
                    accesorio: 'NINGUNO',
                    polo: 0,
                    polosComprados: [0],
                    comprados: ['NINGUNO'],
                    estrellas: {
                        LIMPIEZA: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                        AGUA: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                        ENERGIA: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                        VERDE: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
                    },
                    medallas: [],
                    partidas: []
                };
            }
            this.guardarPerfiles();
        }

        // Si el estudiante tiene DNI y el perfil no lo tenía registrado, actualizarlo
        if (estudiante.dni && !this.perfiles[clave].dni) {
            this.perfiles[clave].dni = estudiante.dni;
            this.perfiles[clave].codigo = estudiante.dni;
            this.guardarPerfiles();
        }

        if (!this.perfiles[clave].polosComprados) {
            this.perfiles[clave].polosComprados = [0];
        }
        return this.perfiles[clave];
    }

    // Regla de desbloqueo: nivel 1 libre, nivel N se abre al superar N-1 (>0 estrellas)
    estaDesbloqueado(juegoId, nivelNumero, perfil = this.obtenerPerfil()) {
        if (nivelNumero === 1) return true;
        if (!perfil) return false;
        const arr = perfil.estrellas[juegoId] || [];
        return (arr[nivelNumero - 2] || 0) > 0;
    }

    obtenerEstrellasNivel(juegoId, nivelNumero, perfil = this.obtenerPerfil()) {
        if (!perfil) return 0;
        const arr = perfil.estrellas[juegoId] || [];
        return arr[nivelNumero - 1] || 0;
    }

    totalEstrellasJuego(juegoId, perfil = this.obtenerPerfil()) {
        if (!perfil) return 0;
        const arr = perfil.estrellas[juegoId] || [];
        return arr.reduce((a, b) => a + b, 0);
    }

    totalEstrellasGeneral(perfil = this.obtenerPerfil()) {
        if (!perfil) return 0;
        let sum = 0;
        for (const k in perfil.estrellas) {
            sum += perfil.estrellas[k].reduce((a, b) => a + b, 0);
        }
        return sum;
    }

    nivelesSuperadosJuego(juegoId, perfil = this.obtenerPerfil()) {
        if (!perfil) return 0;
        const arr = perfil.estrellas[juegoId] || [];
        return arr.filter(s => s > 0).length;
    }

    totalNivelesSuperados(perfil = this.obtenerPerfil()) {
        if (!perfil) return 0;
        let c = 0;
        for (const k in perfil.estrellas) {
            c += perfil.estrellas[k].filter(s => s > 0).length;
        }
        return c;
    }

    // Registra una partida y entrega recompensas (estrellas, monedas y medallas)
    registrarPartida(datosPartida) {
        const perfil = this.obtenerPerfil();
        if (!perfil) return null;

        const {
            juegoId,
            nivelNumero,
            superado,
            puntaje,
            aciertos,
            errores,
            duracionSegundos,
            impacto,
            preguntaCorrecta,
            estrellas,
            mejorCombo
        } = datosPartida;

        // Registrar estrellas
        const arrEstrellas = perfil.estrellas[juegoId];
        const anterior = arrEstrellas[nivelNumero - 1] || 0;
        let nuevasEstrellas = 0;
        if (estrellas > anterior) {
            arrEstrellas[nivelNumero - 1] = Math.min(3, estrellas);
            nuevasEstrellas = Math.min(3, estrellas) - anterior;
        }

        // Cálculo de EcoMonedas (fórmula original):
        // puntaje/25 + estrellas*5 + nuevasEstrellas*15 + (preguntaCorrecta ? 10 : 0)
        let monedasGanadas = 0;
        if (superado) {
            monedasGanadas = Math.floor(puntaje / 25) + (estrellas * 5) + (nuevasEstrellas * 15) + (preguntaCorrecta === true ? 10 : 0);
        } else {
            monedasGanadas = Math.floor(puntaje / 50); // pequeño consuelo
        }
        perfil.monedas = (perfil.monedas || 0) + monedasGanadas;

        // Determinar calificación escolar en escala vigesimal (1 al 20) y nivel MINEDU
        let notaVigesimal = datosPartida.nota;
        if (typeof notaVigesimal !== 'number') {
            const defNivel = (JUEGOS[juegoId] && JUEGOS[juegoId].niveles) ? JUEGOS[juegoId].niveles[nivelNumero - 1] : { tiempo: 60, err2: 2, err3: 1 };
            notaVigesimal = (typeof calcularNotaVigesimal === 'function')
                ? calcularNotaVigesimal(defNivel, superado, aciertos, datosPartida.totalRetos || aciertos, errores, duracionSegundos, preguntaCorrecta)
                : (superado ? 18 : 8);
        }
        const escalaInfo = (typeof obtenerEscalaMINEDU === 'function')
            ? obtenerEscalaMINEDU(notaVigesimal)
            : { literal: 'A', descripcion: 'Logro Esperado' };

        // Guardar sesión en historial
        const fechaStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
        const sesion = {
            fecha: fechaStr,
            juegoId,
            minijuego: JUEGOS[juegoId] ? JUEGOS[juegoId].nombre : juegoId,
            nivel: nivelNumero,
            superado: superado ? 'SI' : 'NO',
            puntaje,
            aciertos,
            errores,
            precisionPct: Math.round((aciertos / Math.max(1, aciertos + errores)) * 100),
            duracionSeg: Math.round(duracionSegundos),
            impacto: Number(impacto.toFixed(2)),
            unidadImpacto: JUEGOS[juegoId] ? JUEGOS[juegoId].unidadImpacto : '',
            preguntaCorrecta: preguntaCorrecta === true ? 'SI' : (preguntaCorrecta === false ? 'NO' : ''),
            estrellas,
            nota: notaVigesimal,
            escala: escalaInfo.literal,
            escalaDesc: escalaInfo.descripcion
        };
        perfil.partidas.push(sesion);

        // Revisar y otorgar medallas
        const medallasGanadas = [];
        for (const med of CATALOGO_MEDALLAS) {
            if (!perfil.medallas.includes(med.id)) {
                if (this.evaluarMedalla(med.id, perfil, datosPartida, mejorCombo)) {
                    perfil.medallas.push(med.id);
                    medallasGanadas.push(med);
                }
            }
        }

        this.guardarPerfiles();

        return {
            monedasGanadas,
            estrellas,
            nuevasEstrellas,
            medallasGanadas,
            totalMonedas: perfil.monedas
        };
    }

    evaluarMedalla(medallaId, perfil, datos, mejorCombo) {
        const historial = perfil.partidas;
        switch (medallaId) {
            case 'PRIMERA_MISION':
                return this.totalNivelesSuperados(perfil) >= 1;
            case 'EXPLORADOR': {
                const jugados = new Set(historial.map(s => s.juegoId));
                return jugados.size >= 4;
            }
            case 'TRES_ESTRELLAS':
                return datos.estrellas === 3;
            case 'COMBO':
                return (mejorCombo || 0) >= 5;
            case 'PERFECTO':
                return datos.superado && datos.errores === 0;
            case 'SABIO': {
                const bien = historial.filter(s => s.preguntaCorrecta === 'SI').length;
                return bien >= 5;
            }
            case 'RECICLADOR':
                return this.nivelesSuperadosJuego('LIMPIEZA', perfil) >= 12;
            case 'GUARDIAN':
                return this.nivelesSuperadosJuego('AGUA', perfil) >= 12;
            case 'CAZAVATIOS':
                return this.nivelesSuperadosJuego('ENERGIA', perfil) >= 12;
            case 'MANO_VERDE':
                return this.nivelesSuperadosJuego('VERDE', perfil) >= 12;
            case 'CIEN_LITROS': {
                const litros = historial
                    .filter(s => s.juegoId === 'AGUA')
                    .reduce((acc, s) => acc + (s.impacto || 0), 0);
                return litros >= 100;
            }
            case 'CONSTANTE':
                return historial.length >= 20;
            case 'COLECCIONISTA':
                return this.totalEstrellasGeneral(perfil) >= 75;
            case 'ECO_HEROE':
                return this.totalNivelesSuperados(perfil) >= 48;
            default:
                return false;
        }
    }

    // Impacto social acumulado del estudiante o global
    obtenerImpacto(perfil = this.obtenerPerfil()) {
        const impacto = {
            LIMPIEZA: 0,
            AGUA: 0,
            ENERGIA: 0,
            VERDE: 0
        };
        if (!perfil) return impacto;
        for (const p of perfil.partidas) {
            if (impacto[p.juegoId] !== undefined) {
                impacto[p.juegoId] += (p.impacto || 0);
            }
        }
        return {
            LIMPIEZA: Number(impacto.LIMPIEZA.toFixed(2)),
            AGUA: Number(impacto.AGUA.toFixed(1)),
            ENERGIA: Number(impacto.ENERGIA.toFixed(2)),
            VERDE: Number(impacto.VERDE.toFixed(1))
        };
    }

    // Ranking de alumnos por grado y sección
    obtenerRanking(gradoFiltro = null, seccionFiltro = null) {
        const perfilActivo = this.obtenerPerfil();
        const lista = [];

        for (const k in this.perfiles) {
            const p = this.perfiles[k];
            if (gradoFiltro && p.grado !== parseInt(gradoFiltro, 10)) continue;
            if (seccionFiltro && p.seccion !== seccionFiltro.toUpperCase()) continue;

            const estrellasTotales = this.totalEstrellasGeneral(p);
            // Puntaje ranking: suma de mejores puntajes de cada nivel
            const mejoresPuntajes = {};
            for (const partida of (p.partidas || [])) {
                const key = `${partida.juegoId}_${partida.nivel}`;
                if (!mejoresPuntajes[key] || partida.puntaje > mejoresPuntajes[key]) {
                    mejoresPuntajes[key] = partida.puntaje;
                }
            }
            const puntajeTotal = Object.values(mejoresPuntajes).reduce((a, b) => a + b, 0);

            lista.push({
                nombre: p.nombre,
                grado: p.grado,
                seccion: p.seccion,
                estrellas: estrellasTotales,
                puntaje: puntajeTotal,
                medallas: (p.medallas || []).length,
                monedas: p.monedas || 0,
                polo: p.polo || 0,
                accesorio: p.accesorio || 'NINGUNO',
                esUsuarioActual: perfilActivo && p.nombre === perfilActivo.nombre && p.grado === perfilActivo.grado && p.seccion === perfilActivo.seccion
            });
        }

        // Si la lista de la clase tiene pocos registros, incorporar compañeros de aula de referencia
        const g = gradoFiltro ? parseInt(gradoFiltro, 10) : (perfilActivo ? perfilActivo.grado : 5);
        const s = seccionFiltro ? seccionFiltro.toUpperCase() : (perfilActivo ? perfilActivo.seccion : 'A');

        const COMPANEROS_BASE = [
            { nombre: 'Camila Huamán', estrellas: 28, puntaje: 3120, medallas: 5 },
            { nombre: 'Mateo Quispe', estrellas: 24, puntaje: 2680, medallas: 4 },
            { nombre: 'Luciana Flores', estrellas: 21, puntaje: 2350, medallas: 4 },
            { nombre: 'Diego Mendoza', estrellas: 17, puntaje: 1940, medallas: 3 },
            { nombre: 'Valeria Ramos', estrellas: 14, puntaje: 1560, medallas: 2 },
            { nombre: 'Sebastián Rojas', estrellas: 11, puntaje: 1210, medallas: 2 },
            { nombre: 'Andrea Gutiérrez', estrellas: 8, puntaje: 920, medallas: 1 },
            { nombre: 'Joaquín Palomino', estrellas: 5, puntaje: 610, medallas: 1 }
        ];

        COMPANEROS_BASE.forEach(comp => {
            const yaExiste = lista.some(item => item.nombre.toLowerCase() === comp.nombre.toLowerCase());
            if (!yaExiste) {
                lista.push({
                    nombre: comp.nombre,
                    grado: g,
                    seccion: s,
                    estrellas: comp.estrellas,
                    puntaje: comp.puntaje,
                    medallas: comp.medallas,
                    monedas: Math.floor(comp.puntaje / 10),
                    polo: 0,
                    accesorio: 'NINGUNO',
                    esUsuarioActual: false
                });
            }
        });

        // Orden: Estrellas descendente, luego puntaje descendente
        lista.sort((a, b) => {
            if (b.estrellas !== a.estrellas) return b.estrellas - a.estrellas;
            return b.puntaje - a.puntaje;
        });

        return lista;
    }

    // Guardar calificación manual (1 al 20) asignada por el docente
    guardarCalificacionDocente(claveEstudiante, nota, observacion = '') {
        const perfil = this.perfiles[claveEstudiante];
        if (!perfil) return false;
        const notaNum = Math.max(1, Math.min(20, Math.round(Number(nota) || 1)));
        perfil.calificacionDocente = notaNum;
        perfil.observacionDocente = (observacion || '').trim();
        perfil.fechaCalificacionDocente = new Date().toISOString().slice(0, 10);
        this.guardarPerfiles();
        return true;
    }

    // Obtener calificación integral del estudiante (oficial del docente o promedio del juego)
    obtenerCalificacionEstudiante(perfil) {
        if (!perfil) {
            const esc = (typeof obtenerEscalaMINEDU === 'function') ? obtenerEscalaMINEDU(14) : { literal: 'A', descripcion: 'Logro Esperado', color: '#2563EB', bg: '#DBEAFE', borde: '#93C5FD' };
            return { nota: 14, escala: esc, esDocente: false, observacion: '' };
        }
        if (typeof perfil.calificacionDocente === 'number' && perfil.calificacionDocente >= 1 && perfil.calificacionDocente <= 20) {
            const esc = (typeof obtenerEscalaMINEDU === 'function') ? obtenerEscalaMINEDU(perfil.calificacionDocente) : { literal: 'A', descripcion: 'Logro Esperado' };
            return {
                nota: perfil.calificacionDocente,
                escala: esc,
                esDocente: true,
                observacion: perfil.observacionDocente || ''
            };
        }
        const partidasConNota = (perfil.partidas || []).filter(p => typeof p.nota === 'number');
        if (partidasConNota.length > 0) {
            const sum = partidasConNota.reduce((a, b) => a + b.nota, 0);
            const prom = Math.round((sum / partidasConNota.length) * 10) / 10;
            const esc = (typeof obtenerEscalaMINEDU === 'function') ? obtenerEscalaMINEDU(Math.round(prom)) : { literal: 'A', descripcion: 'Logro Esperado' };
            return {
                nota: prom,
                escala: esc,
                esDocente: false,
                observacion: ''
            };
        }
        // Estimación a partir de estrellas obtenidas
        const totEst = this.totalEstrellasGeneral(perfil);
        const totNiv = this.totalNivelesSuperados(perfil);
        let estimado = 14;
        if (totNiv > 0) {
            estimado = Math.min(20, Math.round(12 + (totEst / (totNiv * 3)) * 8));
        }
        const esc = (typeof obtenerEscalaMINEDU === 'function') ? obtenerEscalaMINEDU(estimado) : { literal: 'A', descripcion: 'Logro Esperado' };
        return {
            nota: estimado,
            escala: esc,
            esDocente: false,
            observacion: ''
        };
    }

    // Métricas y reporte pedagógico para el portal docente
    obtenerReporteDocente(gradoFiltro = null, seccionFiltro = null, busqueda = '') {
        const alumnos = [];
        let totalLitrosAgua = 0;
        let totalResiduos = 0;
        let totalKwhEnergia = 0;
        let totalAreaVerde = 0;
        let totalEstrellasColegio = 0;
        let totalNivelesCompletados = 0;

        const term = (busqueda || '').toLowerCase().trim();

        for (const k in this.perfiles) {
            const p = this.perfiles[k];
            const dni = p.dni || p.codigo || 'S/DNI';
            const nombre = p.nombre || 'Alumno';
            const grado = p.grado || 1;
            const seccion = p.seccion || 'A';

            if (gradoFiltro && grado !== parseInt(gradoFiltro, 10)) continue;
            if (seccionFiltro && seccion !== seccionFiltro.toUpperCase()) continue;
            if (term) {
                const coincideDni = dni.toLowerCase().includes(term);
                const coincideNombre = nombre.toLowerCase().includes(term);
                if (!coincideDni && !coincideNombre) continue;
            }

            const estrellasLimpieza = (p.estrellas.LIMPIEZA || []).reduce((a, b) => a + b, 0);
            const estrellasAgua = (p.estrellas.AGUA || []).reduce((a, b) => a + b, 0);
            const estrellasEnergia = (p.estrellas.ENERGIA || []).reduce((a, b) => a + b, 0);
            const estrellasVerde = (p.estrellas.VERDE || []).reduce((a, b) => a + b, 0);

            const nivelesLimpieza = (p.estrellas.LIMPIEZA || []).filter(s => s > 0).length;
            const nivelesAgua = (p.estrellas.AGUA || []).filter(s => s > 0).length;
            const nivelesEnergia = (p.estrellas.ENERGIA || []).filter(s => s > 0).length;
            const nivelesVerde = (p.estrellas.VERDE || []).filter(s => s > 0).length;

            const totalEstrellas = estrellasLimpieza + estrellasAgua + estrellasEnergia + estrellasVerde;
            const totalNiveles = nivelesLimpieza + nivelesAgua + nivelesEnergia + nivelesVerde;
            const avancePct = Math.min(100, Math.round((totalNiveles / 48) * 100));

            const impacto = this.obtenerImpacto(p);
            totalLitrosAgua += impacto.AGUA;
            totalResiduos += impacto.LIMPIEZA;
            totalKwhEnergia += impacto.ENERGIA;
            totalAreaVerde += impacto.VERDE;
            totalEstrellasColegio += totalEstrellas;
            totalNivelesCompletados += totalNiveles;

            const preguntasAcertadas = (p.partidas || []).filter(s => s.preguntaCorrecta === true).length;
            const calif = this.obtenerCalificacionEstudiante(p);

            alumnos.push({
                clave: k,
                dni,
                codigo: dni,
                nombre,
                grado,
                seccion,
                polo: p.polo || 0,
                accesorio: p.accesorio || 'NINGUNO',
                totalEstrellas,
                totalNiveles,
                avancePct,
                estrellasLimpieza,
                nivelesLimpieza,
                estrellasAgua,
                nivelesAgua,
                estrellasEnergia,
                nivelesEnergia,
                estrellasVerde,
                nivelesVerde,
                medallas: (p.medallas || []).length,
                impacto,
                preguntasAcertadas,
                totalPartidas: (p.partidas || []).length,
                ultimaPartida: (p.partidas && p.partidas.length > 0) ? p.partidas[p.partidas.length - 1].fecha : 'Sin partidas',
                calificacion: calif.nota,
                escala: calif.escala,
                esDocente: calif.esDocente,
                calificacionDocente: p.calificacionDocente || null,
                observacionDocente: p.observacionDocente || ''
            });
        }

        // Ordenar por total de estrellas descendente
        alumnos.sort((a, b) => {
            if (b.totalEstrellas !== a.totalEstrellas) return b.totalEstrellas - a.totalEstrellas;
            return b.avancePct - a.avancePct;
        });

        const sumaCalificaciones = alumnos.reduce((acc, a) => acc + (Number(a.calificacion) || 14), 0);
        const promedioNotas = alumnos.length > 0 ? (Math.round((sumaCalificaciones / alumnos.length) * 10) / 10) : 0;
        const escalaPromedio = (typeof obtenerEscalaMINEDU === 'function') ? obtenerEscalaMINEDU(Math.round(promedioNotas)) : { literal: 'A', descripcion: 'Logro Esperado' };

        return {
            alumnos,
            metricas: {
                totalAlumnos: alumnos.length,
                totalEstrellas: totalEstrellasColegio,
                totalLitrosAgua: Number(totalLitrosAgua.toFixed(1)),
                totalResiduos: Number(totalResiduos.toFixed(1)),
                totalKwhEnergia: Number(totalKwhEnergia.toFixed(2)),
                totalAreaVerde: Number(totalAreaVerde.toFixed(1)),
                promedioAvance: alumnos.length > 0 ? Math.round(alumnos.reduce((acc, a) => acc + a.avancePct, 0) / alumnos.length) : 0,
                promedioCalificacion: promedioNotas,
                escalaPromedio: escalaPromedio
            }
        };
    }

    // Exportar informe pedagógico docente con formato formal e institucional para Microsoft Excel (.xls)
    exportarExcel() {
        const escapeXml = (unsafe) => {
            if (unsafe === undefined || unsafe === null) return '';
            return String(unsafe)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&apos;');
        };

        const formatearFecha = (fStr) => {
            if (!fStr) return '-';
            try {
                const f = new Date(String(fStr).replace(' ', 'T'));
                if (isNaN(f.getTime())) return String(fStr);
                const d = String(f.getDate()).padStart(2, '0');
                const m = String(f.getMonth() + 1).padStart(2, '0');
                const y = f.getFullYear();
                const hh = String(f.getHours()).padStart(2, '0');
                const mm = String(f.getMinutes()).padStart(2, '0');
                return `${d}/${m}/${y} ${hh}:${mm}`;
            } catch (e) {
                return String(fStr);
            }
        };

        let totalPartidas = 0;
        let sumaNotas = 0;
        let sumaPuntaje = 0;
        let sumaAciertos = 0;
        let sumaErrores = 0;
        let aguaAhorrada = 0;
        let residuosReciclados = 0;
        let energiaAhorrada = 0;
        let areaVerde = 0;
        const filasPartidas = [];

        for (const k in this.perfiles) {
            const p = this.perfiles[k];
            for (const s of (p.partidas || [])) {
                totalPartidas++;
                const notaPartida = Number(s.nota) || (s.superado === 'SI' || s.superado === true ? 18 : 8);
                sumaNotas += notaPartida;
                sumaPuntaje += (Number(s.puntaje) || 0);
                sumaAciertos += (Number(s.aciertos) || 0);
                sumaErrores += (Number(s.errores) || 0);

                const impactoVal = Number(s.impacto) || 0;
                if (s.juegoId === 'AGUA') aguaAhorrada += impactoVal;
                else if (s.juegoId === 'LIMPIEZA') residuosReciclados += impactoVal;
                else if (s.juegoId === 'ENERGIA') energiaAhorrada += impactoVal;
                else if (s.juegoId === 'VERDE') areaVerde += impactoVal;

                const superado = (s.superado === 'SI' || s.superado === true);
                const pregunta = (s.preguntaCorrecta === true || s.preguntaCorrecta === 'SI')
                    ? 'Acierto'
                    : ((s.preguntaCorrecta === false || s.preguntaCorrecta === 'NO') ? 'Requiere refuerzo' : 'No evaluado');

                let escalaLiteral = s.escala;
                let escalaDesc = s.escalaDesc;
                if (!escalaLiteral) {
                    const esc = (typeof obtenerEscalaMINEDU === 'function') ? obtenerEscalaMINEDU(notaPartida) : { literal: 'A', descripcion: 'Logro Esperado' };
                    escalaLiteral = esc.literal;
                    escalaDesc = esc.descripcion;
                }

                const estrellasVal = Math.max(0, Math.min(3, Number(s.estrellas) || 0));
                const criteriosLogrados = `${estrellasVal} de 3`;

                filasPartidas.push({
                    dni: p.dni || p.codigo || 'S/DNI',
                    nombre: p.nombre || 'Estudiante',
                    grado: p.grado ? `${p.grado}° Primaria` : '-',
                    seccion: p.seccion || '-',
                    fecha: formatearFecha(s.fecha),
                    minijuego: s.minijuego || s.juegoId || '-',
                    nivel: `Nivel ${s.nivel || 1}`,
                    condicion: superado ? 'Aprobado' : 'En proceso',
                    puntaje: Number(s.puntaje) || 0,
                    criteriosLogrados,
                    nota: notaPartida,
                    escalaMINEDU: `${escalaLiteral} - ${escalaDesc}`,
                    precision: s.precisionPct !== undefined ? `${s.precisionPct}%` : '100%',
                    duracion: `${Math.floor((s.duracionSeg || 0) / 60)}:${String((s.duracionSeg || 0) % 60).padStart(2, '0')} min`,
                    aciertos: Number(s.aciertos) || 0,
                    errores: Number(s.errores) || 0,
                    impacto: `${impactoVal.toFixed(2)} ${s.unidadImpacto || ''}`.trim(),
                    pregunta,
                    califDocente: p.calificacionDocente ? `${p.calificacionDocente} / 20` : 'Sin calificar',
                    obsDocente: p.observacionDocente || 'Sin observaciones registradas'
                });
            }
        }

        const totalAlumnos = Object.keys(this.perfiles).length;
        const promedioNotas = totalPartidas > 0 ? (sumaNotas / totalPartidas).toFixed(1) : '0.0';
        const promedioPuntaje = totalPartidas > 0 ? Math.round(sumaPuntaje / totalPartidas) : 0;
        const fechaActual = formatearFecha(new Date().toISOString());

        let filasHtml = '';
        filasPartidas.forEach((f, idx) => {
            const claseFila = idx % 2 === 0 ? 'fila-par' : 'fila-impar';

            filasHtml += `
            <tr class="${claseFila}">
                <td class="celda txt-centro mso-texto" style="border: 1px solid #718096;">${escapeXml(f.dni)}</td>
                <td class="celda txt-izq celda-nombre" style="border: 1px solid #718096;">${escapeXml(f.nombre)}</td>
                <td class="celda txt-centro" style="border: 1px solid #718096;">${escapeXml(f.grado)}</td>
                <td class="celda txt-centro" style="border: 1px solid #718096;">${escapeXml(f.seccion)}</td>
                <td class="celda txt-centro" style="border: 1px solid #718096;">${escapeXml(f.fecha)}</td>
                <td class="celda txt-izq" style="border: 1px solid #718096;">${escapeXml(f.minijuego)}</td>
                <td class="celda txt-centro" style="border: 1px solid #718096;">${escapeXml(f.nivel)}</td>
                <td class="celda txt-centro" style="border: 1px solid #718096;">${escapeXml(f.condicion)}</td>
                <td class="celda txt-der mso-numero" style="border: 1px solid #718096;">${f.puntaje}</td>
                <td class="celda txt-centro" style="border: 1px solid #718096;">${escapeXml(f.criteriosLogrados)}</td>
                <td class="celda txt-centro celda-nota" style="border: 1px solid #718096;">${f.nota}</td>
                <td class="celda txt-izq" style="border: 1px solid #718096;">${escapeXml(f.escalaMINEDU)}</td>
                <td class="celda txt-der" style="border: 1px solid #718096;">${escapeXml(f.precision)}</td>
                <td class="celda txt-centro" style="border: 1px solid #718096;">${escapeXml(f.duracion)}</td>
                <td class="celda txt-der mso-numero" style="border: 1px solid #718096;">${f.aciertos}</td>
                <td class="celda txt-der mso-numero" style="border: 1px solid #718096;">${f.errores}</td>
                <td class="celda txt-izq" style="border: 1px solid #718096;">${escapeXml(f.impacto)}</td>
                <td class="celda txt-centro" style="border: 1px solid #718096;">${escapeXml(f.pregunta)}</td>
                <td class="celda txt-centro" style="border: 1px solid #718096;">${escapeXml(f.califDocente)}</td>
                <td class="celda txt-izq celda-obs" style="border: 1px solid #718096;">${escapeXml(f.obsDocente)}</td>
            </tr>`;
        });

        const escalaPromedio = promedioNotas >= 17 ? 'AD - Logro Destacado' : (promedioNotas >= 14 ? 'A - Logro Esperado' : (promedioNotas >= 11 ? 'B - En Proceso' : 'C - En Inicio'));

        const htmlCompleto = `
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
    <!--[if gte mso 9]>
    <xml>
        <x:ExcelWorkbook>
            <x:ExcelWorksheets>
                <x:ExcelWorksheet>
                    <x:Name>Informe Pedagógico Institucional</x:Name>
                    <x:WorksheetOptions>
                        <x:DisplayGridlines/>
                        <x:Print>
                            <x:ValidPrinterInfo/>
                            <x:Gridlines/>
                        </x:Print>
                    </x:WorksheetOptions>
                </x:ExcelWorksheet>
            </x:ExcelWorksheets>
        </x:ExcelWorkbook>
    </xml>
    <![endif]-->
    <style>
        body, table, td, th {
            font-family: 'Calibri', 'Segoe UI', Arial, sans-serif;
            font-size: 10pt;
            color: #1E293B;
        }
        table {
            border-collapse: collapse;
            border: 1px solid #718096;
            width: 100%;
        }
        th, td {
            border: 1px solid #718096;
            mso-border-alt: solid #718096 .5pt;
        }
        .banner-nacional {
            background-color: #0F2942;
            color: #FFFFFF;
            font-size: 12pt;
            font-weight: bold;
            text-align: center;
            height: 34px;
            vertical-align: middle;
            border: 1px solid #0F2942;
            letter-spacing: 0.5px;
        }
        .banner-titulo {
            background-color: #1E3A5F;
            color: #FFFFFF;
            font-size: 11pt;
            font-weight: bold;
            text-align: center;
            height: 30px;
            vertical-align: middle;
            border: 1px solid #1E3A5F;
        }
        .banner-sub {
            background-color: #F1F5F9;
            color: #334155;
            font-size: 9.5pt;
            font-weight: 600;
            text-align: center;
            height: 24px;
            vertical-align: middle;
            border: 1px solid #718096;
        }
        .meta-etiqueta {
            background-color: #F8FAFC;
            color: #475569;
            font-weight: 600;
            font-size: 9pt;
            border: 1px solid #718096;
            padding: 5px 8px;
            text-align: left;
            vertical-align: middle;
        }
        .meta-valor {
            background-color: #FFFFFF;
            color: #0F172A;
            font-weight: normal;
            font-size: 9.5pt;
            border: 1px solid #718096;
            padding: 5px 8px;
            text-align: left;
            vertical-align: middle;
        }
        .meta-valor-destacado {
            background-color: #FFFFFF;
            color: #0F2942;
            font-weight: bold;
            font-size: 9.5pt;
            border: 1px solid #718096;
            padding: 5px 8px;
            text-align: left;
            vertical-align: middle;
        }
        th.col-header {
            background-color: #1E3A5F;
            color: #FFFFFF;
            font-weight: bold;
            font-size: 9pt;
            text-align: center;
            vertical-align: middle;
            border: 1px solid #0F2942;
            height: 32px;
            padding: 6px 4px;
        }
        td.celda {
            border: 1px solid #718096;
            padding: 5px 6px;
            vertical-align: middle;
            font-size: 9pt;
            color: #1E293B;
        }
        .celda-nombre {
            font-weight: 600;
            color: #0F172A;
        }
        .celda-nota {
            font-weight: bold;
            color: #0F2942;
        }
        .celda-obs {
            color: #475569;
            font-size: 8.5pt;
        }
        .fila-par { background-color: #FFFFFF; }
        .fila-impar { background-color: #F8FAFC; }
        .fila-total {
            background-color: #F1F5F9;
            color: #0F172A;
            font-weight: bold;
            font-size: 9.5pt;
            border-top: 2px solid #0F2942;
            border-bottom: 3px double #0F2942;
            height: 30px;
        }
        .txt-centro { text-align: center; }
        .txt-izq { text-align: left; }
        .txt-der { text-align: right; }
        .mso-texto { mso-number-format: "\\@"; }
        .mso-numero { mso-number-format: "\\#\\,\\#\\#0"; }
    </style>
</head>
<body>
    <table border="1" bordercolor="#718096" cellpadding="5" cellspacing="0" style="border-collapse: collapse; border: 1px solid #718096;">
        <colgroup>
            <col width="105"> <!-- DNI -->
            <col width="210"> <!-- Estudiante -->
            <col width="90">  <!-- Grado -->
            <col width="70">  <!-- Sección -->
            <col width="130"> <!-- Fecha y Hora -->
            <col width="165"> <!-- Actividad Pedagógica -->
            <col width="75">  <!-- Nivel -->
            <col width="90">  <!-- Condición -->
            <col width="85">  <!-- Puntaje -->
            <col width="105"> <!-- Criterios Logrados -->
            <col width="80">  <!-- Nota (0-20) -->
            <col width="170"> <!-- Escala MINEDU -->
            <col width="80">  <!-- Precisión -->
            <col width="85">  <!-- Duración -->
            <col width="70">  <!-- Aciertos -->
            <col width="70">  <!-- Errores -->
            <col width="220"> <!-- Impacto Ambiental -->
            <col width="125"> <!-- Evaluación Teórica -->
            <col width="115"> <!-- Calif. Docente -->
            <col width="280"> <!-- Observación Pedagógica -->
        </colgroup>
        <thead>
            <tr>
                <th colspan="20" class="banner-nacional" style="border: 1px solid #0F2942;">REPÚBLICA DEL PERÚ • MINISTERIO DE EDUCACIÓN • DIRECCIÓN REGIONAL DE EDUCACIÓN DE ICA</th>
            </tr>
            <tr>
                <th colspan="20" class="banner-titulo" style="border: 1px solid #1E3A5F;">REGISTRO OFICIAL DE EVALUACIÓN PEDAGÓGICA Y MONITOREO DE DESEMPEÑO AMBIENTAL</th>
            </tr>
            <tr>
                <th colspan="20" class="banner-sub" style="border: 1px solid #718096;">Proyecto Curricular de Educación Ambiental Escolar • Operación EcoRescate (Nivel Primaria)</th>
            </tr>
            <tr>
                <td colspan="3" class="meta-etiqueta" style="border: 1px solid #718096;">Fecha de Emisión:</td>
                <td colspan="4" class="meta-valor" style="border: 1px solid #718096;">${escapeXml(fechaActual)}</td>
                <td colspan="3" class="meta-etiqueta" style="border: 1px solid #718096;">Estudiantes Registrados:</td>
                <td colspan="3" class="meta-valor" style="border: 1px solid #718096;">${totalAlumnos} alumnos</td>
                <td colspan="3" class="meta-etiqueta" style="border: 1px solid #718096;">Actividades Evaluadas:</td>
                <td colspan="4" class="meta-valor" style="border: 1px solid #718096;">${totalPartidas} registros</td>
            </tr>
            <tr>
                <td colspan="3" class="meta-etiqueta" style="border: 1px solid #718096;">Promedio General del Salón:</td>
                <td colspan="4" class="meta-valor-destacado" style="border: 1px solid #718096;">${promedioNotas} / 20 (${escalaPromedio})</td>
                <td colspan="3" class="meta-etiqueta" style="border: 1px solid #718096;">Puntaje Promedio:</td>
                <td colspan="3" class="meta-valor" style="border: 1px solid #718096;">${promedioPuntaje.toLocaleString()} pts</td>
                <td colspan="3" class="meta-etiqueta" style="border: 1px solid #718096;">Consolidado Ecológico:</td>
                <td colspan="4" class="meta-valor" style="font-size: 9pt; border: 1px solid #718096;">${residuosReciclados.toFixed(1)} kg reciclados | ${aguaAhorrada.toFixed(1)} L agua | ${energiaAhorrada.toFixed(1)} kWh</td>
            </tr>
            <tr>
                <th class="col-header" style="border: 1px solid #0F2942;">DNI / Código</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Apellidos y Nombres</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Grado</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Sección</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Fecha y Hora</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Actividad Ambiental</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Nivel</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Condición</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Puntaje</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Criterios Logrados</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Nota (0-20)</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Nivel de Logro (MINEDU)</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Precisión</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Duración</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Aciertos</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Errores</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Impacto Ambiental Cuantificado</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Evaluación Teórica</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Calif. Docente</th>
                <th class="col-header" style="border: 1px solid #0F2942;">Observación Pedagógica del Docente</th>
            </tr>
        </thead>
        <tbody>
            ${filasHtml}
        </tbody>
        <tfoot>
            <tr class="fila-total">
                <td class="celda txt-centro" colspan="4" style="border: 1px solid #718096;">CONSOLIDADO GENERAL:</td>
                <td class="celda txt-centro" colspan="4" style="border: 1px solid #718096;">${totalPartidas} registros evaluados</td>
                <td class="celda txt-der mso-numero" style="border: 1px solid #718096;">${promedioPuntaje}</td>
                <td class="celda txt-centro" style="border: 1px solid #718096;">-</td>
                <td class="celda txt-centro celda-nota" style="border: 1px solid #718096;">${promedioNotas}</td>
                <td class="celda txt-centro" style="border: 1px solid #718096;">${promedioNotas >= 17 ? 'AD' : (promedioNotas >= 14 ? 'A' : (promedioNotas >= 11 ? 'B' : 'C'))}</td>
                <td class="celda txt-der" style="border: 1px solid #718096;">${totalPartidas > 0 ? Math.round((sumaAciertos / Math.max(1, sumaAciertos + sumaErrores)) * 100) : 0}%</td>
                <td class="celda txt-centro" style="border: 1px solid #718096;">-</td>
                <td class="celda txt-der mso-numero" style="border: 1px solid #718096;">${sumaAciertos}</td>
                <td class="celda txt-der mso-numero" style="border: 1px solid #718096;">${sumaErrores}</td>
                <td class="celda txt-izq" colspan="4" style="border: 1px solid #718096;">Registro de preservación ambiental en Ica</td>
            </tr>
        </tfoot>
    </table>
</body>
</html>`;

        const blob = new Blob(['\uFEFF' + htmlCompleto], { type: 'application/vnd.ms-excel;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ecorescate_registro_pedagogico_${new Date().toISOString().slice(0, 10)}.xls`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // Exportar datos planos docentes a CSV con encabezados formales e institucionales
    exportarCSV() {
        const CABECERA = [
            'DNI / Codigo',
            'Apellidos y Nombres',
            'Grado',
            'Seccion',
            'Fecha y Hora',
            'Actividad Pedagogica',
            'Nivel',
            'Condicion',
            'Puntaje (pts)',
            'Criterios Logrados (0 a 3)',
            'Nota Vigesimal (0 al 20)',
            'Nivel de Logro (MINEDU)',
            'Precision (%)',
            'Duracion (seg)',
            'Aciertos',
            'Errores',
            'Impacto Cuantificado',
            'Unidad de Impacto',
            'Evaluacion Teorica',
            'Calificacion Docente',
            'Observacion Pedagogica'
        ].join(';');

        const formatearFecha = (fStr) => {
            if (!fStr) return '-';
            try {
                const f = new Date(String(fStr).replace(' ', 'T'));
                if (isNaN(f.getTime())) return String(fStr);
                const d = String(f.getDate()).padStart(2, '0');
                const m = String(f.getMonth() + 1).padStart(2, '0');
                const y = f.getFullYear();
                const hh = String(f.getHours()).padStart(2, '0');
                const mm = String(f.getMinutes()).padStart(2, '0');
                return `${d}/${m}/${y} ${hh}:${mm}`;
            } catch (e) {
                return String(fStr);
            }
        };

        const filas = [CABECERA];

        for (const k in this.perfiles) {
            const p = this.perfiles[k];
            for (const s of (p.partidas || [])) {
                const notaPartida = Number(s.nota) || (s.superado === 'SI' || s.superado === true ? 18 : 8);
                const escalaPartida = s.escala || ((typeof obtenerEscalaMINEDU === 'function') ? obtenerEscalaMINEDU(notaPartida).literal : 'A');
                const superado = (s.superado === 'SI' || s.superado === true) ? 'Aprobado' : 'En proceso';
                const pregunta = (s.preguntaCorrecta === true || s.preguntaCorrecta === 'SI')
                    ? 'Acierto'
                    : ((s.preguntaCorrecta === false || s.preguntaCorrecta === 'NO') ? 'Requiere refuerzo' : 'No evaluado');

                const obsLimpia = (p.observacionDocente || '').replace(/"/g, '""');
                const estrellasVal = Math.max(0, Math.min(3, Number(s.estrellas) || 0));

                const campos = [
                    p.dni || p.codigo || 'S/DNI',
                    `"${(p.nombre || '').replace(/"/g, '""')}"`,
                    p.grado || '-',
                    p.seccion || '-',
                    formatearFecha(s.fecha),
                    `"${(s.minijuego || s.juegoId || '').replace(/"/g, '""')}"`,
                    s.nivel || 1,
                    superado,
                    s.puntaje || 0,
                    `"${estrellasVal} de 3"`,
                    notaPartida,
                    escalaPartida,
                    s.precisionPct !== undefined ? `${s.precisionPct}%` : '100%',
                    s.duracionSeg || 0,
                    s.aciertos || 0,
                    s.errores || 0,
                    String(s.impacto || 0).replace('.', ','),
                    `"${(s.unidadImpacto || '').replace(/"/g, '""')}"`,
                    pregunta,
                    p.calificacionDocente ? `${p.calificacionDocente} / 20` : 'Sin calificar',
                    `"${obsLimpia}"`
                ];
                filas.push(campos.join(';'));
            }
        }

        const contenido = '\uFEFF' + filas.join('\r\n');
        const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ecorescate_registro_docente_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
}

// Instancia global
window.storageEco = new GestorAlmacenamiento();

