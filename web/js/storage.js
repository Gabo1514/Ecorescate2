/**
 * Operación EcoRescate - Gestor de Almacenamiento Local (localStorage)
 * Maneja perfiles de alumnos, desbloqueo de niveles, estrellas, EcoMonedas,
 * 14 medallas, historial de partidas y exportación a CSV.
 */
class GestorAlmacenamiento {
    constructor() {
        this.CLAVE_PERFILES = 'ecorescate_perfiles_v1';
        this.CLAVE_ACTIVO = 'ecorescate_estudiante_activo_v1';
        this.perfiles = this.usaDocenteLocal() ? this.cargarPerfiles() : {};
        if (this.usaDocenteLocal()) this.archivarDatosReferencia();
        this.estudianteActivo = this.cargarEstudianteActivo();
        this.sesionDocente = null;
        this.alumnosNube = {};
        this.alumnoNube = null;
        window.addEventListener('online', () => this.sincronizarAlumno());
        window.addEventListener('beforeunload', event => {
            if (!this.alumnoNube?.pendiente) return;
            event.preventDefault();
            event.returnValue = '';
        });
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
        if (this.alumnoNube) {
            const alumno = this.alumnoNube;
            const perfil = this.perfiles[alumno.clave];
            const { monedas, accesorio, polo, polosComprados, comprados, estrellas, medallas, partidas } = perfil;
            alumno.pendiente = JSON.stringify({ monedas, accesorio, polo, polosComprados, comprados, estrellas, medallas, partidas });
            return this.sincronizarAlumno();
        }
        if (!this.usaDocenteLocal()) return;
        try {
            localStorage.setItem(this.CLAVE_PERFILES, JSON.stringify(this.perfiles));
        } catch (e) {
            console.error('Error al guardar perfiles:', e);
        }
    }

    archivarDatosReferencia() {
        const ejemplos = {
            '74839201': 'Muy buen desempeño en el cuidado de recursos hídricos en Ica.',
            '71234567': 'Liderazgo ecológico ejemplar y excelente respuesta en biohuerto.',
            '72345678': 'Buen avance en reciclaje de residuos sólidos.',
            '73456789': 'Participa activamente en brigada escolar del agua.',
            '75678901': 'Requiere reforzar conocimientos de consumo fantasma.',
            '76789012': 'Constante y comprometido con el biohuerto escolar.',
            '77890123': 'Progreso favorable en la clasificación de residuos.',
        };
        let cambios = false;
        for (const perfil of Object.values(this.perfiles)) {
            const dni = this.identificador(perfil);
            const esEjemplo = ejemplos[dni] && perfil.observacionDocente === ejemplos[dni]
                && perfil.fechaCalificacionDocente === '2026-11-14';
            const esFantasma = !dni && perfil.nombre === 'Mateo Quispe'
                && perfil.grado === 5 && perfil.seccion === 'A';
            if ((esEjemplo || esFantasma) && !perfil.datoReferencia) {
                perfil.datoReferencia = true;
                cambios = true;
            }
        }
        if (cambios) this.guardarPerfiles();
    }

    identificador(estudiante) {
        if (typeof estudiante?.codigoNube === 'string' && /^[0-9a-f-]{36}$/.test(estudiante.codigoNube)) return estudiante.codigoNube;
        const id = String(estudiante?.dni || estudiante?.codigo || '').trim();
        return /^\d{8}$/.test(id) ? id : '';
    }

    dniParaDocente(perfil) {
        return this.esSesionDocente() && /^\d{8}$/.test(perfil?.dni || perfil?.codigo || '')
            ? perfil.dni || perfil.codigo
            : '';
    }

    perfilValido(perfil) {
        return Boolean(this.identificador(perfil) && !perfil.datoReferencia);
    }

    partidasEvaluadas(perfil) {
        return (perfil?.partidas || []).filter(p => p.finalizada !== false && !p.abandonada
            && [true, false, 'SI', 'NO'].includes(p.superado));
    }

    resultadoPregunta(partida) {
        const nivel = Number(partida.nivel);
        if (partida.preguntaCorrecta === null || partida.preguntaCorrecta === ''
            || partida.preguntaCorrecta === undefined || ![3, 6, 9, 10, 12].includes(nivel)) return null;
        if (partida.preguntaCorrecta === true || partida.preguntaCorrecta === 'SI') return true;
        if (partida.preguntaCorrecta === false || partida.preguntaCorrecta === 'NO') return false;
        return null;
    }

    fechaLima(fecha = new Date()) {
        const partes = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
        }).formatToParts(fecha);
        const p = Object.fromEntries(partes.map(({ type, value }) => [type, value]));
        return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
    }

    fechaPartidaLima(partida) {
        if (!partida.fecha) return '';
        if (partida.zonaHoraria === 'America/Lima') return partida.fecha;
        const fecha = String(partida.fecha).replace(' ', 'T');
        const conZona = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(fecha);
        const instante = new Date(conZona ? fecha : `${fecha}Z`);
        return Number.isFinite(instante.getTime()) ? this.fechaLima(instante) : '';
    }

    cargarEstudianteActivo() {
        if (!this.usaDocenteLocal()) return null;
        try {
            const raw = localStorage.getItem(this.CLAVE_ACTIVO);
            const activo = raw ? JSON.parse(raw) : null;
            const perfil = this.perfiles[this.crearClave(activo)];
            if (this.perfilValido(perfil) && !perfil.archivado) return activo;
        } catch (e) {}
        return null;
    }

    coincideIdentidadLocal(perfil, estudiante) {
        const normalizar = nombre => nombre.trim().replace(/\s+/g, ' ').normalize('NFC').toLocaleLowerCase('es-PE');
        return normalizar(perfil.nombre) === normalizar(estudiante.nombre)
            && Number(perfil.grado) === Number(estudiante.grado) && perfil.seccion === estudiante.seccion;
    }

    establecerEstudianteActivo(estudiante) {
        if (!this.usaDocenteLocal() || !this.identificador(estudiante)) return false;
        const anterior = this.buscarEstudiante(this.identificador(estudiante))?.perfil;
        if (anterior && !this.coincideIdentidadLocal(anterior, estudiante)) return false;
        if (!this.obtenerPerfil(estudiante)) return false;
        this.estudianteActivo = estudiante;
        try {
            localStorage.setItem(this.CLAVE_ACTIVO, JSON.stringify(estudiante));
        } catch (e) {}
        return true;
    }

    cerrarSesionEstudiante() {
        this.estudianteActivo = null;
        if (!this.usaDocenteLocal()) return;
        try {
            localStorage.removeItem(this.CLAVE_ACTIVO);
        } catch (e) {}
    }

    usaDocenteLocal() {
        return location.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(location.hostname);
    }

    static nubeUrl = 'https://xwyqaasdfyzjoapnvypl.supabase.co';
    static clavePublicable = 'sb_publishable_xm8H2XL28mc87GcItdQSQA_qmgI02xV';

    async solicitarNube(funcion, datos = {}, token) {
        const headers = { apikey: GestorAlmacenamiento.clavePublicable, 'Content-Type': 'application/json' };
        if (token) headers.Authorization = 'Bearer ' + token;
        const respuesta = await fetch(GestorAlmacenamiento.nubeUrl + '/rest/v1/rpc/' + funcion, {
            method: 'POST', headers, body: JSON.stringify(datos), signal: AbortSignal.timeout(10000)
        });
        const valor = await respuesta.json();
        if (!respuesta.ok) {
            if (['eco_entrar_alumno', 'eco_registrar_alumno', 'eco_docente_guardar_alumno'].includes(funcion) && valor?.code === '22023' && typeof valor.message === 'string') {
                throw new Error(valor.message);
            }
            throw new Error(valor?.code === '40001'
                ? 'El perfil cambió en otro dispositivo. Revisa el avance antes de volver a entrar.'
                : 'Supabase no pudo completar la solicitud. Revisa la conexión y vuelve a intentar.');
        }
        return valor;
    }

    perfilDesdeNube(ficha) {
        const d = ficha.progreso || {};
        const texto = (v, limite) => typeof v === 'string' ? v.slice(0, limite) : '';
        const numero = (v, limite = 100000000) => typeof v === 'number' && Number.isFinite(v) ? Math.min(limite, Math.max(0, v)) : 0;
        const lista = v => Array.isArray(v) ? v : [];
        const accesorios = new Set(CATALOGO_ACCESORIOS.map(a => a.id));
        const polos = new Set(COLORES_POLO.map(a => a.id));
        const medallas = new Set(CATALOGO_MEDALLAS.map(a => a.id));
        return {
            codigoNube: ficha.id, nombre: texto(ficha.nombre, 50), grado: ficha.grado, seccion: ficha.seccion,
            calificacionDocente: ficha.calificacionDocente, observacionDocente: texto(ficha.observacionDocente, 450),
            fechaCalificacionDocente: ficha.fechaCalificacionDocente, archivado: ficha.archivado === true,
            monedas: numero(d.monedas), accesorio: accesorios.has(d.accesorio) ? d.accesorio : 'NINGUNO',
            polo: polos.has(d.polo) ? d.polo : 0,
            polosComprados: [...new Set([0, ...lista(d.polosComprados).filter(v => polos.has(v))])],
            comprados: [...new Set(['NINGUNO', ...lista(d.comprados).filter(v => accesorios.has(v))])],
            medallas: [...new Set(lista(d.medallas).filter(v => medallas.has(v)))],
            estrellas: Object.fromEntries(Object.entries(JUEGOS).map(([id, juego]) =>
                [id, juego.niveles.map((_, i) => Math.floor(numero(d.estrellas?.[id]?.[i], 3)))])),
            partidas: lista(d.partidas).filter(p => p && Object.hasOwn(JUEGOS, p.juegoId) && Number.isInteger(p.nivel)
                && JUEGOS[p.juegoId].niveles[p.nivel - 1] && [true, false, 'SI', 'NO'].includes(p.superado)
                && p.finalizada !== false && !p.abandonada).map(p => ({
                fecha: texto(p.fecha, 40), zonaHoraria: 'America/Lima', finalizada: true, juegoId: p.juegoId,
                minijuego: JUEGOS[p.juegoId].nombre, nivel: p.nivel, superado: p.superado, puntaje: numero(p.puntaje),
                aciertos: numero(p.aciertos), errores: numero(p.errores), precisionPct: numero(p.precisionPct, 100),
                duracionSeg: numero(p.duracionSeg), impacto: numero(p.impacto), unidadImpacto: texto(p.unidadImpacto, 30),
                preguntaCorrecta: ['SI', 'NO'].includes(p.preguntaCorrecta) ? p.preguntaCorrecta : '',
                estrellas: Math.floor(numero(p.estrellas, 3)),
                nota: p.nota >= 1 && p.nota <= 20 && Number.isFinite(p.nota) ? p.nota : null, mejorRacha: numero(p.mejorRacha),
                retos: lista(p.retos).filter(r => r && typeof r.titulo === 'string').slice(0, 8).map(r =>
                    ({ titulo: texto(r.titulo, 80), meta: numero(r.meta), logrado: numero(r.logrado) })),
                preguntaDetalle: p.preguntaDetalle?.texto ? { texto: texto(p.preguntaDetalle.texto, 250),
                    marcada: texto(p.preguntaDetalle.marcada, 150), correcta: texto(p.preguntaDetalle.correcta, 150) } : null
            }))
        };
    }

    async abrirAlumnoNube(codigo, identidad) {
        const ficha = await this.solicitarNube('eco_entrar_alumno', { codigo, ...identidad });
        if (!ficha) throw new Error('El código no corresponde a un perfil activo.');
        this.activarAlumnoNube(codigo, ficha);
    }

    async registrarAlumnoNube(identidad) {
        const claveDispositivo = 'eco_acceso_dispositivo';
        let llave = localStorage.getItem(claveDispositivo);
        if (!llave) {
            llave = crypto.randomUUID();
            localStorage.setItem(claveDispositivo, llave);
        }
        const origen = new TextEncoder().encode(llave + ':' + identidad.dni);
        const hash = await crypto.subtle.digest('SHA-256', origen);
        const hex = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
        const dispositivo = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20, 32)].join('-');
        const ficha = await this.solicitarNube('eco_registrar_alumno', { ...identidad, dispositivo });
        this.activarAlumnoNube(dispositivo, ficha);
    }

    activarAlumnoNube(codigo, ficha) {
        const perfil = this.perfilDesdeNube(ficha);
        const clave = this.crearClave(perfil);
        this.cerrarSesionEstudiante();
        this.perfiles[clave] = perfil;
        this.estudianteActivo = perfil;
        this.alumnoNube = { codigo, clave, revision: ficha.revision, pendiente: null, tarea: null };
        this.estadoSincronizacion('Progreso sincronizado.');
    }

    estadoSincronizacion(texto) {
        document.getElementById('estadoSincronizacion')?.replaceChildren(texto);
    }

    sincronizarAlumno() {
        const alumno = this.alumnoNube;
        if (!alumno?.pendiente) return Promise.resolve(true);
        if (alumno.tarea) return alumno.tarea;
        alumno.tarea = this.enviarProgreso(alumno).finally(() => { alumno.tarea = null; });
        return alumno.tarea;
    }

    async enviarProgreso(alumno) {
        this.estadoSincronizacion('Guardando en Supabase…');
        try {
            while (alumno.pendiente) {
                const pendiente = alumno.pendiente;
                const ficha = await this.solicitarNube('eco_guardar_progreso', {
                    codigo: alumno.codigo, desde_revision: alumno.revision, datos: JSON.parse(pendiente)
                });
                alumno.revision = ficha.revision;
                const perfil = this.perfiles[alumno.clave];
                perfil.calificacionDocente = ficha.calificacionDocente;
                perfil.observacionDocente = ficha.observacionDocente;
                perfil.fechaCalificacionDocente = ficha.fechaCalificacionDocente;
                if (pendiente === alumno.pendiente) alumno.pendiente = null;
            }
            this.estadoSincronizacion('Progreso sincronizado.');
            return true;
        } catch (error) {
            this.estadoSincronizacion(error.message + ' Tu progreso sigue en esta pestaña.');
            return false;
        }
    }

    async salirAlumnoNube() {
        const alumno = this.alumnoNube;
        if (!alumno) return true;
        if (!await this.sincronizarAlumno()) return false;
        delete this.perfiles[alumno.clave];
        this.alumnoNube = null;
        this.cerrarSesionEstudiante();
        this.estadoSincronizacion('');
        return true;
    }

    perfilesDocente() {
        return this.usaDocenteLocal() ? this.perfiles : this.alumnosNube;
    }

    async leerAlumnosNube() {
        const token = this.sesionDocente?.token;
        const filas = await this.solicitarNube('eco_listar_alumnos', {}, token);
        if (this.sesionDocente?.token !== token) return;
        this.alumnosNube = Object.fromEntries(filas.map(f => [
            this.crearClave({ codigoNube: f.id }),
            { ...this.perfilDesdeNube(f), dni: /^\d{8}$/.test(f.dni || '') ? f.dni : '' }
        ]));
    }

    async guardarAlumnoDocente(datos) {
        if (!this.esSesionDocente() || this.usaDocenteLocal()) return false;
        await this.solicitarNube('eco_docente_guardar_alumno', datos, this.sesionDocente.token);
        return true;
    }

    async cambiarEvaluacionNube(perfil, datos) {
        try {
            const ficha = await this.solicitarNube('eco_evaluar_alumno',
                { alumno: perfil.codigoNube, ...datos }, this.sesionDocente?.token);
            Object.assign(perfil, { calificacionDocente: ficha.calificacionDocente, observacionDocente: ficha.observacionDocente,
                fechaCalificacionDocente: ficha.fechaCalificacionDocente, archivado: ficha.archivado });
            return true;
        } catch (error) {
            this.estadoSincronizacion(error.message);
            return false;
        }
    }

    async consultarDocenteSupabase(metodo, credenciales) {
        const url = GestorAlmacenamiento.nubeUrl + '/auth/v1';
        const solicitandoIngreso = metodo === 'POST';
        const cerrando = metodo === 'DELETE';
        const token = this.sesionDocente?.token;
        if (cerrando) {
            this.sesionDocente = null;
            this.alumnosNube = {};
        }
        if (!solicitandoIngreso && !token) return { disponible: true };

        const headers = { apikey: GestorAlmacenamiento.clavePublicable };
        if (token && !solicitandoIngreso) headers.Authorization = 'Bearer ' + token;
        const opcion = { method: cerrando || solicitandoIngreso ? 'POST' : 'GET', headers, signal: AbortSignal.timeout(8000) };
        let ruta = cerrando ? '/logout?scope=local' : '/user';
        if (solicitandoIngreso) {
            ruta = '/token?grant_type=password';
            headers['Content-Type'] = 'application/json';
            opcion.body = JSON.stringify({ email: credenciales.usuario, password: credenciales.clave });
        }
        try {
            const respuesta = await fetch(url + ruta, opcion);
            if (cerrando) return { disponible: true };
            if (!solicitandoIngreso && this.sesionDocente?.token !== token) return { disponible: true };
            const datos = await respuesta.json();
            const docente = solicitandoIngreso ? datos.user : datos;
            if (!respuesta.ok || docente?.app_metadata?.rol !== 'docente') {
                this.sesionDocente = null;
                return { disponible: true, mensaje: respuesta.ok ? 'Esta cuenta no tiene acceso docente.' : 'No se pudo iniciar sesión. Verifica tu correo y contraseña.' };
            }
            this.sesionDocente = { usuario: docente.email, token: solicitandoIngreso ? datos.access_token : token };
            return { disponible: true, usuario: docente.email };
        } catch {
            return { disponible: true, mensaje: 'No se pudo conectar con Supabase. Inténtalo de nuevo.' };
        }
    }

    async consultarDocente(metodo = 'GET', credenciales) {
        if (!this.usaDocenteLocal()) return this.consultarDocenteSupabase(metodo, credenciales);
        if (!/^https?:$/.test(location.protocol)) return { disponible: false };
        try {
            const respuesta = await fetch(new URL('../api/docente', location.href), {
                method: metodo,
                cache: 'no-store',
                credentials: 'same-origin',
                signal: AbortSignal.timeout(5000),
                ...(credenciales && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(credenciales) })
            });
            if (!respuesta.headers.get('Content-Type')?.includes('application/json')) return { disponible: false };
            const estado = await respuesta.json();
            this.sesionDocente = estado.usuario ? { usuario: estado.usuario } : null;
            return estado;
        } catch {
            return { disponible: false };
        }
    }

    async cerrarSesionDocente() {
        if (this.usaDocenteLocal()) this.sesionDocente = null;
        return this.consultarDocente('DELETE');
    }

    esSesionDocente() {
        return Boolean(this.sesionDocente);
    }

    crearClave(estudiante) {
        const dni = this.identificador(estudiante);
        return dni ? `cod_${dni}` : null;
    }

    buscarEstudiante(dni) {
        if (!this.usaDocenteLocal()) return null;
        const clave = this.crearClave({ dni });
        const perfil = this.perfiles[clave];
        return this.perfilValido(perfil) && !perfil.archivado ? { clave, perfil } : null;
    }

    listarAlumnosRecientes() {
        if (!this.usaDocenteLocal()) return [];
        const lista = [];
        for (const k in this.perfiles) {
            const p = this.perfiles[k];
            if (!this.perfilValido(p) || p.archivado || p.codigoNube) continue;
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
        const clave = this.crearClave(estudiante);
        if (!clave || this.perfiles[clave]?.archivado) return null;
        if (this.perfiles[clave]?.datoReferencia) {
            if (estudiante === this.estudianteActivo) return null;
            // Reservar el historial de referencia sin mezclarlo con el perfil real.
            this.perfiles[`referencia_${clave}`] = this.perfiles[clave];
            delete this.perfiles[clave];
        }
        if (!this.perfiles[clave]) {
            // Revisar si ya existía bajo la clave antigua por nombre
            const norm = (str) => (str || '').toLowerCase().trim().replace(/[^a-z0-9]/g, '_');
            const claveNombre = `${norm(estudiante.nombre)}_${estudiante.grado}_${norm(estudiante.seccion)}`;
            if (this.identificador(this.perfiles[claveNombre]) === this.identificador(estudiante)
                && !this.perfiles[claveNombre].datoReferencia && !this.perfiles[claveNombre].archivado) {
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
                        ...Object.fromEntries(Object.entries(JUEGOS).map(([id, juego]) => [id, Array(juego.niveles.length).fill(0)]))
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
        if (!perfil || datosPartida.finalizada !== true || ![true, false].includes(datosPartida.superado)) return null;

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
        if (!JUEGOS[juegoId]?.niveles[nivelNumero - 1]) return null;
        const arrEstrellas = perfil.estrellas[juegoId] ??= Array(JUEGOS[juegoId].niveles.length).fill(0);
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
        const fechaStr = this.fechaLima();
        const sesion = {
            fecha: fechaStr,
            zonaHoraria: 'America/Lima',
            finalizada: true,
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
            mejorRacha: Number(mejorCombo) || 0,
            retos: Array.isArray(datosPartida.retos) ? datosPartida.retos : [],
            preguntaDetalle: datosPartida.preguntaDetalle || null,
            estrellas,
            nota: notaVigesimal,
            escala: escalaInfo.literal,
            escalaDesc: escalaInfo.descripcion
        };
        perfil.partidas.push(sesion);

        // Revisar y otorgar medallas
        const avances = this.progresoMedallas(perfil);
        const medallasGanadas = CATALOGO_MEDALLAS.filter(({ id }) =>
            !perfil.medallas.includes(id) && avances[id].actual >= avances[id].meta);
        perfil.medallas.push(...medallasGanadas.map(({ id }) => id));

        this.guardarPerfiles();

        return {
            monedasGanadas,
            estrellas,
            nuevasEstrellas,
            medallasGanadas,
            totalMonedas: perfil.monedas
        };
    }

    progresoMedallas(perfil) {
        const historial = this.partidasEvaluadas(perfil);
        const niveles = this.totalNivelesSuperados(perfil);
        const mejor = historial.reduce((logros, partida) => {
            logros.estrellas = Math.max(logros.estrellas, Number(partida.estrellas) || 0);
            logros.racha = Math.max(logros.racha, Number(partida.mejorRacha) || 0);
            logros.perfecta ||= (partida.superado === true || partida.superado === 'SI') && partida.errores === 0;
            if (partida.juegoId === 'AGUA') logros.agua += Number(partida.impacto) || 0;
            return logros;
        }, { estrellas: 0, racha: 0, perfecta: false, agua: 0 });
        const metas = {
            PRIMERA_MISION: [niveles, 1, 'nivel'],
            EXPLORADOR: [new Set(historial.map(p => p.juegoId)).size, 4, 'misiones'],
            TRES_ESTRELLAS: [mejor.estrellas, 3, 'estrellas en un nivel'],
            COMBO: [mejor.racha, 5, 'aciertos seguidos'],
            PERFECTO: [Number(mejor.perfecta), 1, 'nivel sin errores'],
            SABIO: [historial.filter(p => this.resultadoPregunta(p) === true).length, 5, 'respuestas correctas'],
            RECICLADOR: [this.nivelesSuperadosJuego('LIMPIEZA', perfil), JUEGOS.LIMPIEZA.niveles.length, 'niveles'],
            GUARDIAN: [this.nivelesSuperadosJuego('AGUA', perfil), JUEGOS.AGUA.niveles.length, 'niveles'],
            CAZAVATIOS: [this.nivelesSuperadosJuego('ENERGIA', perfil), JUEGOS.ENERGIA.niveles.length, 'niveles'],
            MANO_VERDE: [this.nivelesSuperadosJuego('VERDE', perfil), JUEGOS.VERDE.niveles.length, 'niveles'],
            CIEN_LITROS: [mejor.agua, 100, 'L en el juego'],
            CONSTANTE: [historial.length, 20, 'partidas'],
            COLECCIONISTA: [this.totalEstrellasGeneral(perfil), 75, 'estrellas'],
            ECO_HEROE: [niveles, TOTAL_NIVELES_ECO, 'niveles']
        };
        return Object.fromEntries(Object.entries(metas).map(([id, [actual, meta, unidad]]) => [id, { actual, meta, unidad }]));
    }

    // Impacto social acumulado del estudiante o global
    obtenerImpacto(perfil = this.obtenerPerfil()) {
        const impacto = {
            LIMPIEZA: 0,
            AGUA: 0,
            ENERGIA: 0,
            VERDE: 0,
            MAREA: 0,
            POLEN: 0
        };
        if (!perfil) return impacto;
        for (const p of this.partidasEvaluadas(perfil)) {
            if (impacto[p.juegoId] !== undefined) {
                impacto[p.juegoId] += (p.impacto || 0);
            }
        }
        return {
            LIMPIEZA: Number(impacto.LIMPIEZA.toFixed(2)),
            AGUA: Number(impacto.AGUA.toFixed(1)),
            ENERGIA: Number(impacto.ENERGIA.toFixed(2)),
            VERDE: Number(impacto.VERDE.toFixed(1)),
            MAREA: impacto.MAREA,
            POLEN: impacto.POLEN
        };
    }

    // Ranking de alumnos por grado y sección
    obtenerRanking(gradoFiltro = null, seccionFiltro = null) {
        const perfilActivo = this.obtenerPerfil();
        const lista = [];
        const grado = Number(gradoFiltro || perfilActivo?.grado);
        const seccion = String(seccionFiltro || perfilActivo?.seccion || '').toUpperCase();
        if (!grado || !seccion) return lista;

        for (const k in this.perfiles) {
            const p = this.perfiles[k];
            if (!this.perfilValido(p) || p.archivado || Number(p.grado) !== grado || p.seccion !== seccion) continue;

            const estrellasTotales = this.totalEstrellasGeneral(p);
            // Puntaje ranking: suma de mejores puntajes de cada nivel
            const mejoresPuntajes = {};
            for (const partida of this.partidasEvaluadas(p)) {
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
                esUsuarioActual: p === perfilActivo
            });
        }

        // Orden: Estrellas descendente, luego puntaje descendente
        lista.sort((a, b) => {
            if (b.estrellas !== a.estrellas) return b.estrellas - a.estrellas;
            return b.puntaje - a.puntaje;
        });

        return lista;
    }

    // Guardar calificación manual (1 al 20) asignada por el docente
    async guardarCalificacionDocente(claveEstudiante, nota, observacion) {
        const perfil = this.perfilesDocente()[claveEstudiante];
        if (!this.esSesionDocente() || !this.perfilValido(perfil) || perfil.archivado) return false;
        if (nota !== null && (!Number.isInteger(nota) || nota < 1 || nota > 20)) return false;
        if (perfil.codigoNube) return this.cambiarEvaluacionNube(perfil, { nueva_nota: nota, nuevo_comentario: observacion });
        if (nota !== null) {
            perfil.calificacionDocente = nota;
            perfil.fechaCalificacionDocente = this.fechaLima().slice(0, 10);
        }
        if (typeof observacion === 'string') perfil.observacionDocente = observacion.trim().slice(0, 450);
        this.guardarPerfiles();
        return true;
    }

    // Obtener calificación integral del estudiante (oficial del docente o promedio del juego)
    obtenerCalificacionEstudiante(perfil) {
        if (Number.isInteger(perfil.calificacionDocente) && perfil.calificacionDocente >= 1 && perfil.calificacionDocente <= 20) {
            const esc = (typeof obtenerEscalaMINEDU === 'function') ? obtenerEscalaMINEDU(perfil.calificacionDocente) : { literal: 'A', descripcion: 'Logro Esperado' };
            return {
                nota: perfil.calificacionDocente,
                escala: esc,
                esDocente: true,
                observacion: perfil.observacionDocente || ''
            };
        }
        const partidasConNota = this.partidasEvaluadas(perfil).filter(p => Number.isFinite(p.nota) && p.nota >= 1 && p.nota <= 20);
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
        return { nota: null, escala: this.escalaSinNota(), esDocente: false, observacion: '' };
    }

    escalaSinNota() {
        return { literal: '—', descripcion: 'Sin evaluación', bg: '#F1F5F9', color: '#334155', borde: '#CBD5E1' };
    }

    async archivarPerfil(clave, archivado) {
        const perfil = this.perfilesDocente()[clave];
        if (!this.esSesionDocente() || !this.perfilValido(perfil)) return false;
        if (perfil.codigoNube) return this.cambiarEvaluacionNube(perfil, { nuevo_archivo: archivado });
        perfil.archivado = archivado;
        if (archivado && clave === this.crearClave(this.estudianteActivo)) this.cerrarSesionEstudiante();
        this.guardarPerfiles();
        return true;
    }

    // Métricas y reporte pedagógico para el portal docente
    obtenerReporteDocente(gradoFiltro = null, seccionFiltro = null, busqueda = '', archivados = false, soloPendientes = false) {
        const alumnos = [];
        let totalLitrosAgua = 0;
        let totalResiduos = 0;
        let totalKwhEnergia = 0;
        let totalAreaVerde = 0;
        let totalResiduosMar = 0;
        let totalRutasPolen = 0;
        let totalEstrellasColegio = 0;
        let totalNivelesCompletados = 0;

        const term = (busqueda || '').toLowerCase().trim();

        for (const [k, p] of Object.entries(this.perfilesDocente())) {
            if (!this.perfilValido(p) || Boolean(p.archivado) !== archivados) continue;
            const dni = this.dniParaDocente(p);
            const nombre = p.nombre || 'Alumno';
            const grado = p.grado || 1;
            const seccion = p.seccion || 'A';

            if (gradoFiltro && Number(grado) !== Number(gradoFiltro)) continue;
            if (seccionFiltro && seccion !== seccionFiltro.toUpperCase()) continue;
            if (term) {
                const coincideDni = dni.toLowerCase().includes(term);
                const coincideNombre = nombre.toLowerCase().includes(term);
                if (!coincideDni && !coincideNombre) continue;
            }

            const partidas = this.partidasEvaluadas(p);
            const calif = this.obtenerCalificacionEstudiante(p);
            if (soloPendientes && (partidas.length === 0 || calif.esDocente)) continue;
            const partidasPorMision = new Map();
            for (const partida of partidas) {
                partidasPorMision.set(partida.juegoId, (partidasPorMision.get(partida.juegoId) || 0) + 1);
            }
            const avanceMisiones = Object.fromEntries(Object.keys(JUEGOS).map(id => [id, {
                estrellas: this.totalEstrellasJuego(id, p), niveles: this.nivelesSuperadosJuego(id, p), partidas: partidasPorMision.get(id) || 0
            }]));
            const totalEstrellas = this.totalEstrellasGeneral(p);
            const totalNiveles = this.totalNivelesSuperados(p);
            const avancePct = Math.min(100, Math.round(totalNiveles * 100 / TOTAL_NIVELES_ECO));

            const impacto = this.obtenerImpacto(p);
            totalLitrosAgua += impacto.AGUA;
            totalResiduos += impacto.LIMPIEZA;
            totalKwhEnergia += impacto.ENERGIA;
            totalAreaVerde += impacto.VERDE;
            totalResiduosMar += impacto.MAREA;
            totalRutasPolen += impacto.POLEN;
            totalEstrellasColegio += totalEstrellas;
            totalNivelesCompletados += totalNiveles;

            const preguntasAcertadas = partidas.filter(s => this.resultadoPregunta(s) === true).length;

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
                avanceMisiones,
                estrellasLimpieza: avanceMisiones.LIMPIEZA.estrellas,
                nivelesLimpieza: avanceMisiones.LIMPIEZA.niveles,
                estrellasAgua: avanceMisiones.AGUA.estrellas,
                nivelesAgua: avanceMisiones.AGUA.niveles,
                estrellasEnergia: avanceMisiones.ENERGIA.estrellas,
                nivelesEnergia: avanceMisiones.ENERGIA.niveles,
                estrellasVerde: avanceMisiones.VERDE.estrellas,
                nivelesVerde: avanceMisiones.VERDE.niveles,
                medallas: (p.medallas || []).length,
                impacto,
                preguntasAcertadas,
                totalPartidas: partidas.length,
                ultimaPartida: partidas.length ? this.fechaPartidaLima(partidas.at(-1)) : '',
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

        const evaluados = alumnos.filter(a => a.calificacion !== null);
        const sumaCalificaciones = evaluados.reduce((acc, a) => acc + a.calificacion, 0);
        const promedioNotas = evaluados.length ? Math.round(sumaCalificaciones * 10 / evaluados.length) / 10 : null;
        const escalaPromedio = promedioNotas === null ? this.escalaSinNota() : obtenerEscalaMINEDU(Math.round(promedioNotas));

        return {
            alumnos,
            metricas: {
                totalAlumnos: alumnos.length,
                totalEvaluados: evaluados.length,
                totalEstrellas: totalEstrellasColegio,
                totalLitrosAgua: Number(totalLitrosAgua.toFixed(1)),
                totalResiduos: Number(totalResiduos.toFixed(1)),
                totalKwhEnergia: Number(totalKwhEnergia.toFixed(2)),
                totalAreaVerde: Number(totalAreaVerde.toFixed(1)),
                totalResiduosMar,
                totalRutasPolen,
                promedioAvance: alumnos.length > 0 ? Math.round(alumnos.reduce((acc, a) => acc + a.avancePct, 0) / alumnos.length) : 0,
                promedioCalificacion: promedioNotas,
                escalaPromedio: escalaPromedio
            }
        };
    }

    ordenarAlumnosReporte(alumnos) {
        const orden = new Intl.Collator('es-PE', { sensitivity: 'base' });
        return [...alumnos].sort((a, b) => a.grado - b.grado || orden.compare(a.seccion, b.seccion)
            || orden.compare(a.nombre, b.nombre) || orden.compare(a.dni, b.dni));
    }

    filasResumen(alumnos) {
        return [
            ['DNI', 'Estudiante', 'Grado', 'Sección', 'Nota /20', 'Origen', 'Logro', 'Observación',
                'Niveles', 'Estrellas', 'Medallas', 'Partidas', 'Desafíos acertados', 'Última partida (Lima)',
                'Residuos (kg)', 'Agua (L)', 'Luz (kWh)', 'Huerto (m²)', 'Residuos en Paracas', 'Rutas de polinización'],
            ...alumnos.map(a => [a.dni, a.nombre, a.grado, a.seccion, a.calificacion,
                a.esDocente ? 'Docente' : a.calificacion === null ? '' : 'Juego',
                a.calificacion === null ? '' : `${a.escala.literal} - ${a.escala.descripcion}`, a.observacionDocente,
                a.totalNiveles, a.totalEstrellas, a.medallas, a.totalPartidas, a.preguntasAcertadas, a.ultimaPartida,
                a.impacto.LIMPIEZA, a.impacto.AGUA, a.impacto.ENERGIA, a.impacto.VERDE, a.impacto.MAREA, a.impacto.POLEN])
        ];
    }

    filasPartidas(alumnos) {
        const filas = [['DNI', 'Nombre completo', 'Grado', 'Sección', 'Fecha y hora (Lima)', 'Misión', 'Nivel',
            'Resultado', 'Puntaje', 'Estrellas', 'Nota del juego', 'Nivel de logro', 'Precisión (%)', 'Duración (s)',
            'Aciertos', 'Errores', 'Impacto', 'Unidad', 'Desafío del Saber', 'Retos (logrado/meta)',
            'Pregunta', 'Respuesta elegida', 'Respuesta esperada']];
        for (const a of alumnos) {
            const partidas = this.partidasEvaluadas(this.perfilesDocente()[a.clave])
                .map(p => ({ p, fecha: this.fechaPartidaLima(p) }))
                .sort((a, b) => b.fecha.localeCompare(a.fecha));
            for (const { p, fecha } of partidas) {
                const escala = Number.isFinite(p.nota) ? obtenerEscalaMINEDU(p.nota) : null;
                const pregunta = this.resultadoPregunta(p);
                const retos = Array.isArray(p.retos) ? p.retos.map(r => `${r.titulo} ${r.logrado}/${r.meta}`).join(' · ') : '';
                filas.push([a.dni, a.nombre, a.grado, a.seccion, fecha, p.minijuego || p.juegoId, p.nivel,
                    p.superado === true || p.superado === 'SI' ? 'Superado' : 'No superado', p.puntaje, p.estrellas,
                    p.nota, escala ? `${escala.literal} - ${escala.descripcion}` : '', p.precisionPct, p.duracionSeg,
                    p.aciertos, p.errores, p.impacto, p.unidadImpacto,
                    pregunta === null ? 'Sin pregunta' : pregunta ? 'Correcta (+30)' : 'Incorrecta', retos,
                    p.preguntaDetalle?.texto, p.preguntaDetalle?.marcada, p.preguntaDetalle?.correcta]);
            }
        }
        return filas;
    }

    exportarExcel({ alumnos, metricas }) {
        if (!this.esSesionDocente()) return;
        const fecha = this.fechaLima();
        const ordenados = this.ordenarAlumnosReporte(alumnos);
        const alcance = `Corte: ${fecha} (Lima) · ${metricas.totalAlumnos} estudiantes según los filtros del panel`;
        const indicadores = [
            ['Indicador', 'Valor'], ['Alumnos en el filtro', metricas.totalAlumnos], ['Alumnos evaluados', metricas.totalEvaluados],
            ['Agua (L)', metricas.totalLitrosAgua], ['Residuos (kg)', metricas.totalResiduos], ['Energía (kWh)', metricas.totalKwhEnergia],
            ['Área verde (m²)', metricas.totalAreaVerde], ['Residuos en Paracas', metricas.totalResiduosMar],
            ['Rutas de polinización', metricas.totalRutasPolen], ['Nota promedio', metricas.promedioCalificacion],
            ['Nivel de logro del promedio', metricas.escalaPromedio.descripcion], ['Fecha de emisión (Lima)', fecha]
        ];
        const archivo = crearLibroExcel([
            { nombre: 'Indicadores', titulo: 'EcoRescate | Informe docente', subtitulo: alcance, filas: indicadores },
            { nombre: 'Alumnos', titulo: 'Resumen por estudiante', subtitulo: alcance, filas: this.filasResumen(ordenados), filtros: true },
            { nombre: 'Partidas', titulo: 'Detalle de partidas evaluadas', subtitulo: alcance, filas: this.filasPartidas(ordenados), filtros: true }
        ]);
        this.descargar(archivo, `ecorescate_reporte_docente_${fecha.slice(0, 10)}.xlsx`);
    }

    exportarResumenExcel({ alumnos }) {
        if (!this.esSesionDocente()) return;
        const fecha = this.fechaLima();
        const [anio, mes, dia] = fecha.slice(0, 10).split('-');
        const emitido = `${dia}/${mes}/${anio} · ${fecha.slice(11)} h (Lima)`;
        const detalle = `Operación EcoRescate · Educación primaria · ${alumnos.length} estudiantes · Emisión: ${emitido}`;
        const filas = this.filasResumen(this.ordenarAlumnosReporte(alumnos));
        const archivo = crearLibroExcel([
            {
                nombre: 'Evaluación',
                titulo: 'Informe de seguimiento escolar',
                subtitulo: detalle,
                filas: filas.map((fila, indice) => {
                    const evaluacion = fila.slice(0, 8);
                    if (indice > 0) {
                        evaluacion[0] ||= 'Pendiente';
                        evaluacion[4] ??= 'Sin nota';
                    }
                    return evaluacion;
                }),
                filtros: false
            },
            {
                nombre: 'Avance e impacto',
                titulo: 'Avance e impacto ambiental por estudiante',
                subtitulo: detalle,
                filas: filas.map(fila => [...fila.slice(0, 4), ...fila.slice(8)]),
                filtros: false
            }
        ]);
        this.descargar(archivo, `ecorescate_resumen_alumnos_${fecha.slice(0, 10)}.xlsx`);
    }

    exportarCSV({ alumnos }) {
        if (!this.esSesionDocente()) return;
        const campoCSV = valor => {
            if (typeof valor === 'number') return String(valor).replace('.', ',');
            const texto = String(valor ?? '');
            const seguro = /^[\s]*[=+@-]|^[\t\r\n]/.test(texto) ? `'${texto}` : texto;
            return `"${seguro.replace(/"/g, '""')}"`;
        };
        const filas = this.filasResumen(this.ordenarAlumnosReporte(alumnos)).map(fila => fila.map(campoCSV).join(';'));
        this.descargar(new Blob(['\uFEFF', filas.join('\r\n')], { type: 'text/csv;charset=utf-8' }),
            `ecorescate_resumen_docente_${this.fechaLima().slice(0, 10)}.csv`);
    }

    descargar(archivo, nombre) {
        const url = URL.createObjectURL(archivo);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = nombre;
        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
}

// Instancia global
window.storageEco = new GestorAlmacenamiento();

