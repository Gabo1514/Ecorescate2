/**
 * Operación EcoRescate - Controlador Principal de la Aplicación Web
 * Interfaz limpia, diseño humano con gráficos vectoriales SVG y sin emojis.
 */

class AppEcoRescate {
    constructor() {
        this.juegoActualId = null;
        this.instanciaJuego = null;
        this.canvas = document.getElementById('lienzoJuego');

        this.inicializarElementos();
        this.imagenAvatarTienda = new Image();
        this.imagenAvatarTienda.addEventListener('load', () => {
            if (this.modalTienda.open) this.seleccionarCategoriaTienda(this.categoriaTienda);
        });
        this.imagenAvatarTienda.src = 'assets/plaza-jugador.webp';
        this.construirTarjetasMisiones();
        this.construirListaPracticas();
        this.vincularEventos();
        this.comprobarEstudiante();
        this.abrirRuta();
        window.addEventListener('hashchange', () => this.abrirRuta());
    }

    static textoHTML(valor) {
        const entidades = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
        return String(valor ?? '').replace(/[&<>"']/g, c => entidades[c]);
    }

    abrirRuta() {
        const ruta = window.location.hash;
        const invitacion = /^#aula=([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.exec(ruta);
        if (invitacion && !window.storageEco.usaDocenteLocal()) {
            history.replaceState(history.state, '', window.location.pathname + window.location.search);
            this.invitacionAula = invitacion[1].toLowerCase();
            this.usarNombreRegistrado(true);
            document.getElementById('formAccesoAula').hidden = false;
            document.getElementById('mensajeAccesoAula').textContent = '';
            document.getElementById('instruccionAccesoEstudiante').textContent =
                '¡Ya tienes tu invitación! Completa tus datos para entrar.';
            this.abrirModalRegistro('ESTUDIANTE');
            document.getElementById('dniAulaEstudiante').focus();
            return;
        }
        if (ruta === '#tienda') this.abrirTienda();
        const juego = /^#juego-([A-Z]+)$/i.exec(ruta)?.[1].toUpperCase();
        if (juego && Object.hasOwn(JUEGOS, juego)) this.lanzarNivel(juego, 1);
    }

    perfilParaJugar() {
        const perfil = window.storageEco.obtenerPerfil();
        if (!perfil) this.abrirModalRegistro('ESTUDIANTE');
        return perfil;
    }

    // Generadores de íconos SVG reutilizables
    static svgEstrella(llena = true) {
        const color = llena ? '#EAB308' : '#CBD5E1';
        return `<svg class="icono-svg" viewBox="0 0 24 24" style="color: ${color}; width: 16px; height: 16px;">
            <polygon points="12,2 15.1,8.3 22,9.3 17,14.1 18.2,21 12,17.7 5.8,21 7,14.1 2,9.3 8.9,8.3" fill="currentColor" stroke="#2A2340" stroke-width="1.5" stroke-linejoin="round"/>
        </svg>`;
    }

    static svgCandado() {
        return `<svg class="icono-svg" viewBox="0 0 24 24" style="color: #64748B; width: 16px; height: 16px;">
            <path d="M18 8h-1V6c0-2.8-2.2-5-5-5S7 3.2 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.7 1.4-3.1 3.1-3.1s3.1 1.4 3.1 3.1v2z"/>
        </svg>`;
    }

    inicializarElementos() {
        this.vistaMenu = document.getElementById('vistaMenu');
        this.vistaMapa = document.getElementById('vistaMapa');
        this.vistaJuego = document.getElementById('vistaJuego');
        this.vistaDocente = document.getElementById('vistaDocente');

        this.headerNombre = document.getElementById('headerNombre');
        this.headerGrado = document.getElementById('headerGrado');
        this.headerMonedas = document.getElementById('headerMonedas');
        this.headerEstrellas = document.getElementById('headerEstrellas');
        this.btnSonidoToggle = document.getElementById('btnSonidoToggle');
        this.avatarIcono = document.getElementById('avatarIcono');

        this.btnAccesoDocente = document.getElementById('btnAccesoDocente');
        this.btnCerrarSesion = document.getElementById('btnCerrarSesion');
        this.textoBotonDocente = document.getElementById('textoBotonDocente');

        this.modalRegistro = document.getElementById('modalRegistro');
        this.modalTienda = document.getElementById('modalTienda');
        this.modalMedallas = document.getElementById('modalMedallas');
        this.modalRanking = document.getElementById('modalRanking');
        this.modalImpacto = document.getElementById('modalImpacto');
        this.modalFichaAlumno = document.getElementById('modalFichaAlumno');

        // Elementos de Login y Registro
        this.tabBtnEstudiante = document.getElementById('tabBtnEstudiante');
        this.tabBtnDocente = document.getElementById('tabBtnDocente');
        this.panelLoginEstudiante = document.getElementById('panelLoginEstudiante');
        this.panelLoginDocente = document.getElementById('panelLoginDocente');
        this.inputCodigoEstudiante = document.getElementById('inputCodigoEstudiante');
        this.inputNombre = document.getElementById('inputNombre');
        this.selectGrado = document.getElementById('selectGrado');
        this.selectSeccion = document.getElementById('selectSeccion');
        this.alertaAlumnoReconocido = document.getElementById('alertaAlumnoReconocido');
        this.textoAlumnoReconocido = document.getElementById('textoAlumnoReconocido');
        this.contenedorChipsAlumnos = document.getElementById('contenedorChipsAlumnos');

        this.formLoginDocente = document.getElementById('formLoginDocente');
        this.inputUsuarioDocente = document.getElementById('inputUsuarioDocente');
        this.inputClaveDocente = document.getElementById('inputClaveDocente');
        this.errorLoginDocente = document.getElementById('errorLoginDocente');

        // Elementos del Panel Docente
        this.btnDescargarReporteDocente = document.getElementById('btnDescargarReporteDocente');
        this.btnProbarModoAlumno = document.getElementById('btnProbarModoAlumno');
        this.btnCerrarSesionDocente = document.getElementById('btnCerrarSesionDocente');
        this.buscarAlumnoDocente = document.getElementById('buscarAlumnoDocente');
        this.filtroDocenteGrado = document.getElementById('filtroDocenteGrado');
        this.filtroDocenteSeccion = document.getElementById('filtroDocenteSeccion');
        this.cuerpoTablaDocente = document.getElementById('cuerpoTablaDocente');
        this.docenteNumAlumnos = document.getElementById('docenteNumAlumnos');
        this.docentePromedioNotas = document.getElementById('docentePromedioNotas');

        // Elementos de Ficha Alumno
        this.fichaAlumnoTitulo = document.getElementById('fichaAlumnoTitulo');
        this.cuerpoFichaAlumno = document.getElementById('cuerpoFichaAlumno');
        this.btnCerrarFichaAlumno = document.getElementById('btnCerrarFichaAlumno');
    }

    vincularEventos() {
        // Logo clic vuelve al menú
        document.getElementById('btnLogoInicio').addEventListener('click', () => {
            window.audioEco.clic();
            this.mostrarMenuPrincipal();
        });

        // Cambiar de estudiante o abrir el inicio de sesión.
        document.getElementById('btnCambiarPerfil').addEventListener('click', () => {
            window.audioEco.clic();
            if (window.storageEco.esSesionDocente()) {
                this.mostrarPanelDocente();
            } else {
                this.abrirModalRegistro('ESTUDIANTE');
            }
        });

        // Botón cerrar sesión / cambiar alumno
        if (this.btnCerrarSesion) {
            this.btnCerrarSesion.addEventListener('click', async () => {
                window.audioEco.clic();
                if (!await window.storageEco.salirAlumnoNube()) return;
                window.storageEco.cerrarSesionEstudiante();
                if (window.storageEco.esSesionDocente()) this.salirPanelDocente();
                else this.mostrarMenuPrincipal();
                this.abrirModalRegistro('ESTUDIANTE');
            });
        }

        // Acceso Docente desde el header
        if (this.btnAccesoDocente) {
            this.btnAccesoDocente.addEventListener('click', () => {
                window.audioEco.clic();
                if (window.storageEco.esSesionDocente()) {
                    this.mostrarPanelDocente();
                } else {
                    this.abrirModalRegistro('DOCENTE');
                }
            });
        }

        // Toggle sonido
        this.btnSonidoToggle.addEventListener('click', () => {
            const activo = window.audioEco.alternar();
            this.actualizarBotonSonido(activo);
            if (activo) window.audioEco.clic();
        });

        // Pestañas del modal de login
        if (this.tabBtnEstudiante) {
            this.tabBtnEstudiante.addEventListener('click', () => {
                window.audioEco.clic();
                this.activarTabLogin('ESTUDIANTE');
            });
        }
        if (this.tabBtnDocente) {
            this.tabBtnDocente.addEventListener('click', () => {
                window.audioEco.clic();
                this.activarTabLogin('DOCENTE');
            });
        }

        // Reconocimiento inteligente al ingresar DNI o Código de Estudiante (máx. 8 cifras)
        if (this.inputCodigoEstudiante) {
            const manejarReconocimiento = () => {
                // Forzar solo dígitos numéricos y máximo 8 cifras
                this.inputCodigoEstudiante.value = this.inputCodigoEstudiante.value.replace(/\D/g, '').slice(0, 8);
                const codigo = this.inputCodigoEstudiante.value.trim();
                if (!codigo) {
                    if (this.alertaAlumnoReconocido) this.alertaAlumnoReconocido.style.display = 'none';
                    return;
                }
                const hallado = window.storageEco.buscarEstudiante(codigo);
                if (hallado) {
                    const p = hallado.perfil;
                    if (this.inputNombre) this.inputNombre.value = p.nombre;
                    if (this.selectGrado) this.selectGrado.value = String(p.grado);
                    if (this.selectSeccion) this.selectSeccion.value = p.seccion;
                    if (this.alertaAlumnoReconocido && this.textoAlumnoReconocido) {
                        const totalEst = window.storageEco.totalEstrellasGeneral(p);
                        this.textoAlumnoReconocido.textContent = `¡Hola de nuevo, ${p.nombre}! Tienes ${totalEst} estrellas guardadas.`;
                        this.alertaAlumnoReconocido.style.display = 'flex';
                    }
                } else {
                    if (this.alertaAlumnoReconocido) this.alertaAlumnoReconocido.style.display = 'none';
                }
            };
            this.inputCodigoEstudiante.addEventListener('input', manejarReconocimiento);
            this.inputCodigoEstudiante.addEventListener('change', manejarReconocimiento);
        }

        // Formulario de registro/login de estudiante
        const storage = window.storageEco;
        const mostrarNube = !storage.usaDocenteLocal();
        const formAula = document.getElementById('formAccesoAula');
        formAula.hidden = !mostrarNube;
        document.getElementById('registroEstudianteLocal').hidden = mostrarNube;
        if (!mostrarNube) document.getElementById('instruccionAccesoEstudiante').textContent =
            'El progreso de esta sesión se guarda en este navegador.';
        const dniAula = document.getElementById('dniAulaEstudiante');
        dniAula.addEventListener('input', () => { dniAula.value = dniAula.value.replace(/\D/g, '').slice(0, 8); });
        const btnNombreRegistrado = document.getElementById('btnNombreRegistrado');
        btnNombreRegistrado.addEventListener('click', () => {
            this.usarNombreRegistrado(btnNombreRegistrado.getAttribute('aria-pressed') !== 'true');
            document.getElementById('nombreAulaEstudiante').focus();
        });
        formAula.addEventListener('submit', event => {
            event.preventDefault();
            this.ingresarAlAula();
        });
        document.getElementById('btnActualizarAula').addEventListener('click', () => this.actualizarAulaNube());
        document.getElementById('btnAgregarAlumno').addEventListener('click', () => this.abrirGestionAlumno());
        document.getElementById('btnCancelarGestionAlumno').addEventListener('click', () => this.cerrarModal(document.getElementById('dialogoGestionAlumno')));
        const gestion = document.getElementById('formGestionAlumno');
        gestion.addEventListener('submit', event => {
            event.preventDefault();
            this.guardarGestionAlumno(gestion);
        });
        document.getElementById('btnReintentarNube').addEventListener('click', () => storage.sincronizarAlumno());

        document.getElementById('formRegistroEstudiante').addEventListener('submit', (e) => {
            e.preventDefault();
            this.guardarRegistroEstudiante();
        });

        // Formulario de login de docente
        if (this.formLoginDocente) {
            this.formLoginDocente.addEventListener('submit', (e) => {
                e.preventDefault();
                this.procesarLoginDocente();
            });
        }

        // Botones del Panel Docente
        if (this.btnDescargarReporteDocente) {
            this.btnDescargarReporteDocente.addEventListener('click', () => {
                this.exportarReporte('Excel');
            });
        }
        document.getElementById('btnDescargarResumenExcel').addEventListener('click', () => {
            this.exportarReporte('ResumenExcel');
        });
        const btnDescargarCSV = document.getElementById('btnDescargarCSV');
        if (btnDescargarCSV) {
            btnDescargarCSV.addEventListener('click', () => {
                this.exportarReporte('CSV');
            });
        }
        if (this.btnProbarModoAlumno) {
            this.btnProbarModoAlumno.addEventListener('click', () => {
                window.audioEco.clic();
                this.mostrarMenuPrincipal();
            });
        }
        if (this.btnCerrarSesionDocente) {
            this.btnCerrarSesionDocente.addEventListener('click', () => {
                window.audioEco.clic();
                this.salirPanelDocente().then(() => this.abrirModalRegistro('DOCENTE'));
            });
        }

        for (const id of ['filtroDocenteArchivados', 'filtroDocentePendientes']) {
            document.getElementById(id).addEventListener('change', () => this.renderizarPanelDocente());
        }
        document.getElementById('btnRestablecerFiltrosDocente').addEventListener('click', () => {
            this.buscarAlumnoDocente.value = '';
            this.filtroDocenteGrado.value = '';
            this.filtroDocenteSeccion.value = '';
            document.getElementById('filtroDocenteArchivados').checked = false;
            document.getElementById('filtroDocentePendientes').checked = false;
            this.renderizarPanelDocente();
            this.buscarAlumnoDocente.focus();
        });

        // Filtros del Panel Docente
        if (this.buscarAlumnoDocente) {
            this.buscarAlumnoDocente.addEventListener('input', () => this.renderizarPanelDocente());
        }
        if (this.filtroDocenteGrado) {
            this.filtroDocenteGrado.addEventListener('change', () => this.renderizarPanelDocente());
        }
        if (this.filtroDocenteSeccion) {
            this.filtroDocenteSeccion.addEventListener('change', () => this.renderizarPanelDocente());
        }

        // Cerrar Ficha Alumno
        if (this.btnCerrarFichaAlumno) {
            this.btnCerrarFichaAlumno.addEventListener('click', () => {
                window.audioEco.clic();
                this.cerrarModal(this.modalFichaAlumno);
            });
        }

        // Clic en tarjetas de minijuegos
        document.querySelectorAll('.tarjeta-juego').forEach(tarjeta => {
            tarjeta.addEventListener('click', () => {
                const juegoId = tarjeta.getAttribute('data-juego');
                window.audioEco.clic();
                this.mostrarMapaNiveles(juegoId);
            });
        });

        // Volver al menú desde el mapa
        document.getElementById('btnMenuPartida').addEventListener('click', () => {
            if (window.location.hash.startsWith('#juego-')) {
                const destino = new URL(window.location.href);
                destino.hash = '';
                window.history.replaceState(null, '', destino);
            }
            window.audioEco.clic();
            this.mostrarMenuPrincipal();
            window.scrollTo(0, 0);
            document.getElementById('saludo-eco').focus({ preventScroll: true });
        });
        document.getElementById('btnMapaPartida').addEventListener('click', () => this.instanciaJuego?.salirANiveles());
        document.getElementById('btnPausaPartida').addEventListener('click', () => this.instanciaJuego?.alternarPausa());
        for (const id of ['btnPracticaMenu', 'btnPracticaRegistro']) {
            document.getElementById(id).addEventListener('click', () => this.abrirPracticas());
        }
        document.getElementById('btnPracticaMapa').addEventListener('click', () => this.lanzarNivel(this.juegoActualId, 1, { practica: true }));
        document.getElementById('btnAccionPractica').addEventListener('click', () => {
            const juego = this.instanciaJuego;
            if (!juego?.practica) return;
            if (juego.estado === 'INTRO') juego.iniciarPartida();
            else if (juego.estado === 'FIN') juego.cargarNivel(juego.nivelNumero);
            this.canvas.focus({ preventScroll: true });
        });
        document.getElementById('sellosEco').addEventListener('click', event => {
            const sello = event.target.closest('button[data-sello]');
            if (sello) this.mostrarMapaNiveles(sello.dataset.sello);
        });
        document.getElementById('btnContinuarMision').addEventListener('click', () => {
            const pendiente = this.continuacionMision;
            if (pendiente) this.lanzarNivel(pendiente.id, pendiente.numero);
        });

        document.getElementById('btnVolverAlMenu').addEventListener('click', () => {
            window.audioEco.clic();
            this.mostrarMenuPrincipal();
        });

        // Accesos rápidos
        document.getElementById('btnAbrirTienda').addEventListener('click', () => {
            window.audioEco.clic();
            this.abrirTienda();
        });
        document.getElementById('btnCerrarTienda').addEventListener('click', () => {
            window.audioEco.clic();
            this.cerrarModal(this.modalTienda);
        });

        document.getElementById('btnTabAccesorios').addEventListener('click', () => this.seleccionarCategoriaTienda('accesorios'));
        document.getElementById('btnTabPolos').addEventListener('click', () => this.seleccionarCategoriaTienda('polos'));
        document.getElementById('filtroMedallas').addEventListener('click', event => {
            const boton = event.target.closest('[data-medallas]');
            if (boton) this.renderizarMedallas(boton.dataset.medallas);
        });
        document.getElementById('impactoContenedorCards').addEventListener('click', event => {
            const boton = event.target.closest('[data-jugar-mision]');
            if (!boton) return;
            this.cerrarModal(this.modalImpacto);
            this.mostrarMapaNiveles(boton.dataset.jugarMision);
        });

        document.getElementById('btnAbrirMedallas').addEventListener('click', () => {
            window.audioEco.clic();
            this.abrirMedallas();
        });
        document.getElementById('btnCerrarMedallas').addEventListener('click', () => {
            window.audioEco.clic();
            this.cerrarModal(this.modalMedallas);
        });

        document.getElementById('btnAbrirRanking').addEventListener('click', () => {
            window.audioEco.clic();
            this.abrirRanking();
        });
        document.getElementById('btnCerrarRanking').addEventListener('click', () => {
            window.audioEco.clic();
            this.cerrarModal(this.modalRanking);
        });

        // Filtros del ranking
        const fGrado = document.getElementById('filtroRankingGrado');
        const fSecc = document.getElementById('filtroRankingSeccion');
        if (fGrado) fGrado.addEventListener('change', () => this.renderizarTablaRanking());
        if (fSecc) fSecc.addEventListener('change', () => this.renderizarTablaRanking());

        document.getElementById('btnAbrirImpacto').addEventListener('click', () => {
            window.audioEco.clic();
            this.abrirImpacto();
        });
        document.getElementById('btnCerrarImpacto').addEventListener('click', () => {
            window.audioEco.clic();
            this.cerrarModal(this.modalImpacto);
        });
    }

    comprobarEstudiante() {
        if (window.storageEco.esSesionDocente()) {
            this.actualizarHeader();
            this.mostrarPanelDocente();
            this.actualizarBotonSonido(window.audioEco.activo);
            return;
        }

        const activo = window.storageEco.cargarEstudianteActivo();
        if (!activo || !activo.nombre) {
            this.abrirModalRegistro('ESTUDIANTE');
        } else {
            this.actualizarHeader();
            this.mostrarMenuPrincipal();
        }
        this.actualizarBotonSonido(window.audioEco.activo);
    }

    actualizarBotonSonido(activo) {
        this.btnSonidoToggle.innerHTML = activo ? `
            <svg class="icono-svg" viewBox="0 0 24 24">
                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.8-1-3.3-2.5-4v8c1.5-.7 2.5-2.2 2.5-4zM14 3.2v2.1c2.9.9 5 3.5 5 6.7s-2.1 5.8-5 6.7v2.1c4-.9 7-4.5 7-8.8s-3-7.9-7-8.8z"/>
            </svg>
        ` : `
            <svg class="icono-svg" viewBox="0 0 24 24" style="color: #94A3B8;">
                <path d="M16.5 12c0-1.8-1-3.3-2.5-4v2.2l2.5 2.5v-.7zm2.5 0c0 .9-.2 1.8-.5 2.6l1.5 1.5c.7-1.3 1-2.7 1-4.1 0-4.3-3-7.9-7-8.8v2.1c2.9.9 5 3.5 5 6.7zM4.3 3L3 4.3 7.7 9H3v6h4l5 5v-6.7l4.3 4.3c-.7.5-1.5.9-2.3 1.1v2.1c1.4-.3 2.6-.9 3.7-1.8l2 2 1.3-1.3L4.3 3zM12 4L9.9 6.1 12 8.2V4z"/>
            </svg>
        `;
    }

    activarTabLogin(tab = 'ESTUDIANTE') {
        const esEst = tab === 'ESTUDIANTE';
        if (this.tabBtnEstudiante) this.tabBtnEstudiante.classList.toggle('activo', esEst);
        if (this.tabBtnDocente) this.tabBtnDocente.classList.toggle('activo', !esEst);
        if (this.panelLoginEstudiante) this.panelLoginEstudiante.style.display = esEst ? 'block' : 'none';
        if (this.panelLoginDocente) this.panelLoginDocente.style.display = esEst ? 'none' : 'block';
        if (this.errorLoginDocente) this.errorLoginDocente.style.display = 'none';

        if (!esEst) {
            this.actualizarVistaLoginDocente();
        }
    }

    async actualizarVistaLoginDocente() {
        const boton = document.getElementById('btnSubmitLoginDocente');
        boton.disabled = true;
        this.errorLoginDocente.style.display = 'none';
        this.inputClaveDocente.value = '';
        const storage = window.storageEco;
        const local = storage.usaDocenteLocal();
        document.querySelector('label[for="inputUsuarioDocente"]').textContent = local ? 'Usuario institucional' : 'Correo del docente';
        this.inputUsuarioDocente.type = local ? 'text' : 'email';
        this.inputUsuarioDocente.placeholder = local ? 'Usuario indicado por el colegio' : 'docente@ejemplo.com';
        document.getElementById('instruccionLoginDocente').textContent = local
            ? 'Ingresa el usuario y la contraseña configurados en el servidor local.'
            : 'Ingresa tu correo y contraseña para abrir el panel docente.';
        const estado = await storage.consultarDocente();
        boton.disabled = estado.disponible !== true;
        this.inputUsuarioDocente.disabled = boton.disabled;
        this.inputClaveDocente.disabled = boton.disabled;
        if (boton.disabled) {
            this.errorLoginDocente.textContent = 'El portal docente está disponible en el servidor EcoRescate administrado por el colegio.';
            this.errorLoginDocente.style.display = 'block';
        } else if (estado.usuario && this.modalRegistro.classList.contains('activo')
            && this.tabBtnDocente.classList.contains('activo')) {
            this.mostrarPanelDocente();
        }
    }

    abrirModalRegistro(tabInicial = 'ESTUDIANTE') {
        this.activarTabLogin(tabInicial);

        const activo = window.storageEco.cargarEstudianteActivo();
        if (activo && !activo.codigoNube) {
            if (this.inputCodigoEstudiante) this.inputCodigoEstudiante.value = activo.dni || activo.codigo || '';
            if (this.inputNombre) this.inputNombre.value = activo.nombre || '';
            if (this.selectGrado) this.selectGrado.value = String(activo.grado || '5');
            if (this.selectSeccion) this.selectSeccion.value = activo.seccion || 'A';
            if (this.alertaAlumnoReconocido) this.alertaAlumnoReconocido.style.display = 'none';
        }

        // Renderizar lista rápida de alumnos guardados en este equipo
        if (this.contenedorChipsAlumnos && window.storageEco.usaDocenteLocal()) {
            const recientes = window.storageEco.listarAlumnosRecientes();
            this.contenedorChipsAlumnos.innerHTML = '';
            if (recientes.length === 0) {
                this.contenedorChipsAlumnos.innerHTML = '<span style="font-size: 11.5px; color: #94A3B8;">No hay perfiles previos en este equipo.</span>';
            } else {
                recientes.forEach(al => {
                    const chip = document.createElement('div');
                    chip.className = 'chip-alumno';
                    chip.title = `${al.estrellas} estrellas`;
                    chip.innerHTML = `
                        <span style="background: #E2E8F0; width: 18px; height: 18px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 900;">
                            ${AppEcoRescate.textoHTML(al.nombre.charAt(0))}
                        </span>
                        <span>${AppEcoRescate.textoHTML(al.nombre)} (${AppEcoRescate.textoHTML(al.grado)}° ${AppEcoRescate.textoHTML(al.seccion)})</span>
                        <span style="color: #EAB308; font-weight: 800; font-size: 10.5px;">★${al.estrellas}</span>
                    `;
                    chip.addEventListener('click', () => {
                        window.audioEco.clic();
                        if (this.inputCodigoEstudiante) this.inputCodigoEstudiante.value = al.dni || al.codigo || '';
                        if (this.inputNombre) this.inputNombre.value = al.nombre;
                        if (this.selectGrado) this.selectGrado.value = String(al.grado);
                        if (this.selectSeccion) this.selectSeccion.value = al.seccion;
                        if (this.alertaAlumnoReconocido && this.textoAlumnoReconocido) {
                            this.textoAlumnoReconocido.textContent = `¡Hola, ${al.nombre}! Tienes ${al.estrellas} estrellas guardadas.`;
                            this.alertaAlumnoReconocido.style.display = 'flex';
                        }
                    });
                    this.contenedorChipsAlumnos.appendChild(chip);
                });
            }
        }

        this.modalRegistro.classList.add('activo');
    }

    usarNombreRegistrado(activo) {
        const boton = document.getElementById('btnNombreRegistrado');
        boton.setAttribute('aria-pressed', String(activo));
        document.getElementById('nombreAulaEstudiante').maxLength = activo ? 50 : 25;
        document.getElementById('ayudaNombreAula').textContent = activo
            ? 'Escribe tu nombre tal como lo registraste la primera vez.'
            : 'Escribe un nombre y un apellido. Máximo 25 caracteres.';
    }

    async ingresarAlAula() {
        const storage = window.storageEco;
        const estado = document.getElementById('mensajeAccesoAula');
        const boton = document.querySelector('#formAccesoAula [type="submit"]');
        const codigo = this.invitacionAula;
        if (boton.disabled) return;
        const campoNombre = document.getElementById('nombreAulaEstudiante');
        const nombre = campoNombre.value.trim().replace(/\s+/g, ' ');
        const nombreRegistrado = document.getElementById('btnNombreRegistrado').getAttribute('aria-pressed') === 'true';
        if (!codigo && !nombreRegistrado && (nombre.length > 25 ||
            !/^[A-Za-zÀ-ÖØ-öø-ÿ]+(?:[-'’][A-Za-zÀ-ÖØ-öø-ÿ]+)*(?: [A-Za-zÀ-ÖØ-öø-ÿ]+(?:[-'’][A-Za-zÀ-ÖØ-öø-ÿ]+)*)+$/.test(nombre))) {
            estado.dataset.estado = 'error';
            estado.textContent = 'Escribe un nombre y un apellido, con un máximo de 25 caracteres.';
            campoNombre.focus();
            return;
        }
        boton.disabled = true;
        estado.dataset.estado = 'cargando';
        estado.textContent = 'Estamos revisando tus datos…';
        try {
            if (!await storage.salirAlumnoNube()) {
                estado.dataset.estado = 'error';
                estado.textContent = 'Tu partida anterior todavía se está guardando. Intenta de nuevo después.';
                return;
            }
            if (storage.esSesionDocente()) await this.salirPanelDocente();
            const identidad = {
                dni: document.getElementById('dniAulaEstudiante').value.trim(),
                nombre,
                grado: Number(document.getElementById('gradoAulaEstudiante').value),
                seccion: document.getElementById('seccionAulaEstudiante').value
            };
            if (codigo) await storage.abrirAlumnoNube(codigo, identidad);
            else await storage.registrarAlumnoNube(identidad);
            boton.form.reset();
            this.usarNombreRegistrado(false);
            if (codigo && this.invitacionAula === codigo) this.invitacionAula = null;
            document.getElementById('instruccionAccesoEstudiante').textContent =
                '¿Listo para una misión en Ica? Completa tus datos para guardar tu avance.';
            estado.textContent = '';
            this.cerrarModal(this.modalRegistro);
            this.mostrarMenuPrincipal();
            const mision = this.misionPendienteRegistro;
            this.misionPendienteRegistro = null;
            if (mision) this.lanzarNivel(mision, 1);
        } catch (error) {
            estado.dataset.estado = 'error';
            estado.textContent = error.message.startsWith('Supabase')
                ? 'No pudimos conectar con tu aula. Revisa tu conexión e intenta de nuevo.'
                : error.message.replace('El código, nombre, grado o sección no corresponde al perfil.',
                    'Revisa tu nombre, grado y sección. Si están bien, pide ayuda a tu docente.')
                    .replace('El código no corresponde a un perfil activo.', 'Pide a tu docente un enlace vigente.')
                    .replace('Ese DNI ya tiene otro código en esta aula. Pide a tu docente el código original.',
                        'Ya tienes un perfil en esta aula. Usa el enlace que recibiste primero.');
        } finally {
            boton.disabled = false;
        }
    }

    async guardarRegistroEstudiante() {
        if (!window.storageEco.usaDocenteLocal()) return;
        const codigo = this.inputCodigoEstudiante ? this.inputCodigoEstudiante.value.trim() : '';
        const nombre = this.inputNombre.value.trim().replace(/\s+/g, ' ');
        const grado = parseInt(this.selectGrado.value, 10);
        const seccion = this.selectSeccion.value;

        if (!/^\d{8}$/.test(codigo)) {
            alert('El DNI debe tener exactamente 8 cifras numéricas.');
            this.inputCodigoEstudiante.focus();
            return;
        }
        const reconocido = window.storageEco.buscarEstudiante(codigo)?.perfil;
        if (!reconocido || nombre !== reconocido.nombre.trim().replace(/\s+/g, ' ')) {
            if (nombre.length > 25 || !/^[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*(?: [\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*){1,4}$/u.test(nombre)) {
                alert('Escribe nombre y apellido. Usa entre 2 y 5 palabras y un máximo de 25 caracteres.');
                this.inputNombre.focus();
                return;
            }
        }
        if (!Number.isInteger(grado) || grado < 1 || grado > 6 || !/^(?:[A-D]|UNICA)$/.test(seccion)) return;

        const estudiante = {
            dni: codigo,
            codigo: codigo,
            nombre,
            grado,
            seccion
        };
        if (reconocido && !window.storageEco.coincideIdentidadLocal(reconocido, estudiante)) {
            alert('El nombre, grado o sección no coincide con el perfil guardado para ese DNI.');
            this.inputNombre.focus();
            return;
        }

        if (this.instanciaJuego) this.mostrarMenuPrincipal();
        if (!await window.storageEco.salirAlumnoNube()) return;
        if (!window.storageEco.establecerEstudianteActivo(estudiante)) {
            alert('Este perfil está archivado. Pide a tu docente que lo restaure.');
            return;
        }
        if (window.storageEco.esSesionDocente()) await this.salirPanelDocente();
        this.modalRegistro.classList.remove('activo');
        window.audioEco.nivel();

        this.actualizarHeader();
        this.mostrarMenuPrincipal();
        const mision = this.misionPendienteRegistro;
        this.misionPendienteRegistro = null;
        if (mision) this.lanzarNivel(mision, 1);
        else this.abrirRuta();
    }

    async procesarLoginDocente() {
        const boton = document.getElementById('btnSubmitLoginDocente');
        if (boton.disabled) return;
        boton.disabled = true;
        if (!await window.storageEco.salirAlumnoNube()) {
            boton.disabled = false;
            this.errorLoginDocente.textContent = 'Primero resuelve el guardado pendiente de tu partida.';
            this.errorLoginDocente.style.display = 'block';
            return;
        }
        const usuario = this.inputUsuarioDocente.value.trim();
        const clave = this.inputClaveDocente.value;
        const estado = await window.storageEco.consultarDocente('POST', { usuario, clave });
        boton.disabled = false;
        this.inputClaveDocente.value = '';
        if (estado.usuario) {
            window.audioEco.nivel();
            this.mostrarPanelDocente();
            return;
        }
        window.audioEco.error();
        this.errorLoginDocente.textContent = estado.mensaje || 'El portal necesita el servidor EcoRescate administrado por el colegio.';
        this.errorLoginDocente.style.display = 'block';
    }

    async salirPanelDocente() {
        const cierre = window.storageEco.cerrarSesionDocente();
        this.cerrarModal(document.getElementById('dialogoGestionAlumno'));
        document.getElementById('formGestionAlumno').reset();
        this.cerrarModal(this.modalFichaAlumno);
        this.cuerpoFichaAlumno.replaceChildren();
        this.cuerpoTablaDocente.replaceChildren();
        this.mostrarMenuPrincipal();
        await cierre;
    }

    async confirmarSesionDocente() {
        if (window.storageEco.esSesionDocente() && (await window.storageEco.consultarDocente()).usuario) return true;
        await this.salirPanelDocente();
        this.abrirModalRegistro('DOCENTE');
        return false;
    }

    reporteActual() {
        return window.storageEco.obtenerReporteDocente(this.filtroDocenteGrado.value,
            this.filtroDocenteSeccion.value, this.buscarAlumnoDocente.value,
            document.getElementById('filtroDocenteArchivados').checked,
            document.getElementById('filtroDocentePendientes').checked);
    }

    async exportarReporte(tipo) {
        if (!await this.confirmarSesionDocente()) return;
        window.audioEco.moneda();
        window.storageEco[`exportar${tipo}`](this.reporteActual());
    }

    actualizarHeader() {
        const storage = window.storageEco;
        document.getElementById('barraSincronizacion').hidden = !storage.alumnoNube && !(storage.esSesionDocente() && !storage.usaDocenteLocal());
        document.getElementById('btnReintentarNube').hidden = !storage.alumnoNube;
        const mensajeDocente = document.getElementById('mensajeDocenteAlumno');
        mensajeDocente.hidden = true;
        const esDocente = window.storageEco.esSesionDocente();
        document.getElementById('contenedorHeaderMonedas').hidden = esDocente;
        document.getElementById('contenedorHeaderEstrellas').hidden = esDocente;
        if (esDocente) {
            document.getElementById('saldosPremios').hidden = true;
            this.actualizarPasaporte(null);
            this.headerNombre.textContent = window.storageEco.sesionDocente.usuario;
            this.headerGrado.textContent = 'Docente / Administrador';
            if (this.textoBotonDocente) this.textoBotonDocente.textContent = 'Panel Docente';
            if (this.btnAccesoDocente) this.btnAccesoDocente.classList.add('activo');
            return;
        }

        if (this.textoBotonDocente) this.textoBotonDocente.textContent = 'Docente';
        if (this.btnAccesoDocente) this.btnAccesoDocente.classList.remove('activo');

        const perfil = window.storageEco.obtenerPerfil();
        document.getElementById('saldosPremios').hidden = !perfil;
        if (perfil) {
            document.getElementById('premiosMonedas').textContent = (perfil.monedas || 0).toLocaleString('es-PE');
            document.getElementById('premiosMedallas').textContent = `${perfil.medallas?.length || 0} de ${CATALOGO_MEDALLAS.length}`;
        }
        this.actualizarPasaporte(perfil);
        this.headerNombre.textContent = perfil?.nombre || 'Ingresar';
        document.getElementById('nombreAlumnoBanner').textContent = perfil?.nombre || 'Estudiante';
        this.headerGrado.textContent = perfil ? `${perfil.grado}.° ${perfil.seccion} · Primaria` : '';
        if (!perfil) {
            this.headerMonedas.textContent = '0';
            this.headerEstrellas.textContent = `0/${TOTAL_ESTRELLAS_ECO}`;
            this.actualizarBarrasMenu(null);
            return;
        }
        const comentario = perfil.observacionDocente || '';
        const notaDocente = perfil.calificacionDocente;
        const tieneNota = Number.isInteger(notaDocente) && notaDocente >= 1 && notaDocente <= 20;
        document.getElementById('textoMensajeDocente').textContent = comentario;
        document.getElementById('notaMensajeDocente').textContent = tieneNota ? `Nota de tu docente: ${notaDocente} / 20` : '';
        mensajeDocente.hidden = !comentario && !tieneNota;
        this.headerMonedas.textContent = perfil.monedas || 0;

        const totalEstrellas = window.storageEco.totalEstrellasGeneral(perfil);
        this.headerEstrellas.textContent = `${totalEstrellas}/${TOTAL_ESTRELLAS_ECO}`;

        this.actualizarBarrasMenu(perfil);
    }

    construirTarjetasMisiones() {
        const grid = document.getElementById('gridMisiones');
        document.getElementById('metasMenu').textContent =
            `${Object.keys(JUEGOS).length} misiones · ${TOTAL_NIVELES_ECO} niveles · ${TOTAL_ESTRELLAS_ECO} estrellas`;
        for (const [id, juego] of Object.entries(JUEGOS)) {
            const nombreId = this.capitalizar(id);
            const tema = id.toLowerCase();
            const niveles = juego.niveles.length;
            const tarjeta = document.createElement('article');
            tarjeta.className = `tarjeta-juego tarjeta-expedicion tema-${tema}`;
            tarjeta.id = `tarjeta${nombreId}`;
            tarjeta.dataset.juego = id;
            tarjeta.innerHTML = `
                <div class="mision-ilustracion" aria-hidden="true"></div>
                <div class="mision-contenido">
                    <p class="mision-lugar">${juego.lugar}</p>
                    <h3>${juego.nombre}</h3>
                    <p class="tarjeta-desc">${juego.descripcion}</p>
                    <div class="mision-progreso">
                        <span id="progresoTexto${nombreId}">0/${niveles} niveles</span>
                        <span aria-label="Estrellas">★ <span id="progresoEstrellas${nombreId}">0 / ${niveles * 3}</span></span>
                    </div>
                    <div class="barra-progreso-bg" aria-hidden="true">
                        <div class="barra-progreso-fill" id="barra${nombreId}"></div>
                    </div>
                    <button class="btn-jugar-tarjeta" type="button" aria-label="Jugar ${juego.nombre}">¡A jugar!</button>
                </div>`;
            grid.appendChild(tarjeta);
        }
    }

    construirListaPracticas() {
        const lista = document.getElementById('listaPracticas');
        for (const [id, juego] of Object.entries(JUEGOS)) {
            const boton = document.createElement('button');
            boton.className = `tarjeta-practica tema-${id.toLowerCase()}`;
            boton.type = 'button';
            boton.dataset.practica = id;
            boton.innerHTML = `<span class="imagen-practica" aria-hidden="true"></span>
                <span><strong>${juego.nombre}</strong><small>${juego.aprendizaje.titulo}</small></span>`;
            boton.addEventListener('click', () => this.lanzarNivel(id, 1, { practica: true }));
            lista.appendChild(boton);
        }
    }

    actualizarPasaporte(perfil) {
        const pasaporte = document.getElementById('pasaporteEco');
        pasaporte.hidden = !perfil;
        if (!perfil) return;
        const misiones = Object.entries(JUEGOS);
        const sellos = misiones.map(([id, juego]) => ({
            id, juego, ganado: window.storageEco.nivelesSuperadosJuego(id, perfil) > 0
        }));
        document.getElementById('avancePasaporte').textContent = `${sellos.filter(sello => sello.ganado).length} de ${misiones.length} sellos`;
        document.getElementById('sellosEco').innerHTML = sellos.map(({ id, juego, ganado }) => `<button type="button"
            class="sello-eco tema-${id.toLowerCase()}" data-sello="${id}" data-ganado="${ganado}">
            <span class="imagen-practica" aria-hidden="true"></span><span>${juego.nombre}</span>
            <small>${ganado ? 'Sello ganado' : 'Por explorar'}</small>
        </button>`).join('');
    }

    abrirPracticas() {
        this.misionPendienteRegistro = null;
        this.cerrarModal(this.modalRegistro);
        this.mostrarMenuPrincipal();
        const dialogo = document.getElementById('dialogoPractica');
        if (!dialogo.open) dialogo.showModal();
    }

    jugarConNota(juegoId) {
        if (window.storageEco.esSesionDocente() || !window.storageEco.obtenerPerfil()) {
            this.misionPendienteRegistro = juegoId;
            this.mostrarMenuPrincipal();
            this.abrirModalRegistro('ESTUDIANTE');
            return;
        }
        this.lanzarNivel(juegoId, 1);
    }

    actualizarBarrasMenu(perfil) {
        for (const [juegoId, juego] of Object.entries(JUEGOS)) {
            const nombreId = this.capitalizar(juegoId);
            const superados = window.storageEco.nivelesSuperadosJuego(juegoId, perfil);
            const estrellas = window.storageEco.totalEstrellasJuego(juegoId, perfil);
            const totalNiv = juego.niveles.length;
            document.getElementById(`progresoTexto${nombreId}`).textContent = `${superados}/${totalNiv} niveles`;
            document.getElementById(`progresoEstrellas${nombreId}`).textContent = `${estrellas} / ${totalNiv * 3}`;
            document.getElementById(`barra${nombreId}`).style.width = `${Math.round(superados / totalNiv * 100)}%`;
        }
    }

    capitalizar(str) {
        const lower = str.toLowerCase();
        return lower.charAt(0).toUpperCase() + lower.slice(1);
    }

    // Navegación de Vistas
    mostrarMenuPrincipal() {
        if (this.instanciaJuego) {
            this.instanciaJuego.detener();
            this.instanciaJuego = null;
        }
        this.vistaMenu.style.display = 'flex';
        this.vistaMapa.style.display = 'none';
        this.vistaJuego.style.display = 'none';
        if (this.vistaDocente) this.vistaDocente.style.display = 'none';
        this.actualizarHeader();
        this.actualizarContinuacionMision();
    }

    actualizarContinuacionMision() {
        const boton = document.getElementById('btnContinuarMision');
        const storage = window.storageEco;
        const perfil = storage.obtenerPerfil();
        const ultima = storage.partidasEvaluadas(perfil).at(-1);
        const juego = JUEGOS[ultima?.juegoId];
        this.continuacionMision = null;
        if (juego?.niveles[ultima.nivel - 1]) {
            const nivel = Number(ultima.nivel);
            const siguiente = nivel + 1;
            const numero = siguiente <= juego.niveles.length && storage.estaDesbloqueado(juego.id, siguiente, perfil) ? siguiente : nivel;
            this.continuacionMision = { id: juego.id, numero };
            boton.textContent = `Continuar ${juego.nombre} · Nivel ${numero}`;
        }
        boton.hidden = !this.continuacionMision;
    }

    mostrarMapaNiveles(juegoId) {
        if (!JUEGOS[juegoId] || !this.perfilParaJugar()) return;
        if (this.instanciaJuego) {
            this.instanciaJuego.detener();
            this.instanciaJuego = null;
        }

        this.juegoActualId = juegoId;
        const info = JUEGOS[juegoId];

        this.vistaMapa.dataset.tema = juegoId.toLowerCase();
        document.getElementById('mapaTitulo').textContent = info.nombre;
        document.getElementById('mapaSubtitulo').textContent = `${info.lugar} • ${info.descripcion}`;

        this.construirGridNiveles(juegoId);

        this.vistaMenu.style.display = 'none';
        this.vistaMapa.style.display = 'flex';
        this.vistaJuego.style.display = 'none';
        if (this.vistaDocente) this.vistaDocente.style.display = 'none';
        this.actualizarHeader();
        window.scrollTo(0, 0);
        document.getElementById('mapaTitulo').focus({ preventScroll: true });
    }

    abrirGestionAlumno(perfil) {
        const storage = window.storageEco;
        if (!storage.esSesionDocente() || storage.usaDocenteLocal() || perfil?.archivado) return;
        const dialogo = document.getElementById('dialogoGestionAlumno');
        const form = document.getElementById('formGestionAlumno');
        form.reset();
        form.dataset.alumno = perfil?.codigoNube || '';
        document.getElementById('tituloGestionAlumno').textContent = perfil ? 'Editar datos del alumno' : 'Agregar alumno';
        form.elements.dni.value = storage.dniParaDocente(perfil);
        form.elements.nombre.value = perfil?.nombre || '';
        form.elements.nombre.maxLength = Math.max(25, form.elements.nombre.value.length);
        form.elements.grado.value = perfil?.grado || '';
        form.elements.seccion.value = perfil?.seccion || '';
        document.getElementById('estadoGestionAlumno').textContent = '';
        if (!dialogo.open) dialogo.showModal();
    }

    async guardarGestionAlumno(form) {
        const estado = document.getElementById('estadoGestionAlumno');
        const boton = form.querySelector('[type="submit"]');
        if (boton.disabled) return;
        boton.disabled = true;
        estado.dataset.estado = 'cargando';
        estado.textContent = 'Guardando…';
        try {
            if (!await this.confirmarSesionDocente()) return;
            const alumno = form.dataset.alumno || null;
            const guardado = await window.storageEco.guardarAlumnoDocente({
                alumno,
                dni: form.elements.dni.value.trim(),
                nombre: form.elements.nombre.value.trim().replace(/\s+/g, ' '),
                grado: Number(form.elements.grado.value),
                seccion: form.elements.seccion.value
            });
            if (!guardado) return;
            this.cerrarModal(document.getElementById('dialogoGestionAlumno'));
            form.reset();
            this.cerrarModal(this.modalFichaAlumno);
            await this.actualizarAulaNube(alumno ? 'Datos actualizados.' : 'Alumno agregado.');
        } catch (error) {
            estado.dataset.estado = 'error';
            estado.textContent = error.message;
        } finally {
            boton.disabled = false;
        }
    }

    async actualizarAulaNube(mensaje = 'Aula actualizada.') {
        const storage = window.storageEco;
        const boton = document.getElementById('btnActualizarAula');
        const estado = document.getElementById('estadoAulaNube');
        if (boton.disabled) return;
        boton.disabled = true;
        estado.textContent = 'Cargando partidas…';
        try {
            await storage.leerAlumnosNube();
            this.renderizarPanelDocente();
            estado.textContent = mensaje;
        } catch (error) {
            estado.textContent = error.message;
        } finally {
            boton.disabled = false;
        }
    }

    mostrarPanelDocente() {
        if (!window.storageEco.esSesionDocente()) return;
        if (this.instanciaJuego) {
            this.instanciaJuego.detener();
            this.instanciaJuego = null;
        }
        this.cerrarModal(this.modalRegistro);
        this.vistaMenu.style.display = 'none';
        this.vistaMapa.style.display = 'none';
        this.vistaJuego.style.display = 'none';
        if (this.vistaDocente) this.vistaDocente.style.display = 'flex';
        const nube = !window.storageEco.usaDocenteLocal();
        document.getElementById('gestionAulaNube').hidden = !nube;
        this.renderizarPanelDocente();
        if (nube) this.actualizarAulaNube();
        this.actualizarHeader();
        window.scrollTo(0, 0);
        document.getElementById('tituloPanelDocente').focus({ preventScroll: true });
    }

    actualizarIndicadoresDocente({ alumnos, metricas }) {
        this.docenteNumAlumnos.textContent = alumnos.length;
        document.getElementById('docenteConPartidas').textContent = alumnos.filter(a => a.totalPartidas > 0).length;
        document.getElementById('docentePendientes').textContent = alumnos.filter(a => a.totalPartidas > 0 && !a.esDocente).length;
        this.docentePromedioNotas.textContent = metricas.promedioCalificacion === null ? '—' : `${metricas.promedioCalificacion} / 20`;
    }

    actualizarMisionesDocente({ alumnos, metricas }) {
        const resumen = document.getElementById('misionesDocente');
        const abiertas = new Set([...resumen.querySelectorAll('details[open]')].map(d => d.dataset.mision));
        resumen.innerHTML = Object.entries(JUEGOS).map(([id, juego]) => {
            const jugaron = alumnos.filter(a => a.avanceMisiones[id].partidas > 0).length;
            const superaron = alumnos.filter(a => a.avanceMisiones[id].niveles > 0).length;
            const ref = `mision-docente-${id.toLowerCase()}`;
            return `<article class="mision-docente tema-${id.toLowerCase()}" aria-labelledby="${ref}">
                <div class="mision-docente-cabecera">
                    <span class="imagen-practica" aria-hidden="true"></span><h4 id="${ref}">${juego.nombre}</h4>
                </div>
                <p>Jugaron ${jugaron} de ${alumnos.length} · Con un nivel superado: ${superaron}</p>
                <progress value="${superaron}" max="${Math.max(1, alumnos.length)}" aria-label="Estudiantes que superaron al menos un nivel"></progress>
                <details data-mision="${id}" ${abiertas.has(id) ? 'open' : ''}>
                    <summary>Qué observar en clase</summary>
                    <p>${juego.aprendizaje.observar}</p><p>${juego.aprendizaje.conversar}</p>
                </details>
            </article>`;
        }).join('');
        const impactos = [
            `${metricas.totalResiduos} kg de residuos clasificados`, `${metricas.totalLitrosAgua} L de agua ahorrada`,
            `${metricas.totalKwhEnergia} kWh ahorrados`, `${metricas.totalAreaVerde} m² de área verde atendida`,
            `${metricas.totalResiduosMar} residuos entregados en Paracas`, `${metricas.totalRutasPolen} rutas de polinización`
        ];
        document.getElementById('impactoGrupoDocente').innerHTML = impactos.map(impacto => `<li>${impacto}</li>`).join('');
    }

    renderizarPanelDocente() {
        if (!window.storageEco.esSesionDocente()) return;
        const reporte = this.reporteActual();
        this.actualizarIndicadoresDocente(reporte);
        this.actualizarMisionesDocente(reporte);

        if (!this.cuerpoTablaDocente) return;
        this.cuerpoTablaDocente.innerHTML = '';

        if (reporte.alumnos.length === 0) {
            this.cuerpoTablaDocente.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 24px; color: #64748B;">
                        No se encontraron estudiantes para los filtros seleccionados.
                    </td>
                </tr>
            `;
            return;
        }

        reporte.alumnos.forEach((a) => {
            const tr = document.createElement('tr');
            const esc = a.escala;
            const seccion = a.seccion === 'UNICA' ? 'Única' : a.seccion;
            const aula = AppEcoRescate.textoHTML(`${a.grado}.° ${seccion}`);
            const sellos = Object.values(a.avanceMisiones).filter(m => m.niveles > 0).length;

            tr.innerHTML = `
                <td class="tabla-detalle" style="font-weight: 800; font-family: monospace; color: #475569;">${AppEcoRescate.textoHTML(a.dni || 'Pendiente')}</td>
                <td>
                    <div class="tabla-estudiante">${AppEcoRescate.textoHTML(a.nombre)}</div>
                    <div class="tabla-partidas"><span class="tabla-aula-movil">${aula} · </span>${a.totalPartidas} partidas</div>
                </td>
                <td class="tabla-detalle"><span class="puesto-badge puesto-otro">${aula}</span></td>
                <td class="tabla-detalle">${sellos} de ${Object.keys(JUEGOS).length}</td>
                <td class="tabla-detalle">${a.totalNiveles} de ${TOTAL_NIVELES_ECO}</td>
                <td class="tabla-nota-docente">
                    <div class="caja-nota-editable" style="display: inline-flex; align-items: center; justify-content: center; gap: 4px;">
                        <input 
                            type="number" 
                            class="input-nota-tabla" 
                            data-clave="${AppEcoRescate.textoHTML(a.clave)}"
                            min="1" 
                            max="20" 
                            step="1" 
                            ${document.getElementById('filtroDocenteArchivados').checked ? 'disabled' : ''}
                            value="${a.esDocente ? a.calificacion : ''}"
                            placeholder="—"
                            title="Haz clic para escribir o cambiar la nota (1 al 20)"
                            style="width: 48px; padding: 4px 2px; font-size: 15px; font-weight: 900; text-align: center; border: 2px solid var(--color-trazo); border-radius: 8px; background: #FFFFFF; color: var(--color-trazo); cursor: pointer;"
                        >
                        <span style="font-weight: 800; font-size: 12px; color: #64748B;">/20</span>
                        <span class="badge-mini-escala" style="background: ${esc.bg}; color: ${esc.color}; border: 1.5px solid ${esc.borde}; padding: 2px 6px; border-radius: 6px; font-weight: 900; font-size: 11px;">
                            ${esc.literal}
                        </span>
                    </div>
                    <span class="estado-guardado-nota" role="status" style="display: block; font-size: 10px; font-weight: 700; color: ${a.esDocente ? '#7C3AED' : '#64748B'}; min-height: 14px; margin-top: 2px;">
                        ${a.esDocente ? 'Nota docente' : a.calificacion === null ? 'Sin evaluación' : `Promedio del juego: ${a.calificacion}`}
                    </span>
                </td>
                <td>
                    <button class="btn-tabla-ver" data-clave="${AppEcoRescate.textoHTML(a.clave)}">Ficha</button>
                </td>
            `;

            const btnVer = tr.querySelector('.btn-tabla-ver');
            btnVer.addEventListener('click', () => {
                window.audioEco.clic();
                this.abrirFichaAlumno(a.clave);
            });

            // Eventos para editar la nota directamente en la fila de la tabla
            const inputNota = tr.querySelector('.input-nota-tabla');
            const badgeEscala = tr.querySelector('.badge-mini-escala');
            const estadoGuardado = tr.querySelector('.estado-guardado-nota');

            if (inputNota) {
                const guardarNotaFila = async () => {
                    const nota = inputNota.valueAsNumber;
                    if (!Number.isInteger(nota) || nota < 1 || nota > 20) {
                        estadoGuardado.textContent = 'Escribe un entero de 1 a 20.';
                        estadoGuardado.style.color = '#B91C1C';
                        inputNota.setAttribute('aria-invalid', 'true');
                        return;
                    }
                    if (!await this.confirmarSesionDocente()) return;
                    if (!await window.storageEco.guardarCalificacionDocente(a.clave, nota)) return;
                    window.audioEco.clic();
                    inputNota.removeAttribute('aria-invalid');
                    const escala = obtenerEscalaMINEDU(nota);
                    badgeEscala.textContent = escala.literal;
                    badgeEscala.style.background = escala.bg;
                    badgeEscala.style.color = escala.color;
                    badgeEscala.style.borderColor = escala.borde;
                    estadoGuardado.textContent = 'Nota docente guardada';
                    estadoGuardado.style.color = '#166534';
                    const reporte = this.reporteActual();
                    if (document.getElementById('filtroDocentePendientes').checked) this.renderizarPanelDocente();
                    else this.actualizarIndicadoresDocente(reporte);
                };
                inputNota.addEventListener('change', guardarNotaFila);
                inputNota.addEventListener('keydown', event => {
                    if (event.key === 'Enter') inputNota.blur();
                });
            }

            this.cuerpoTablaDocente.appendChild(tr);
        });
    }

    partidasFichaHtml(partidas) {
        if (!partidas.length) return '<p class="ficha-sin-partidas">El estudiante aún no tiene partidas evaluadas.</p>';
        const texto = AppEcoRescate.textoHTML;
        return partidas.map(p => {
            const resultado = p.superado === true || p.superado === 'SI' ? 'Nivel superado' : 'Por completar';
            const pregunta = window.storageEco.resultadoPregunta(p);
            const retos = Array.isArray(p.retos) && p.retos.length ? `<ul class="ficha-retos">${p.retos.map(r =>
                `<li>${texto(r.titulo)} <strong>${texto(r.logrado)}/${texto(r.meta)}</strong></li>`).join('')}</ul>` : '';
            const detalle = p.preguntaDetalle?.texto ? `<dl class="ficha-pregunta">
                <dt>Pregunta</dt><dd>${texto(p.preguntaDetalle.texto)}</dd>
                <dt>Respuesta elegida</dt><dd>${texto(p.preguntaDetalle.marcada)}</dd>
                <dt>Respuesta esperada</dt><dd>${texto(p.preguntaDetalle.correcta)}</dd>
                </dl>` : '';
            return `<details class="ficha-partida">
                <summary><strong>${texto(p.minijuego || p.juegoId)} · Nivel ${texto(p.nivel)}</strong>
                    <span>${resultado} · ${Number.isFinite(p.nota) ? `${p.nota}/20` : 'Sin nota'}</span>
                </summary>
                <p>${texto(window.storageEco.fechaPartidaLima(p))} · ${texto(p.puntaje)} puntos · ${texto(p.estrellas)} estrellas</p>
                <p>${texto(p.aciertos ?? 0)} aciertos · ${texto(p.errores ?? 0)} errores</p>
                ${retos}
                <p><strong>Desafío del Saber</strong> · ${pregunta === null ? 'Sin pregunta' : pregunta ? 'Correcta (+30)' : 'Incorrecta'}</p>
                ${detalle}
            </details>`;
        }).join('');
    }

    abrirFichaAlumno(clave) {
        const storage = window.storageEco;
        if (!storage.esSesionDocente()) return;
        const perfil = storage.perfilesDocente()[clave];
        if (!storage.perfilValido(perfil)) return;

        const texto = AppEcoRescate.textoHTML;
        const totalEstrellas = storage.totalEstrellasGeneral(perfil);
        const totalNiveles = storage.totalNivelesSuperados(perfil);
        const calif = storage.obtenerCalificacionEstudiante(perfil);
        const recientes = storage.partidasEvaluadas(perfil).slice(-8).reverse();
        const medallas = CATALOGO_MEDALLAS.filter(m => perfil.medallas?.includes(m.id));
        const seccion = perfil.seccion === 'UNICA' ? 'Única' : perfil.seccion;
        this.fichaAlumnoTitulo.textContent = `Ficha de ${perfil.nombre}`;
        this.cuerpoFichaAlumno.innerHTML = `
            <div class="ficha-resumen">
                <p><strong>${texto(perfil.grado)}.° ${texto(seccion)} · Primaria</strong>
                    <span>DNI ${texto(storage.dniParaDocente(perfil) || 'pendiente')}</span></p>
                <p><strong>${totalNiveles} de ${TOTAL_NIVELES_ECO} niveles superados</strong>
                    <span>${totalEstrellas} de ${TOTAL_ESTRELLAS_ECO} estrellas</span></p>
            </div>
            <form id="formEvaluacionDocente" class="evaluacion-docente" novalidate>
                <h4>Evaluación docente</h4>
                <p>${calif.nota === null ? 'Sin nota vigente' : `${calif.esDocente ? 'Nota docente vigente' : 'Promedio del juego'} · ${calif.nota} / 20`}</p>
                <label for="inputNotaDocente">Nota docente (1 a 20, opcional al comentar)</label>
                <input class="input-eco" type="number" id="inputNotaDocente" min="1" max="20" step="1"
                    value="${calif.esDocente ? calif.nota : ''}" ${perfil.archivado ? 'disabled' : ''}>
                <label for="inputObsDocente">Comentario para el estudiante</label>
                <textarea class="input-eco" id="inputObsDocente" rows="3" maxlength="450" ${perfil.archivado ? 'disabled' : ''}
                    placeholder="Ej. Distinguiste cuándo cerrar el caño. Explica por qué debe quedar abierto durante el enjuague.">${texto(perfil.observacionDocente)}</textarea>
                <div class="evaluacion-docente-acciones">
                    <button type="submit" id="btnGuardarNotaDocente" class="boton-navegacion" ${perfil.archivado ? 'disabled' : ''}>Guardar evaluación</button>
                    <span role="status" id="msgCalificacionGuardada"></span>
                </div>
            </form>
            <details class="ficha-misiones">
                <summary>Avance por misión</summary>
                <ul>${Object.entries(JUEGOS).map(([id, juego]) => `<li><strong>${juego.nombre}</strong>
                    <span>${storage.nivelesSuperadosJuego(id, perfil)} de ${juego.niveles.length} niveles · ${storage.totalEstrellasJuego(id, perfil)} estrellas</span>
                </li>`).join('')}</ul>
            </details>
            <section class="ficha-historial" aria-labelledby="tituloHistorialFicha">
                <h4 id="tituloHistorialFicha">Partidas recientes</h4>
                ${this.partidasFichaHtml(recientes)}
            </section>
            <details class="ficha-medallas-grupo"><summary>Medallas (${medallas.length}/${CATALOGO_MEDALLAS.length})</summary>
                ${medallas.length ? `<ul class="ficha-medallas">${medallas.map(m => `<li>${texto(m.nombre)}</li>`).join('')}</ul>` : '<p>Aún no tiene medallas.</p>'}
            </details>
            ${perfil.codigoNube && !perfil.archivado ? '<button type="button" id="btnEditarAlumno" class="btn-tabla-ver">Editar datos</button>' : ''}
            <button type="button" id="btnArchivarAlumno" class="btn-tabla-ver">${perfil.archivado ? 'Restaurar perfil' : 'Retirar del aula'}</button>
        `;

        const form = this.cuerpoFichaAlumno.querySelector('#formEvaluacionDocente');
        const inputNota = form.querySelector('#inputNotaDocente');
        const inputObs = form.querySelector('#inputObsDocente');
        const boton = form.querySelector('#btnGuardarNotaDocente');
        const estado = form.querySelector('#msgCalificacionGuardada');
        form.addEventListener('submit', async event => {
            event.preventDefault();
            if (boton.disabled) return;
            const nota = inputNota.valueAsNumber;
            const tieneNota = inputNota.value !== '' || inputNota.validity.badInput;
            if (tieneNota && (!Number.isInteger(nota) || nota < 1 || nota > 20)) {
                estado.textContent = 'Escribe un entero de 1 a 20.';
                estado.dataset.error = 'true';
                inputNota.setAttribute('aria-invalid', 'true');
                inputNota.focus();
                return;
            }
            inputNota.removeAttribute('aria-invalid');
            boton.disabled = true;
            try {
                if (!await this.confirmarSesionDocente()) return;
                if (await storage.guardarCalificacionDocente(clave, tieneNota ? nota : null, inputObs.value)) {
                    estado.textContent = 'Evaluación guardada.';
                    estado.dataset.error = 'false';
                    form.querySelector('p').textContent = Number.isInteger(perfil.calificacionDocente)
                        ? `Nota docente vigente · ${perfil.calificacionDocente} / 20`
                        : calif.nota === null ? 'Sin nota vigente' : `Promedio del juego · ${calif.nota} / 20`;
                    window.audioEco.moneda();
                    this.renderizarPanelDocente();
                }
            } finally {
                boton.disabled = Boolean(perfil.archivado);
            }
        });

        this.cuerpoFichaAlumno.querySelector('#btnEditarAlumno')?.addEventListener('click', () => this.abrirGestionAlumno(perfil));
        this.cuerpoFichaAlumno.querySelector('#btnArchivarAlumno').addEventListener('click', async () => {
            if (perfil.codigoNube && !perfil.archivado && !window.confirm(
                'El perfil saldrá del listado activo. Podrás restaurarlo desde la lista de archivados.'
            )) return;
            if (!await this.confirmarSesionDocente()) return;
            if (await storage.archivarPerfil(clave, !perfil.archivado)) {
                this.cerrarModal(this.modalFichaAlumno);
                this.renderizarPanelDocente();
            }
        });
        this.modalFichaAlumno.classList.add('activo');
        this.cuerpoFichaAlumno.scrollTop = 0;
        this.btnCerrarFichaAlumno.focus();
    }

    construirGridNiveles(juegoId) {
        const contenedor = document.getElementById('contenedorBotonesNiveles');
        contenedor.innerHTML = '';

        const info = JUEGOS[juegoId];
        const perfil = window.storageEco.obtenerPerfil();

        for (let num = 1; num <= info.niveles.length; num++) {
            const defNivel = info.niveles[num - 1];
            const desbloqueado = window.storageEco.estaDesbloqueado(juegoId, num, perfil);
            const estrellas = window.storageEco.obtenerEstrellasNivel(juegoId, num, perfil);

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.disabled = !desbloqueado;
            btn.className = `boton-nivel ${desbloqueado ? '' : 'bloqueado'}`;

            let estrellasHtml = '';
            if (desbloqueado) {
                estrellasHtml = `
                    <div class="nivel-estrellas-contenedor">
                        ${AppEcoRescate.svgEstrella(estrellas >= 1)}
                        ${AppEcoRescate.svgEstrella(estrellas >= 2)}
                        ${AppEcoRescate.svgEstrella(estrellas >= 3)}
                    </div>
                `;
            } else {
                estrellasHtml = AppEcoRescate.svgCandado();
            }

            btn.innerHTML = `
                <div class="nivel-num">${num}</div>
                <div class="nivel-titulo">${defNivel.titulo}</div>
                ${estrellasHtml}
                ${!desbloqueado ? `<span class="candado-bloqueo">${AppEcoRescate.svgCandado()}</span>` : ''}
            `;

            if (desbloqueado) {
                btn.addEventListener('click', () => {
                    window.audioEco.clic();
                    this.lanzarNivel(juegoId, num);
                });
            }

            contenedor.appendChild(btn);
        }
    }

    lanzarNivel(juegoId, nivelNumero, { practica = false } = {}) {
        if (!JUEGOS[juegoId]?.niveles[nivelNumero - 1]) return;
        if (!practica) {
            const perfil = this.perfilParaJugar();
            if (!perfil || !window.storageEco.estaDesbloqueado(juegoId, nivelNumero, perfil)) return;
        }
        const dialogo = document.getElementById('dialogoPractica');
        if (dialogo.open) dialogo.close();
        this.cerrarModal(this.modalRegistro);
        this.vistaMenu.style.display = 'none';
        this.vistaMapa.style.display = 'none';
        this.vistaJuego.style.display = 'flex';
        if (this.vistaDocente) this.vistaDocente.style.display = 'none';

        // Detener instancia previa
        if (this.instanciaJuego) {
            this.instanciaJuego.detener();
        }

        this.vistaJuego.dataset.tema = juegoId.toLowerCase();

        // Fábrica polimórfica de minijuegos
        const ClaseJuego = {
            LIMPIEZA: window.LimpiezaMonstruosa, AGUA: window.GuardianAgua,
            ENERGIA: window.ApagaAhorra, VERDE: window.SembradoresVerde,
            MAREA: window.MareaParacas, POLEN: window.BailePolen
        }[juegoId];

        this.instanciaJuego = new ClaseJuego(this.canvas, juegoId);
        this.instanciaJuego.practica = practica;
        document.getElementById('textoMapaPartida').textContent = practica ? 'Prácticas' : 'Niveles';
        document.getElementById('pistaPractica').hidden = !practica;
        document.getElementById('textoPistaPractica').textContent = practica ? JUEGOS[juegoId].consejo : '';
        this.instanciaJuego.cargarNivel(nivelNumero);
        this.instanciaJuego.arrancar();
        window.scrollTo(0, 0);
        this.canvas.focus({ preventScroll: true });
    }

    abrirTienda() {
        const perfil = this.perfilParaJugar();
        if (!perfil) return;
        document.getElementById('estadoTienda').textContent = '';
        this.seleccionarCategoriaTienda(this.categoriaTienda || 'accesorios');
        if (!this.modalTienda.open) this.modalTienda.showModal();
    }

    seleccionarCategoriaTienda(categoria) {
        const perfil = window.storageEco.obtenerPerfil();
        if (!perfil) return;
        this.categoriaTienda = categoria;
        const polos = categoria === 'polos';
        document.getElementById('btnTabAccesorios').setAttribute('aria-pressed', String(!polos));
        document.getElementById('btnTabPolos').setAttribute('aria-pressed', String(polos));
        document.getElementById('tiendaContenedorAccesorios').hidden = polos;
        document.getElementById('tiendaContenedorPolos').hidden = !polos;
        document.getElementById('lblAvatarTienda').textContent = 'Tu avatar equipado';
        this.dibujarAvatarPreview(document.getElementById('canvasAvatarTienda'), perfil);
        this.renderizarTienda(perfil, polos);
    }

    renderizarTienda(perfil, polos) {
        const contenedor = document.getElementById(polos ? 'tiendaContenedorPolos' : 'tiendaContenedorAccesorios');
        const canvas = document.getElementById('canvasAvatarTienda');
        const saldo = perfil.monedas || 0;
        const propiedad = polos ? 'polo' : 'accesorio';
        const inventario = polos ? 'polosComprados' : 'comprados';
        const equipo = perfil[propiedad] ?? (polos ? 0 : 'NINGUNO');
        const catalogo = polos ? COLORES_POLO : [...CATALOGO_ACCESORIOS].sort((a, b) => a.precio - b.precio);
        document.getElementById('tiendaMonedas').textContent = saldo.toLocaleString('es-PE');
        contenedor.replaceChildren();

        for (const producto of catalogo) {
            const equipado = equipo === producto.id;
            const adquirido = producto.precio === 0 || perfil[inventario]?.includes(producto.id);
            const faltan = adquirido ? 0 : Math.max(0, producto.precio - saldo);
            const etiqueta = equipado ? 'Equipado' : adquirido ? 'Equipar' : `Canjear · ${producto.precio.toLocaleString('es-PE')}`;
            const articulo = document.createElement('article');
            articulo.className = 'tienda-producto';
            articulo.dataset.id = producto.id;
            articulo.dataset.equipado = String(equipado);
            articulo.innerHTML = `
                <button type="button" class="tienda-probar" aria-pressed="false">
                    <canvas width="88" height="88" aria-hidden="true"></canvas>
                    <span>Probar</span><strong>${producto.nombre}</strong>
                </button>
                <button type="button" class="boton-navegacion btn-tienda-accion" ${equipado || faltan ? 'disabled' : ''}>
                    ${etiqueta}
                </button>
                ${faltan ? `<small>Te faltan ${faltan.toLocaleString('es-PE')} EcoMonedas</small>` : ''}`;
            const accesorio = polos ? (perfil.accesorio || 'NINGUNO') : producto.id;
            const polo = polos ? producto.id : (perfil.polo || 0);
            const prueba = articulo.querySelector('.tienda-probar');
            this.dibujarAvatarPreview(prueba.querySelector('canvas'), perfil, accesorio, polo);
            prueba.addEventListener('click', () => {
                contenedor.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
                prueba.setAttribute('aria-pressed', 'true');
                this.dibujarAvatarPreview(canvas, perfil, accesorio, polo);
                document.getElementById('lblAvatarTienda').textContent = `Probando ${producto.nombre}`;
            });
            const accion = articulo.querySelector('.btn-tienda-accion');
            accion.setAttribute('aria-label', `${etiqueta}: ${producto.nombre}`);
            accion.addEventListener('click', () => {
                const storage = window.storageEco;
                if (storage.obtenerPerfil() !== perfil || perfil[propiedad] === producto.id) return;
                const coleccion = perfil[inventario] ??= polos ? [0] : [];
                const comprar = producto.precio > 0 && !coleccion.includes(producto.id);
                if (comprar) {
                    if ((perfil.monedas || 0) < producto.precio) return;
                    perfil.monedas -= producto.precio;
                    coleccion.push(producto.id);
                }
                perfil[propiedad] = producto.id;
                storage.guardarPerfiles();
                if (comprar) window.audioEco.moneda();
                else window.audioEco.clic();
                this.seleccionarCategoriaTienda(this.categoriaTienda);
                document.getElementById('estadoTienda').textContent = `${producto.nombre} está equipado.`;
                this.actualizarHeader();
                contenedor.querySelector(`[data-id="${producto.id}"] .tienda-probar`)?.focus({ preventScroll: true });
            });
            contenedor.appendChild(articulo);
        }
    }

    dibujarAvatarPreview(canvas, perfil, accesorio = perfil.accesorio, polo = perfil.polo) {
        const ctx = canvas.getContext('2d');
        const { width, height } = canvas;
        ctx.clearRect(0, 0, width, height);
        if (!this.imagenAvatarTienda.naturalWidth) return;
        const escala = Math.min(width, height) / 144;
        ctx.save();
        ctx.translate(width / 2, height * .91);
        ctx.scale(escala, escala);
        ctx.fillStyle = '#183c342b';
        ctx.beginPath();
        ctx.ellipse(0, 0, 26, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        LimpiezaMonstruosa.dibujarAspecto(ctx, this.imagenAvatarTienda, { accesorio, polo });
        ctx.restore();
    }

    abrirMedallas() {
        if (!this.perfilParaJugar()) return;
        this.renderizarMedallas('todas');
        if (!this.modalMedallas.open) this.modalMedallas.showModal();
    }

    renderizarMedallas(filtro) {
        const storage = window.storageEco;
        const perfil = storage.obtenerPerfil();
        if (!perfil) return;
        const avances = storage.progresoMedallas(perfil);
        const ganadas = new Set(perfil.medallas || []);
        const medallas = CATALOGO_MEDALLAS.map(medalla => {
            const { actual, meta, unidad } = avances[medalla.id];
            const ganada = ganadas.has(medalla.id);
            return { ...medalla, ganada, actual: ganada ? meta : Math.min(meta, actual), meta, unidad };
        });
        const total = medallas.length;
        const cantidad = medallas.filter(m => m.ganada).length;
        const barra = document.getElementById('medallasBarra');
        barra.max = total;
        barra.value = cantidad;
        document.getElementById('medallasTotal').textContent = `${cantidad} de ${total} medallas`;
        const pendientes = medallas.filter(m => !m.ganada).sort((a, b) => b.actual / b.meta - a.actual / a.meta);
        const proxima = pendientes.at(0);
        document.getElementById('proximaMedalla').textContent = proxima
            ? `Meta más cercana: ${proxima.nombre}. ${proxima.desc}` : '¡Colección completa!';

        document.querySelectorAll('#filtroMedallas button').forEach(boton =>
            boton.setAttribute('aria-pressed', String(boton.dataset.medallas === filtro)));
        const visibles = medallas.filter(m => filtro === 'todas' || m.ganada === (filtro === 'ganadas'));
        const iconos = { meta: '✓', brujula: '✦', estrella: '★', fuego: 'ϟ', destello: '✧', libro: '✎',
            reciclaje: '♻', agua: '◈', energia: 'ϟ', planta: '❧', gota: '◈', medalla: '◆', estrellas: '✶', corona: '✸' };
        document.getElementById('medallasContenedorGrid').innerHTML = visibles.length ? visibles.map(m => `
            <article class="medalla-premio" data-ganada="${m.ganada}" style="--medalla-color:${m.color}">
                <div class="medalla-distintivo" aria-hidden="true">${iconos[m.iconoId]}</div>
                <div>
                    <h3>${m.nombre}</h3>
                    <p>${m.desc}</p>
                    ${m.ganada ? '<strong class="medalla-ganada">Ganada</strong>' : `
                        <progress max="${m.meta}" value="${m.actual}" aria-label="Avance de ${m.nombre}"></progress>
                        <span class="medalla-fraccion">${(Math.floor(m.actual * 10) / 10).toLocaleString('es-PE')} de ${m.meta} ${m.unidad}</span>`}
                </div>
            </article>`).join('') : '<p class="premio-vacio">Tus medallas aparecerán aquí cuando completes sus metas.</p>';
    }

    async abrirRanking() {
        const perfil = this.perfilParaJugar();
        if (!perfil) return;
        const storage = window.storageEco;
        document.getElementById('filtroRankingGrado').value = perfil.grado;
        document.getElementById('filtroRankingSeccion').value = perfil.seccion;
        document.getElementById('filtroRankingGrado').disabled = Boolean(storage.alumnoNube);
        document.getElementById('filtroRankingSeccion').disabled = Boolean(storage.alumnoNube);
        if (storage.alumnoNube) {
            document.getElementById('rankingContenedorTabla').replaceChildren();
            const resumen = document.getElementById('rankingResumen');
            resumen.textContent = 'Cargando el cuadro de tu aula…';
            if (!this.modalRanking.open) this.modalRanking.showModal();
            try {
                const ranking = await storage.solicitarNube('eco_ranking_aula', { codigo: storage.alumnoNube.codigo });
                this.renderizarTablaRanking(ranking);
            } catch (error) {
                resumen.textContent = error.message;
            }
            return;
        }
        this.renderizarTablaRanking();
        if (!this.modalRanking.open) this.modalRanking.showModal();
    }

    renderizarTablaRanking(rankingNube) {
        const grado = document.getElementById('filtroRankingGrado').value;
        const seccion = document.getElementById('filtroRankingSeccion').value;
        const ranking = rankingNube ?? window.storageEco.obtenerRanking(grado, seccion);
        const aula = `${grado}.° ${seccion === 'UNICA' ? 'Única' : seccion}`;
        const indice = ranking.findIndex(fila => fila.esUsuarioActual);
        const resumen = document.getElementById('rankingResumen');
        const contenedor = document.getElementById('rankingContenedorTabla');
        if (!ranking.length) {
            resumen.textContent = `Todavía no hay estudiantes registrados en ${aula}.`;
            contenedor.replaceChildren();
            return;
        }
        resumen.textContent = indice < 0 ? `Estudiantes en ${aula}: ${ranking.length}`
            : `Tu puesto en ${aula}: ${indice + 1} de ${ranking.length} · ${ranking[indice].estrellas} estrellas`;
        contenedor.innerHTML = `
            <table class="tabla-ranking-premio" aria-label="Estrellas y puntajes del salón">
                <thead><tr><th scope="col">Puesto</th><th scope="col">Estudiante</th><th scope="col">Estrellas</th><th scope="col">Puntos</th></tr></thead>
                <tbody>${ranking.map((fila, i) => `
                    <tr data-propia="${fila.esUsuarioActual}">
                        <td><span class="puesto-badge ${i < 3 ? `puesto-${i + 1}` : 'puesto-otro'}">${i + 1}</span></td>
                        <th scope="row">${AppEcoRescate.textoHTML(fila.nombre)} ${fila.esUsuarioActual ? '<span class="ranking-tu">Tú</span>' : ''}</th>
                        <td><span aria-hidden="true">★ </span>${fila.estrellas}</td>
                        <td>${fila.puntaje.toLocaleString('es-PE')}</td>
                    </tr>`).join('')}</tbody>
            </table>`;
    }

    abrirImpacto() {
        const perfil = this.perfilParaJugar();
        if (!perfil) return;
        const impacto = window.storageEco.obtenerImpacto(perfil);
        const unidades = { LIMPIEZA: 'kg clasificados', AGUA: 'L ahorrados', ENERGIA: 'kWh ahorrados',
            VERDE: 'm² atendidos', MAREA: 'residuos entregados', POLEN: 'rutas de polinización' };
        document.getElementById('impactoContenedorCards').innerHTML = Object.entries(JUEGOS).map(([id, juego]) => `
            <article class="impacto-mision tema-${id.toLowerCase()}">
                <div class="impacto-cifra">
                    <span class="imagen-practica" aria-hidden="true"></span>
                    <div><h3>${juego.nombre}</h3><strong>${impacto[id].toLocaleString('es-PE')}</strong> ${unidades[id]}</div>
                </div>
                <p>${juego.aprendizaje.practica}</p>
                <button type="button" class="boton-navegacion" data-jugar-mision="${id}" aria-label="Jugar ${juego.nombre}">Jugar misión</button>
            </article>`).join('');
        if (!this.modalImpacto.open) this.modalImpacto.showModal();
    }

    cerrarModal(modal) {
        if (modal instanceof HTMLDialogElement) modal.close();
        else if (modal) modal.classList.remove('activo');
    }
}

// Iniciar aplicación al cargar el DOM
window.addEventListener('DOMContentLoaded', () => {
    window.appEco = new AppEcoRescate();
});
