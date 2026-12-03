/**
 * Operación EcoRescate - Minijuego 1: Limpieza Monstruosa
 * Misión en la plaza: el jugador camina con flechas, WASD o controles táctiles,
 * atrapa monstruos de basura en su mochila (máx. 5) y los lleva al tacho de su material
 * (plástico, papel o metal). Incluye lodo tóxico, barra de invasión, estrella de poder,
 * cielo dinámico (mañana, tarde, atardecer y noche), árboles que se mecen, nubes y pájaros.
 */

class LimpiezaMonstruosa extends MinijuegoBase {
    static sprites;
    static siluetaPolo = new Path2D(
        'M42 29 Q52 31 59 35 L66 32 Q72 35 72 44 L73 50 L74 56 Q58 60 35 57 L38 54 L53 49 Q57 46 55 43 L51 36 Z ' +
        'M20 42 Q23 36 33 33 Q38 34 43 42 L35 44 Q27 45 20 42 Z'
    );

    static prepararSprites() {
        if (this.sprites) return this.sprites;
        const nombres = ['jugador', 'plastico', 'papel', 'metal', 'botellin', 'cajeton', 'latox', 'vasito', 'periodicon', 'atunin'];
        this.sprites = Object.fromEntries(nombres.map(nombre => {
            const imagen = new Image();
            imagen.src = `assets/plaza-${nombre}.webp`;
            return [nombre, imagen];
        }));
        return this.sprites;
    }

    constructor(canvas, tipoJuegoId = 'LIMPIEZA') {
        super(canvas, tipoJuegoId);
        this.spritesPlaza = LimpiezaMonstruosa.prepararSprites();

        // Constantes del mapa de la plaza
        this.MIN_X = 84;
        this.MAX_X = 916;
        this.MIN_Y = 258;
        this.MAX_Y = 552;
        this.MON_MIN_X = 92;
        this.MON_MAX_X = 908;
        this.MON_MIN_Y = 272;
        this.MON_MAX_Y = 550;

        this.CAPACIDAD_MOCHILA = 5;
        this.MAX_INVASION = 10;
        this.ESPERA_TACHO = 0.35; // Segundos que debe quedarse frente al tacho

        // Materiales y tachos
        this.MATERIALES = {
            PLASTICO: { id: 'PLASTICO', titulo: 'PLÁSTICO', nombre: 'plástico', ejemplos: 'botellas · vasos', color: '#4DA3E8' },
            PAPEL: { id: 'PAPEL', titulo: 'PAPEL', nombre: 'papel', ejemplos: 'cajas · periódicos', color: '#A8775A' },
            METAL: { id: 'METAL', titulo: 'METAL', nombre: 'metal', ejemplos: 'latas de atún y gaseosa', color: '#FFD54F' }
        };

        // Tipos de monstruos
        this.TIPOS_MONSTRUO = {
            BOTELLIN: { id: 'BOTELLIN', nombre: 'Botellín', desc: 'una botella de plástico', material: 'PLASTICO', nivelMin: 1, color: '#4C7C9B', frases: ['GRRRR...', '¡GLUP GLUP!'] },
            CAJETON: { id: 'CAJETON', nombre: 'Cajetón', desc: 'una caja de cartón', material: 'PAPEL', nivelMin: 1, color: '#8B6542', frases: ['CRAAACK...', '¡CRUNCH!'] },
            LATOX: { id: 'LATOX', nombre: 'Latox', desc: 'una lata de gaseosa', material: 'METAL', nivelMin: 1, color: '#C0453F', frases: ['¡CLANK!', 'CLONK...'] },
            VASITO: { id: 'VASITO', nombre: 'Vasito', desc: 'un vaso descartable', material: 'PLASTICO', nivelMin: 3, color: '#F4F4F0', frases: ['¡SLURP!', 'GRRR...'] },
            PERIODICON: { id: 'PERIODICON', nombre: 'Periodicón', desc: 'un periódico', material: 'PAPEL', nivelMin: 3, color: '#E6E3D8', frases: ['¡RAAASS!', '¡NOTICIA!'] },
            ATUNIN: { id: 'ATUNIN', nombre: 'Atunín', desc: 'una lata de atún', material: 'METAL', nivelMin: 5, color: '#9FB3C8', frases: ['¡CLINK!', 'GLUB...'] }
        };

        // Posiciones de los 3 tachos en la plataforma superior
        this.tachos = [
            { material: this.MATERIALES.PLASTICO, x: 311, y: 226, w: 118, h: 86, brillo: 0, temblor: 0 },
            { material: this.MATERIALES.PAPEL, x: 441, y: 226, w: 118, h: 86, brillo: 0, temblor: 0 },
            { material: this.MATERIALES.METAL, x: 571, y: 226, w: 118, h: 86, brillo: 0, temblor: 0 }
        ];

        // Estado del jugador
        this.jx = 500;
        this.jy = 430;
        this.animPaso = 0;
        this.mirandoDerecha = true;
        this.caminando = false;
        this.polvoPaso = 0;
        this.destinoRaton = null;
        this.vidas = 3;
        this.invulnerable = 0;
        this.tiempoPoder = 0;

        // Mochila de monstruos
        this.mochila = [];
        this.materialesCircuito = new Set();
        this.tachoFrente = null;
        this.esperaTacho = 0;
        this.entregaHecha = false;
        this.ralentizadoLodo = 0;

        // Entidades activas
        this.monstruos = [];
        this.lodos = [];
        this.estallidos = [];
        this.pajaros = [];
        this.proximoMonstruo = 1.5;

        // Estrella de poder
        this.estrellaPos = null;
        this.tiempoProximaEstrella = 14;
        this.vidaEstrella = 0;
        this.puntosEstrella = [
            { x: 870, y: 300 }, { x: 130, y: 300 },
            { x: 500, y: 500 }, { x: 220, y: 470 }, { x: 780, y: 470 }
        ];
    }

    aplicarPoderMision(duracion) {
        this.tiempoPoder = Math.max(this.tiempoPoder, duracion);
        return true;
    }

    usaCorazones() {
        return true;
    }

    motivoDerrota() {
        return '¡Los monstruos de basura llenaron la plaza!';
    }

    pista() {
        if (this.tiempoPoder > 0) return ['¡Poder de estrella!', 'Corres más rápido y los monstruos son atraídos hacia ti.'];
        if (this.mochila.length === 0) return ['¡Atrapa a los monstruos!', 'Camina hacia ellos para guardarlos en tu mochila (máximo 5).'];
        const primero = this.mochila[0];
        const mat = this.MATERIALES[primero.material] || { titulo: primero.material };
        if (this.mochila.length === 1) {
            return ['¡Llévalo a su tacho!', `Entrega ${primero.nombre} en el tacho de ${mat.titulo}.`];
        }
        return ['¡Recicla en orden!', `Primero entrega ${primero.nombre} (1º en la mochila) en ${mat.titulo}.`];
    }

    reiniciar() {
        this.jx = 500;
        this.jy = 430;
        this.animPaso = 0;
        this.mirandoDerecha = true;
        this.caminando = false;
        this.destinoRaton = null;
        this.vidas = 3;
        this.medidor = 1.0;
        this.invulnerable = 0;
        this.tiempoPoder = 0;

        this.mochila = [];
        this.materialesCircuito.clear();
        this.tachoFrente = null;
        this.esperaTacho = 0;
        this.entregaHecha = false;
        this.ralentizadoLodo = 0;

        this.monstruos = [];
        this.lodos = [];
        this.estallidos = [];
        this.estrellaPos = null;
        this.tiempoProximaEstrella = 14;
        this.vidaEstrella = 0;
        this.proximoMonstruo = 1.5;

        // Crear 3 monstruos iniciales
        for (let i = 0; i < 3; i++) {
            this.crearMonstruo(true);
        }

        // Lodos tóxicos según nivel (0 en niv 1, 1 en niv 2-7, 2 en niv 8-10, 3 en niv 11+)
        const cantLodos = this.nivelNumero >= 11 ? 3 : (this.nivelNumero >= 8 ? 2 : (this.nivelNumero >= 2 ? 1 : 0));
        for (let i = 0; i < cantLodos; i++) {
            this.crearLodo();
        }

        // Pájaros en el cielo
        this.pajaros = [];
        for (let i = 0; i < 3; i++) {
            this.pajaros.push({
                x: Math.random() * this.ANCHO,
                y: 135 + Math.random() * 35,
                vel: 25 + Math.random() * 20
            });
        }
    }

    crearMonstruo(adentro = false) {
        // Monstruos desbloqueados según el nivel actual
        const disponibles = Object.values(this.TIPOS_MONSTRUO).filter(m => m.nivelMin <= this.nivelNumero);
        if (disponibles.length === 0) return;

        // Priorizar monstruos requeridos por los retos del nivel
        const necesarios = disponibles.filter(m => {
            const retoEsp = this.def.retos.find(r => r.clave === m.id);
            const retoMat = this.def.retos.find(r => r.clave === m.material);
            const faltaEsp = retoEsp ? (this.progresoRetos[m.id] || 0) < retoEsp.meta : false;
            const faltaMat = retoMat ? (this.progresoRetos[m.material] || 0) < retoMat.meta : false;
            const circuito = this.def.retos.find(r => r.clave === 'CIRCUITO');
            const materialPendiente = circuito && this.progresoRetos.CIRCUITO < circuito.meta
                && !this.materialesCircuito.has(m.material);
            return faltaEsp || faltaMat || materialPendiente;
        });

        const fuente = (necesarios.length > 0 && Math.random() < 0.65) ? necesarios : disponibles;
        const tipoElegido = fuente[Math.floor(Math.random() * fuente.length)];

        let x, y;
        if (adentro) {
            x = this.MON_MIN_X + 40 + Math.random() * (this.MON_MAX_X - this.MON_MIN_X - 80);
            y = 380 + Math.random() * (this.MON_MAX_Y - 380);
            if (Math.hypot(x - this.jx, y - this.jy) < 140) {
                x = x < 500 ? this.MON_MIN_X + 40 : this.MON_MAX_X - 40;
            }
        } else {
            const lado = Math.floor(Math.random() * 3);
            if (lado === 0) { x = this.MON_MIN_X; y = 380 + Math.random() * (this.MON_MAX_Y - 380); }
            else if (lado === 1) { x = this.MON_MAX_X; y = 380 + Math.random() * (this.MON_MAX_Y - 380); }
            else { x = this.MON_MIN_X + Math.random() * (this.MON_MAX_X - this.MON_MIN_X); y = this.MON_MAX_Y; }
        }

        const esDorado = Math.random() < (this.nivelNumero >= 3 ? 0.22 : 0.14);
        const velBase = (32 + (this.nivelNumero - 1) * 4.5) * (esDorado ? 1.25 : 1.0);
        this.monstruos.push({
            tipo: tipoElegido,
            x, y,
            angulo: Math.random() * Math.PI * 2,
            vel: velBase * (0.85 + Math.random() * 0.3),
            cambioDir: 1 + Math.random() * 1.5,
            anim: Math.random() * 6,
            aparicion: 0,
            fraseActiva: '',
            tiempoFrase: 0,
            esDorado: esDorado
        });
    }

    crearLodo() {
        let x, y;
        let intentos = 0;
        do {
            x = this.MON_MIN_X + 60 + Math.random() * (this.MON_MAX_X - this.MON_MIN_X - 120);
            y = 400 + Math.random() * (this.MON_MAX_Y - 400);
            intentos++;
        } while (Math.hypot(x - this.jx, y - this.jy) < 220 && intentos < 20);

        this.lodos.push({
            x, y,
            angulo: Math.random() * Math.PI * 2,
            cambioDir: 2 + Math.random() * 2,
            anim: Math.random() * 6
        });
    }

    enPlataforma(x, y) {
        return x > 288 && x < 712 && y < 346;
    }

    prohibidoMonstruos(x, y) {
        return x > 270 && x < 730 && y < 368;
    }

    actualizar(dt) {
        this.moverJugador(dt);
        for (let i = this.ecoBurbujas.length - 1; i >= 0; i--) {
            const burbuja = this.ecoBurbujas[i];
            if (Math.hypot(this.jx - burbuja.x, this.jy - 23 - burbuja.y) <= burbuja.radio + 18) {
                this.explotarEcoBurbuja(burbuja, i);
            }
        }
        this.moverMonstruos(dt);
        this.moverLodos(dt);
        this.actualizarEstrella(dt);
        this.revisarTachos(dt);

        // Generación periódica de monstruos
        this.proximoMonstruo -= dt;
        if (this.proximoMonstruo <= 0) {
            this.crearMonstruo(false);
            const intervalo = Math.max(1.3, 3.4 - (this.nivelNumero - 1) * 0.22);
            this.proximoMonstruo = intervalo * (0.85 + Math.random() * 0.3);
        }

        // Barra de Invasión: Si hay 10 monstruos en plaza
        if (this.monstruos.length >= this.MAX_INVASION) {
            for (let i = 0; i < 4 && this.monstruos.length > 0; i++) {
                this.monstruos.shift();
            }
            this.perderVida('¡Invasión de Basura!', 'La plaza se llenó de monstruos. Atrapa a los residuos antes de que sean demasiados.');
        }

        // Tiempos de invulnerabilidad y poder
        if (this.invulnerable > 0) this.invulnerable = Math.max(0, this.invulnerable - dt);
        if (this.tiempoPoder > 0) this.tiempoPoder = Math.max(0, this.tiempoPoder - dt);

        // Estallidos de puntos (+10)
        for (let i = this.estallidos.length - 1; i >= 0; i--) {
            const e = this.estallidos[i];
            e.vida -= dt;
            e.y -= dt * 25;
            if (e.vida <= 0) this.estallidos.splice(i, 1);
        }

        // Brillo y temblor de tachos
        this.tachos.forEach(t => {
            if (t.brillo > 0) t.brillo = Math.max(0, t.brillo - dt);
            if (t.temblor > 0) t.temblor = Math.max(0, t.temblor - dt);
        });

        // Pájaros en el cielo
        this.pajaros.forEach(p => {
            p.x += p.vel * dt;
            if (p.x > this.ANCHO + 40) {
                p.x = -40;
                p.y = 135 + Math.random() * 35;
            }
        });

        // Sincronizar medidor con vidas (3 vidas = 1.0, 2 = 0.66, 1 = 0.33)
        this.medidor = this.vidas / 3;
    }

    alTeclaPresionada(codigo) {
        // El movimiento se actualiza por fotograma mientras se mantiene la flecha.
        return ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(codigo);
    }

    moverJugador(dt) {
        let dx = 0, dy = 0;

        // Teclado
        if (this.teclasPresionadas['ArrowLeft'] || this.teclasPresionadas['KeyA'] || this.dpadActivo.left) dx -= 1;
        if (this.teclasPresionadas['ArrowRight'] || this.teclasPresionadas['KeyD'] || this.dpadActivo.right) dx += 1;
        if (this.teclasPresionadas['ArrowUp'] || this.teclasPresionadas['KeyW'] || this.dpadActivo.up) dy -= 1;
        if (this.teclasPresionadas['ArrowDown'] || this.teclasPresionadas['KeyS'] || this.dpadActivo.down) dy += 1;

        if (dx !== 0 || dy !== 0) {
            this.destinoRaton = null;
        } else if (this.destinoRaton) {
            const ddx = this.destinoRaton.x - this.jx;
            const ddy = this.destinoRaton.y - this.jy;
            const dist = Math.hypot(ddx, ddy);
            if (dist < 8) {
                this.destinoRaton = null;
            } else {
                dx = ddx / dist;
                dy = ddy / dist;
            }
        }

        const len = Math.hypot(dx, dy);
        this.caminando = len > 0;
        if (!this.caminando) return;

        // Revisar si el jugador pisa algún charco de lodo (penalización táctica de velocidad)
        let enLodo = false;
        for (const l of this.lodos) {
            if (Math.hypot(this.jx - l.x, (this.jy - 8) - l.y) < 28) {
                enLodo = true;
                if (this.ralentizadoLodo <= 0) {
                    this.crearChispas(this.jx, this.jy, '#78350F', 5);
                    this.crearTextoFlotante('Lodo (-30% vel)', this.jx, this.jy - 45, '#92400E', 0.85);
                }
                this.ralentizadoLodo = 0.5;
                break;
            }
        }
        if (!enLodo && this.ralentizadoLodo > 0) {
            this.ralentizadoLodo = Math.max(0, this.ralentizadoLodo - dt);
        }

        const multVel = this.ralentizadoLodo > 0 ? 0.70 : 1.0;
        const vel = (this.tiempoPoder > 0 ? 345 : (this.frenesiActivo ? 310 : 230)) * multVel;
        let nx = Math.max(this.MIN_X, Math.min(this.MAX_X, this.jx + (dx / len) * vel * dt));
        let ny = Math.max(this.MIN_Y, Math.min(this.MAX_Y, this.jy + (dy / len) * vel * dt));

        // Partículas de estela de velocidad en modo frenesí o superpoder
        if ((this.frenesiActivo || this.tiempoPoder > 0) && Math.random() < 0.35) {
            this.crearChispas(this.jx, this.jy - 15, this.tiempoPoder > 0 ? '#38BDF8' : '#F59E0B', 3);
        }

        // Colisión con la plataforma de tachos
        if (this.enPlataforma(nx, ny)) {
            if (!this.enPlataforma(nx, this.jy)) ny = this.jy;
            else if (!this.enPlataforma(this.jx, ny)) nx = this.jx;
            else { nx = this.jx; ny = this.jy; this.destinoRaton = null; }
        }

        this.jx = nx;
        this.jy = ny;
        if (dx !== 0) this.mirandoDerecha = dx > 0;
        this.animPaso += dt * 14;
        this.polvoPaso -= dt;
        if (this.movimientoDecorativo && this.polvoPaso <= 0) {
            this.polvoPaso = .18;
            const colorPiso = enLodo ? '#B88759' : '#FCE4B4';
            this.crearChispas(this.jx - dx * 9, this.jy - dy * 9, colorPiso, 2);
        }
    }

    moverMonstruos(dt) {
        for (let i = this.monstruos.length - 1; i >= 0; i--) {
            const m = this.monstruos[i];
            m.aparicion = Math.min(1, m.aparicion + dt * 2.5);
            m.anim += dt * 10;
            m.cambioDir -= dt;
            if (m.cambioDir <= 0) {
                m.angulo = Math.random() * Math.PI * 2;
                m.cambioDir = 1.2 + Math.random() * 1.6;
            }

            let vel = m.vel;
            // Efecto imán si el jugador tiene la estrella de poder
            if (this.tiempoPoder > 0 && Math.hypot(this.jx - m.x, this.jy - m.y) < 220) {
                m.angulo = Math.atan2(this.jy - m.y, this.jx - m.x);
                vel *= 1.8;
            } else if (this.nivelNumero >= 2 && Math.hypot(this.jx - m.x, (this.jy - 25) - m.y) < 80) {
                // Instinto de evasión del monstruo: se aleja del alumno aumentando el reto
                m.angulo = Math.atan2(m.y - (this.jy - 25), m.x - this.jx);
                vel *= 1.35;
            }

            let nx = m.x + Math.cos(m.angulo) * vel * dt;
            let ny = m.y + Math.sin(m.angulo) * vel * dt;

            if (this.prohibidoMonstruos(nx, ny)) {
                m.angulo += Math.PI;
            } else {
                m.x = nx;
                m.y = ny;
            }

            if (m.x < this.MON_MIN_X || m.x > this.MON_MAX_X) m.angulo = Math.PI - m.angulo;
            if (m.y < this.MON_MIN_Y || m.y > this.MON_MAX_Y) m.angulo = -m.angulo;

            m.x = Math.max(this.MON_MIN_X, Math.min(this.MON_MAX_X, m.x));
            m.y = Math.max(this.MON_MIN_Y, Math.min(this.MON_MAX_Y, m.y));

            // Frases aleatorias de los monstruos
            if (m.tiempoFrase > 0) m.tiempoFrase -= dt;
            else if (Math.random() < dt * 0.08) {
                m.fraseActiva = m.tipo.frases[Math.floor(Math.random() * m.tipo.frases.length)];
                m.tiempoFrase = 1.8;
            }

            // Recoger monstruo si colisiona con el jugador
            if (m.aparicion >= 1 && Math.hypot(m.x - this.jx, (m.y - 25) - (this.jy - 35)) < 44) {
                if (this.mochila.length < this.CAPACIDAD_MOCHILA) {
                    this.mochila.push(m.tipo);
                    const dorado = m.esDorado;
                    this.monstruos.splice(i, 1);
                    this.crearChispas(m.x, m.y - 30, dorado ? '#F59E0B' : m.tipo.color, dorado ? 22 : 12);

                    if (dorado) {
                        this.puntaje += 25;
                        this.racha += 2;
                        this.activarFrenesi(7.0);
                        this.crearTextoFlotante('¡RESIDUO DORADO! +25', m.x, m.y - 45, '#F59E0B', 1.4);
                        window.audioEco.estrella();
                        this.mensajeToast = { texto: '¡Atrapaste un Residuo Dorado! ¡Fiebre Eco-Héroe activada!', esError: false, tiempo: 3.0 };
                    } else {
                        this.crearTextoFlotante('+' + m.tipo.nombre.toUpperCase(), m.x, m.y - 30, m.tipo.color, 1.1);
                        window.audioEco.recoger();
                    }

                    if (this.mochila.length === this.CAPACIDAD_MOCHILA) {
                        this.mensajeToast = { texto: '¡Mochila llena! Llévalos a sus tachos en orden.', esError: false, tiempo: 2.5 };
                    }
                } else {
                    this.mensajeToast = { texto: '¡Mochila llena (máx. 5)! Vacíala en los tachos.', esError: true, tiempo: 2.0 };
                }
            }
        }
    }

    moverLodos(dt) {
        const vel = 16 + (this.nivelNumero - 1) * 2;
        for (const l of this.lodos) {
            l.anim += dt * 4;
            l.cambioDir -= dt;
            if (l.cambioDir <= 0) {
                l.angulo = Math.random() * Math.PI * 2;
                l.cambioDir = 2 + Math.random() * 2;
            }

            let nx = l.x + Math.cos(l.angulo) * vel * dt;
            let ny = l.y + Math.sin(l.angulo) * vel * dt;

            if (this.prohibidoMonstruos(nx - 35, ny) || this.prohibidoMonstruos(nx + 35, ny)) {
                l.angulo += Math.PI;
            } else {
                l.x = nx;
                l.y = ny;
            }

            if (l.x < this.MON_MIN_X + 40 || l.x > this.MON_MAX_X - 40) l.angulo = Math.PI - l.angulo;
            if (l.y < this.MON_MIN_Y + 30 || l.y > this.MON_MAX_Y) l.angulo = -l.angulo;

            l.x = Math.max(this.MON_MIN_X + 40, Math.min(this.MON_MAX_X - 40, l.x));
            l.y = Math.max(this.MON_MIN_Y + 30, Math.min(this.MON_MAX_Y, l.y));

            // Colisión de daño con el jugador
            if (this.invulnerable <= 0 && this.tiempoPoder <= 0 && Math.hypot(l.x - this.jx, (l.y - 20) - (this.jy - 30)) < 40) {
                const ang = Math.atan2(this.jy - l.y, this.jx - l.x);
                this.jx = Math.max(this.MIN_X, Math.min(this.MAX_X, this.jx + Math.cos(ang) * 55));
                this.jy = Math.max(this.MIN_Y, Math.min(this.MAX_Y, this.jy + Math.sin(ang) * 55));
                if (this.enPlataforma(this.jx, this.jy)) this.jy = 348;

                this.perderVida('¡Lodo Tóxico!', 'El lodo tóxico es peligroso y contamina. ¡Rodéalo y no lo toques!');
            }
        }
    }

    perderVida(titulo, explicacion) {
        this.vidas--;
        this.invulnerable = 1.6;
        this.destinoRaton = null;
        this.registrarError(`${titulo}: ${explicacion}`, 1 / 3);
        this.medidor = this.vidas / 3;
    }

    actualizarEstrella(dt) {
        if (!this.estrellaPos) {
            if (this.tiempoPoder > 0) return;
            this.tiempoProximaEstrella -= dt;
            if (this.tiempoProximaEstrella <= 0) {
                const p = this.puntosEstrella[Math.floor(Math.random() * this.puntosEstrella.length)];
                this.estrellaPos = { x: p.x, y: p.y };
                this.vidaEstrella = 8;
            }
            return;
        }

        this.vidaEstrella -= dt;
        if (Math.hypot(this.estrellaPos.x - this.jx, this.estrellaPos.y - (this.jy - 30)) < 42) {
            this.tiempoPoder = 8;
            this.crearChispas(this.estrellaPos.x, this.estrellaPos.y, '#FFD84D', 28);
            window.audioEco.poder();

            if (this.vidas < 3) this.vidas++;
            this.medidor = this.vidas / 3;

            // Reto 'ESTRELLA'
            if (this.progresoRetos['ESTRELLA'] !== undefined) {
                this.progresoRetos['ESTRELLA']++;
            }

            this.estallidos.push({ x: this.estrellaPos.x, y: this.estrellaPos.y - 30, texto: '+20 ¡SÚPER PODER!', vida: 1.0 });
            this.puntaje += 20;
            this.crearTextoFlotante('¡SUPER BOTAS TURBO + IMÁN!', this.jx, this.jy - 40, '#F59E0B', 1.35);
            this.hablarMascota('¡Superbotas aladas! ¡Los residuos vienen a ti!');
            this.mensajeToast = { texto: '¡Superbotas activadas! Velocidad máxima y atracción magnética.', esError: false, tiempo: 3.0 };

            this.estrellaPos = null;
            this.tiempoProximaEstrella = 18;
        } else if (this.vidaEstrella <= 0) {
            this.estrellaPos = null;
            this.tiempoProximaEstrella = 15;
        }
    }

    revisarTachos(dt) {
        let actual = null;
        if (this.jy < 362) {
            for (const t of this.tachos) {
                if (this.jx >= t.x - 8 && this.jx <= t.x + t.w + 8) {
                    actual = t;
                    break;
                }
            }
        }

        if (actual !== this.tachoFrente) {
            this.tachoFrente = actual;
            this.esperaTacho = 0;
            this.entregaHecha = false;
        }

        if (!this.tachoFrente || this.entregaHecha || this.mochila.length === 0) return;

        if (this.caminando) {
            this.esperaTacho = 0;
            return;
        }
        this.esperaTacho += dt;
        if (this.esperaTacho < this.ESPERA_TACHO) return;

        this.entregaHecha = true;
        const t = this.tachoFrente;
        let depositados = 0;
        let ultimo = null;

        // Depósito en orden estricto (FIFO): se debe depositar el primer elemento de la mochila
        while (this.mochila.length > 0 && this.mochila[0].material === t.material.id) {
            const m = this.mochila.shift();
            depositados++;
            ultimo = m;

            // Retos
            if (this.progresoRetos[m.id] !== undefined) this.progresoRetos[m.id]++;
            if (this.progresoRetos[m.material] !== undefined) this.progresoRetos[m.material]++;
            if (this.progresoRetos.CIRCUITO !== undefined) {
                this.materialesCircuito.add(m.material);
                if (this.materialesCircuito.size === 3) {
                    this.progresoRetos.CIRCUITO++;
                    this.materialesCircuito.clear();
                    this.crearTextoFlotante('¡Circuito de reciclaje!', 500, 258, '#FFD866', 1.2);
                }
            }

            this.registrarAcierto(null, 1, 10, t.x + t.w / 2, t.y - 15, `¡${ultimo.nombre.toUpperCase()}!`);
            this.estallidos.push({
                x: t.x + t.w / 2 + (depositados * 20 - 15),
                y: t.y - 10,
                texto: `+${10 * Math.min(5, Math.floor((this.racha - 1) / 2) + 1)}`,
                vida: 0.9
            });
        }

        if (depositados > 0) {
            t.brillo = 0.6;
            this.crearChispas(t.x + t.w / 2, t.y + 20, t.material.color, 18);
            this.crearChispas(t.x + t.w / 2, t.y - 12, '#10B981', 14); // Confeti ecológico festivo

            const ecoDatosIca = [
                'En Ica se generan más de 300 toneladas de residuos al día. ¡El 70% puede ser reciclado!',
                'Una botella PET tarda 450 años en degradarse en nuestro desierto costero. ¡Reciclarla protege el suelo!',
                'Por cada tonelada de cartón reciclado se salvan 17 árboles y 26,000 litros de agua.',
                'El aluminio se puede reciclar infinitas veces ahorrando el 95% de energía eléctrica.',
                'Separar residuos evita que la basura obstruya los canales y acequias de regadío en Ica.'
            ];
            const ecoPildora = ecoDatosIca[Math.floor(Math.random() * ecoDatosIca.length)];

            this.mensajeToast = {
                texto: depositados > 1
                    ? `¡Bien! Reciclaste ${depositados} ${ultimo.nombre}. Dato: ${ecoPildora}`
                    : `¡Bien! ${ultimo.nombre} va en ${t.material.titulo}. Dato: ${ecoPildora}`,
                esError: false,
                tiempo: 3.5
            };
        } else {
            // Tacho equivocado o fuera de orden
            t.temblor = 0.5;
            const m = this.mochila[0];
            const matCorrecto = this.MATERIALES[m.material] || { titulo: m.material };
            const explicacion = this.mochila.length > 1
                ? `¡En orden! Primero debes reciclar ${m.nombre} (${matCorrecto.titulo}), no en ${t.material.titulo}.`
                : `¡Tacho equivocado! ${m.nombre} es ${m.desc}: va en ${matCorrecto.titulo}, no en ${t.material.titulo}.`;
            this.registrarError(explicacion, 0.2);
        }
    }

    // Dibujar la escena completa de la Plaza
    dibujarEscena(ctx) {
        // Fase del cielo según el nivel:
        // 1-3 Mañana, 4-6 Tarde, 7-9 Atardecer, 10 Noche
        const fase = this.nivelNumero <= 3 ? 0 : (this.nivelNumero <= 6 ? 1 : (this.nivelNumero <= 9 ? 2 : 3));
        const ilustrada = this.dibujarPaisaje(ctx, this.ESC_X, this.ESC_Y, this.ESC_W, this.ESC_H, 1, .92);
        if (!ilustrada) this.dibujarCielo(ctx, fase);
        else {
            const luz = ctx.createLinearGradient(0, this.ESC_Y, 0, this.ESC_ABA);
            const superior = ['#F6CC9122', '#E8A76026', '#8B4E624F', '#172B5AB3'];
            const inferior = ['#61452923', '#70452C25', '#6345544D', '#171E48AB'];
            luz.addColorStop(0, superior[fase]);
            luz.addColorStop(.54, fase < 3 ? '#FFE0AB0A' : '#242A6266');
            luz.addColorStop(1, inferior[fase]);
            ctx.fillStyle = luz;
            ctx.fillRect(this.ESC_X, this.ESC_Y, this.ESC_W, this.ESC_H);
        }

        // Nubes
        if (!ilustrada) {
            for (let i = 0; i < 4; i++) {
                const nx = ((i * 280 + this.relojTotal * 12) % 1160) - 80;
                this.dibujarNube(ctx, nx, 136 + (i % 2) * 14, 0.65 + (i % 3) * 0.1);
            }
        }

        // Pájaros volando
        ctx.strokeStyle = '#2A2340';
        ctx.lineWidth = 2.2;
        for (const p of this.pajaros) {
            const aleteo = Math.sin(this.relojTotal * 12 + p.x * 0.1) * 3;
            ctx.beginPath();
            ctx.moveTo(p.x - 7, p.y);
            ctx.quadraticCurveTo(p.x - 3, p.y - 5 - aleteo, p.x, p.y);
            ctx.quadraticCurveTo(p.x + 3, p.y - 5 - aleteo, p.x + 7, p.y);
            ctx.stroke();
        }

        // Casas coloniales en el fondo
        const coloresCasas = ['#EE8FC4', '#FFD86B', '#93C0EE', '#F5A86B', '#93C0EE', '#EE8FC4', '#FFD86B'];
        if (!ilustrada) {
            for (let i = 0; i < 7; i++) {
                this.dibujarCasa(ctx, 118 + i * 127, coloresCasas[i]);
            }
        }

        this.dibujarPlaza(ctx, ilustrada);
        if (ilustrada) this.dibujarHojasAlViento(ctx, fase);
        if (this.progresoRetos.CIRCUITO !== undefined) {
            const faltan = Object.values(this.MATERIALES).filter(mat => !this.materialesCircuito.has(mat.id));
            this.rotuloEscena(ctx, 'Faltan en esta vuelta: ' + faltan.map(mat => mat.titulo).join(' · '),
                290, 121, { ancho: 420 });
        }

        // Marcador animado en el suelo al tocar/clicar un destino
        if (this.destinoRaton && this.estado === 'JUGANDO') {
            const pulsoDest = (this.relojTotal * 3) % 1;
            ctx.save();
            ctx.strokeStyle = 'rgba(16, 185, 129, ' + (1 - pulsoDest * 0.7) + ')';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.ellipse(this.destinoRaton.x, this.destinoRaton.y, 10 + pulsoDest * 14, 5 + pulsoDest * 7, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = 'rgba(16, 185, 129, 0.35)';
            ctx.beginPath();
            ctx.arc(this.destinoRaton.x, this.destinoRaton.y, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Árboles que se mecen con el viento
        if (!ilustrada) {
            this.dibujarArbol(ctx, 50, 310);
            this.dibujarArbol(ctx, 950, 310);
        }

        // Tachos de reciclaje en la plataforma superior
        this.tachos.forEach(t => this.dibujarTacho(ctx, t));

        // Estrella de poder
        if (this.estrellaPos) {
            const pulso = 1 + Math.sin(this.relojTotal * 6) * 0.1;
            const parpadea = this.vidaEstrella < 2 && Math.floor(this.relojTotal * 8) % 2 === 0;
            if (!parpadea) {
                this.dibujarEstrellaForma(ctx, this.estrellaPos.x, this.estrellaPos.y, 24 * pulso, '#FFD84D');
                ctx.fillStyle = '#2A2340';
                ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('¡PODER!', this.estrellaPos.x, this.estrellaPos.y + 40);
            }
        }

        if (this.tiempoPoderMision > 0 && this.movimientoDecorativo) {
            const t = this.relojTotal;
            for (let i = 0; i < 4; i++) {
                const onda = (t * 1.45 + i / 4) % 1;
                ctx.save();
                ctx.globalAlpha = (1 - onda) * .50;
                ctx.strokeStyle = '#FFF2AF';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.ellipse(this.jx, this.jy, 23 + 91 * onda, 8 + 39 * onda, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }
        }

        // Ordenamiento por profundidad Y (efecto 2.5D caricatura)
        const entidades = [];
        this.lodos.forEach(l => entidades.push({ tipo: 'lodo', y: l.y, obj: l }));
        this.monstruos.forEach(m => entidades.push({ tipo: 'monstruo', y: m.y, obj: m }));
        entidades.push({ tipo: 'jugador', y: this.jy });

        entidades.sort((a, b) => a.y - b.y);

        entidades.forEach(e => {
            if (e.tipo === 'lodo') this.dibujarLodo(ctx, e.obj);
            else if (e.tipo === 'monstruo') this.dibujarMonstruo(ctx, e.obj);
            else this.dibujarJugador(ctx);
        });

        // Bocadillos de diálogo de los monstruos
        for (const m of this.monstruos) {
            if (m.tiempoFrase > 0 && m.fraseActiva) {
                this.dibujarBocadillo(ctx, m.fraseActiva, m.x, m.y - 74);
            } else if (Math.hypot(m.x - this.jx, m.y - this.jy) < 130) {
                this.dibujarEtiquetaMonstruo(ctx, m.tipo.nombre, m.x, m.y - 85);
            }
        }

        // Estallidos de puntuación (+10, +20)
        for (const e of this.estallidos) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, e.vida);
            ctx.fillStyle = '#FFD84D';
            ctx.strokeStyle = '#2A2340';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(e.x, e.y, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#2A2340';
            ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(e.texto, e.x, e.y);
            ctx.restore();
        }

        // Indicador de Invasión y Mochila en el lateral inferior
        this.dibujarBarraInvasion(ctx);
        this.dibujarRanurasMochila(ctx);

        // Efecto ambiental climático para niveles maestros 11 (Viento Paracas) y 12 (Huacachina)
        if (this.nivelNumero === 11) {
            ctx.save();
            ctx.strokeStyle = 'rgba(253, 230, 138, 0.32)';
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            for (let i = 0; i < 12; i++) {
                const vx = ((this.relojTotal * 420 + i * 117) % (this.ESC_W + 180)) - 90 + this.ESC_X;
                const vy = this.ESC_Y + 40 + ((i * 63) % (this.ESC_H - 80));
                ctx.beginPath();
                ctx.moveTo(vx, vy);
                ctx.lineTo(vx + 55, vy + 10);
                ctx.stroke();
            }
            ctx.restore();
        } else if (this.nivelNumero === 12) {
            ctx.save();
            for (let i = 0; i < 8; i++) {
                const lx = this.ESC_X + 60 + ((i * 123 + Math.sin(this.relojTotal + i) * 35) % (this.ESC_W - 120));
                const ly = this.ESC_Y + 130 + ((i * 71 + Math.cos(this.relojTotal * 1.4 + i) * 24) % (this.ESC_H - 170));
                const alphaL = 0.25 + 0.35 * Math.abs(Math.sin(this.relojTotal * 2.5 + i));
                ctx.fillStyle = `rgba(250, 204, 21, ${alphaL.toFixed(2)})`;
                ctx.beginPath();
                ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }

    dibujarCielo(ctx, fase) {
        ctx.save();
        const cielos = [
            ['#0284C7', '#38BDF8', '#BAE6FD', '#E0F2FE'], // Mañana brillante
            ['#D97706', '#F59E0B', '#FDE68A', '#FFFBEB'], // Tarde dorada
            ['#312E81', '#7C3AED', '#C026D3', '#F97316'], // Atardecer en el desierto de Ica
            ['#0B0F19', '#0F172A', '#1E1B4B', '#312E81']  // Noche estrellada
        ];
        const colores = cielos[fase] || cielos[0];
        const grad = ctx.createLinearGradient(0, this.ESC_Y, 0, 222);
        grad.addColorStop(0, colores[0]);
        grad.addColorStop(0.35, colores[1]);
        grad.addColorStop(0.75, colores[2]);
        grad.addColorStop(1, colores[3]);
        ctx.fillStyle = grad;
        ctx.fillRect(this.ESC_X, this.ESC_Y, this.ESC_W, 116);

        // Estrellas titilantes si es de noche
        if (fase === 3) {
            ctx.fillStyle = '#FFFFFF';
            for (let i = 0; i < 24; i++) {
                const ex = this.ESC_X + 20 + ((i * 47) % (this.ESC_W - 40));
                const ey = this.ESC_Y + 8 + ((i * 29) % 85);
                const brillo = 0.4 + Math.sin(this.relojTotal * 4 + i) * 0.4;
                ctx.globalAlpha = brillo;
                ctx.beginPath();
                ctx.arc(ex, ey, i % 3 === 0 ? 1.8 : 1.2, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1.0;
        }

        // Dunas doradas lejanas de Huacachina en el horizonte de Ica
        // Capa lejana de dunas
        const colorDuna1 = fase === 3 ? '#1E1B4B' : (fase === 2 ? '#9A3412' : '#D97706');
        const colorDuna2 = fase === 3 ? '#0F172A' : (fase === 2 ? '#7C2D12' : '#B45309');

        ctx.fillStyle = colorDuna1;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.moveTo(this.ESC_X, 216);
        ctx.bezierCurveTo(160, 162, 320, 190, 480, 172);
        ctx.bezierCurveTo(620, 158, 760, 192, this.ESC_DER, 168);
        ctx.lineTo(this.ESC_DER, 216);
        ctx.lineTo(this.ESC_X, 216);
        ctx.closePath();
        ctx.fill();

        // Capa intermedia con aristas de viento
        ctx.fillStyle = colorDuna2;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(this.ESC_X, 216);
        ctx.bezierCurveTo(220, 185, 380, 168, 540, 194);
        ctx.bezierCurveTo(690, 210, 810, 174, this.ESC_DER, 192);
        ctx.lineTo(this.ESC_DER, 216);
        ctx.lineTo(this.ESC_X, 216);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1.0;

        // Sol o Luna con resplandor atmosférico
        if (fase === 3) {
            // Luna creciente con halo nocturno
            const lx = 880, ly = 146;
            const gradLuna = ctx.createRadialGradient(lx, ly, 4, lx, ly, 36);
            gradLuna.addColorStop(0, 'rgba(254, 240, 138, 0.35)');
            gradLuna.addColorStop(1, 'rgba(254, 240, 138, 0)');
            ctx.fillStyle = gradLuna;
            ctx.beginPath();
            ctx.arc(lx, ly, 36, 0, Math.PI * 2);
            ctx.fill();

            // Cuerpo de la luna
            ctx.fillStyle = '#FEF08A';
            ctx.beginPath();
            ctx.arc(lx, ly, 20, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = colores[1];
            ctx.beginPath();
            ctx.arc(lx + 8, ly - 4, 18, 0, Math.PI * 2);
            ctx.fill();
        } else {
            // Sol radiante con corona y rayos
            const sx = 880, sy = 146;
            const solColor = fase === 2 ? '#EA580C' : '#F59E0B';

            // Resplandor exterior
            const gradSol = ctx.createRadialGradient(sx, sy, 8, sx, sy, 46);
            gradSol.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
            gradSol.addColorStop(0.35, solColor);
            gradSol.addColorStop(1, 'rgba(245, 158, 11, 0)');
            ctx.fillStyle = gradSol;
            ctx.beginPath();
            ctx.arc(sx, sy, 46, 0, Math.PI * 2);
            ctx.fill();

            // Rayos del sol girando suavemente
            const numRayos = 10;
            const rot = this.relojTotal * 0.22;
            ctx.strokeStyle = solColor;
            ctx.lineWidth = 2.5;
            for (let i = 0; i < numRayos; i++) {
                const ang = rot + (i * Math.PI * 2) / numRayos;
                ctx.beginPath();
                ctx.moveTo(sx + Math.cos(ang) * 24, sy + Math.sin(ang) * 24);
                ctx.lineTo(sx + Math.cos(ang) * 34, sy + Math.sin(ang) * 34);
                ctx.stroke();
            }

            // Disco solar puro
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(sx, sy, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FEF08A';
            ctx.beginPath();
            ctx.arc(sx, sy, 14, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    dibujarCasa(ctx, cx, color) {
        // Fachada colonial iqueña con arquerías, molduras y campanario
        ctx.save();

        // 1. Sombra suave bajo el edificio
        ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
        ctx.beginPath();
        ctx.roundRect(cx - 56, 162, 112, 54, 4);
        ctx.fill();

        // 2. Muro colonial principal de adobe/ladrillo
        const gradMuro = ctx.createLinearGradient(cx, 156, cx, 214);
        gradMuro.addColorStop(0, color);
        gradMuro.addColorStop(1, this.oscurecerHex(color, 0.22));

        ctx.fillStyle = gradMuro;
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(cx - 52, 156, 104, 58, 4);
        ctx.fill();
        ctx.stroke();

        // Cornisa superior de piedra labrada
        ctx.fillStyle = '#FEF3C7';
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(cx - 56, 153, 112, 6, 2);
        ctx.fill();
        ctx.stroke();

        // 3. Tejado colonial de tejas curvas de arcilla de Ica
        const gradTecho = ctx.createLinearGradient(cx, 126, cx, 154);
        gradTecho.addColorStop(0, '#DC2626');
        gradTecho.addColorStop(0.5, '#B91C1C');
        gradTecho.addColorStop(1, '#7F1D1D');

        ctx.fillStyle = gradTecho;
        ctx.beginPath();
        ctx.moveTo(cx - 62, 154);
        ctx.lineTo(cx, 124);
        ctx.lineTo(cx + 62, 154);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Acanaladuras de las tejas coloniales
        ctx.strokeStyle = '#7F1D1D';
        ctx.lineWidth = 1.8;
        for (let i = -44; i <= 44; i += 14) {
            ctx.beginPath();
            ctx.moveTo(cx + i * 0.72, 138);
            ctx.lineTo(cx + i, 154);
            ctx.stroke();
        }

        // 4. Balcón colonial de madera de cedro torneada
        ctx.fillStyle = '#78350F';
        ctx.strokeStyle = '#451A03';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(cx - 26, 168, 52, 16, 2);
        ctx.fill();
        ctx.stroke();

        // Barandilla del balcón
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 1.4;
        for (let bx = cx - 20; bx <= cx + 20; bx += 8) {
            ctx.beginPath();
            ctx.moveTo(bx, 172);
            ctx.lineTo(bx, 183);
            ctx.stroke();
        }

        // Ventanal de arco de medio punto con luz interior cálida
        const gradLuzVentana = ctx.createRadialGradient(cx, 166, 1, cx, 166, 12);
        gradLuzVentana.addColorStop(0, '#FEF08A');
        gradLuzVentana.addColorStop(0.8, '#F59E0B');
        gradLuzVentana.addColorStop(1, '#B45309');

        ctx.fillStyle = gradLuzVentana;
        ctx.beginPath();
        ctx.arc(cx, 166, 10, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = '#451A03';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Portal de arquería en planta baja
        ctx.fillStyle = '#1E1B4B';
        ctx.beginPath();
        ctx.arc(cx, 202, 12, Math.PI, 0);
        ctx.lineTo(cx + 12, 214);
        ctx.lineTo(cx - 12, 214);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#451A03';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();
    }

    dibujarNube(ctx, x, y, s) {
        ctx.save();
        // Sombra inferior de la nube volumétrica
        ctx.fillStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.arc(x, y + 12 * s, 16 * s, 0, Math.PI * 2);
        ctx.arc(x + 22 * s, y + 3 * s, 22 * s, 0, Math.PI * 2);
        ctx.arc(x + 48 * s, y + 10 * s, 18 * s, 0, Math.PI * 2);
        ctx.fill();

        // Cuerpo blanco brillante de la nube
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x, y + 8 * s, 16 * s, 0, Math.PI * 2);
        ctx.arc(x + 22 * s, y - 2 * s, 22 * s, 0, Math.PI * 2);
        ctx.arc(x + 48 * s, y + 6 * s, 18 * s, 0, Math.PI * 2);
        ctx.fill();

        // Brillo superior dorado suave
        ctx.fillStyle = 'rgba(254, 243, 199, 0.45)';
        ctx.beginPath();
        ctx.arc(x + 24 * s, y - 4 * s, 14 * s, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    dibujarArbol(ctx, x, y) {
        // Palmera datilera de Ica elegante con tronco escamado y frondas en movimiento
        ctx.save();
        const viento = Math.sin(this.relojTotal * 2.4 + x * 0.05) * 5;

        // Sombra de la palmera en el suelo
        ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.beginPath();
        ctx.ellipse(x + 12, y + 2, 20, 6, 0.2, 0, Math.PI * 2);
        ctx.fill();

        // Tronco curvado con gradiente leñoso
        const copX = x + viento * 0.55;
        const copY = y - 92;

        ctx.strokeStyle = '#451A03';
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 6, y - 48, copX, copY);
        ctx.stroke();

        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 6, y - 48, copX, copY);
        ctx.stroke();

        // Anillos escamados de la corteza
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 1.8;
        for (let i = 1; i <= 7; i++) {
            const ty = y - i * 12;
            const ox = (i / 7) * (copX - x);
            ctx.beginPath();
            ctx.moveTo(x + ox - 6, ty);
            ctx.lineTo(x + ox + 6, ty);
            ctx.stroke();
        }

        // Racimo de dátiles maduros de color ámbar
        ctx.fillStyle = '#D97706';
        ctx.beginPath();
        ctx.arc(copX - 5, copY + 4, 4.5, 0, Math.PI * 2);
        ctx.arc(copX + 5, copY + 4, 4.5, 0, Math.PI * 2);
        ctx.arc(copX, copY + 8, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Frondas botánicas de palmera en abanico
        const coloresFronda = ['#14532D', '#15803D', '#16A34A', '#22C55E', '#4ADE80'];
        const angulos = [-2.4, -1.8, -1.2, -0.6, 0.0, 0.6, 1.2, 1.8, 2.4];

        angulos.forEach((ang, idx) => {
            const rad = ang + viento * 0.035;
            const len = 44 + (idx % 2) * 9;
            const destX = copX + Math.sin(rad) * len;
            const destY = copY - Math.cos(rad) * len * 0.52 + 6;

            // Nervadura de la fronda
            ctx.strokeStyle = coloresFronda[idx % coloresFronda.length];
            ctx.lineWidth = 3.6;
            ctx.beginPath();
            ctx.moveTo(copX, copY);
            ctx.quadraticCurveTo(copX + Math.sin(rad) * len * 0.5, copY - 16, destX, destY);
            ctx.stroke();

            // Foliolos laterales de la hoja de palmera
            ctx.strokeStyle = coloresFronda[(idx + 1) % coloresFronda.length];
            ctx.lineWidth = 1.5;
            for (let f = 0.3; f <= 0.9; f += 0.2) {
                const fx = copX + (destX - copX) * f;
                const fy = copY + (destY - copY) * f - 6 * (1 - f);
                ctx.beginPath();
                ctx.moveTo(fx, fy);
                ctx.lineTo(fx + 6 * Math.cos(rad), fy + 7);
                ctx.stroke();
            }
        });

        ctx.restore();
    }

    dibujarHojasAlViento(ctx, fase) {
        ctx.save();
        const viento = this.nivelNumero >= 11 ? 1.9 : 1;
        for (let i = 0; i < 13; i++) {
            const t = this.relojTotal + i * 3.77;
            const x = (13 * viento * t) % 1076 - 55;
            const y = 270 + i * 23 + Math.sin(t * 1.5) * 18;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(Math.sin(t * 1.9) + t * .4);
            ctx.globalAlpha = .41;
            ctx.fillStyle = fase === 3 ? '#A0AD75' : ['#AD7339', '#7C9347', '#C3A14F'][i % 3];
            ctx.beginPath();
            ctx.moveTo(-6, 0); ctx.quadraticCurveTo(0, -5, 7, 0);
            ctx.quadraticCurveTo(1, 4, -6, 0); ctx.fill();
            ctx.restore();
        }
        ctx.restore();
    }

    dibujarSombraSuelo(ctx, x, y, ancho, alto, fuerza = .44) {
        if (ancho <= 0) return;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, alto / ancho);
        const sombra = ctx.createRadialGradient(0, 0, 1, 0, 0, ancho);
        sombra.addColorStop(0, `rgba(39, 30, 31, ${fuerza})`);
        sombra.addColorStop(.55, `rgba(39, 30, 31, ${fuerza * .68})`);
        sombra.addColorStop(1, 'rgba(39, 30, 31, 0)');
        ctx.fillStyle = sombra;
        ctx.beginPath(); ctx.arc(0, 0, ancho, 0, 2 * Math.PI); ctx.fill();
        ctx.restore();
    }

    dibujarPlaza(ctx, ilustrada) {
        ctx.save();

        // 1. Explanada de la Plaza de Armas de Ica con pavimento colonial de terracota
        const gradPlaza = ctx.createLinearGradient(0, 214, 0, 564);
        gradPlaza.addColorStop(0, '#E8DCB8');
        gradPlaza.addColorStop(0.35, '#DEC8A0');
        gradPlaza.addColorStop(0.85, '#CFB284');
        gradPlaza.addColorStop(1, '#BFA070');

        if (!ilustrada) {
            ctx.fillStyle = gradPlaza;
            ctx.beginPath();
            ctx.roundRect(64, 214, 872, 350, 28);
            ctx.fill();
            ctx.strokeStyle = '#43362D';
            ctx.lineWidth = 3;
            ctx.stroke();
        }

        // 2. Rosetón / medallón geométrico central de adoquines coloniales
        const medX = 500, medY = 439;
        const relieve = ilustrada ? .62 : 1;
        ctx.strokeStyle = ilustrada ? 'rgba(111, 57, 37, 0.15)' : 'rgba(168, 142, 108, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(medX, medY, 120, 120 * relieve, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(medX, medY, 80, 80 * relieve, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(medX, medY, 40, 40 * relieve, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Rayos de la estrella de la plaza
        for (let r = 0; r < 8; r++) {
            const ang = (r * Math.PI) / 4;
            ctx.beginPath();
            ctx.moveTo(medX + Math.cos(ang) * 40, medY + Math.sin(ang) * 40 * relieve);
            ctx.lineTo(medX + Math.cos(ang) * 120, medY + Math.sin(ang) * 120 * relieve);
            ctx.stroke();
        }

        // Líneas horizontales de juntas de cantería
        ctx.strokeStyle = 'rgba(168, 142, 108, 0.28)';
        ctx.lineWidth = 1.5;
        for (let y = 260; !ilustrada && y <= 530; y += 46) {
            ctx.beginPath();
            ctx.moveTo(80, y);
            ctx.lineTo(920, y);
            ctx.stroke();
        }

        // 3. Faroles coloniales clásicos de hierro forjado en las esquinas de la plaza
        const dibujarFarolColonial = (fx, fy) => {
            // Sombra en el suelo
            ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
            ctx.beginPath();
            ctx.ellipse(fx, fy + 4, 12, 5, 0, 0, Math.PI * 2);
            ctx.fill();

            // Poste de hierro negro
            ctx.fillStyle = '#0F172A';
            ctx.fillRect(fx - 2.5, fy - 58, 5, 58);

            // Base moldurada
            ctx.beginPath();
            ctx.roundRect(fx - 7, fy - 6, 14, 8, 2);
            ctx.fill();

            // Farol de 4 caras con vidrio cálido
            ctx.fillStyle = '#0F172A';
            ctx.beginPath();
            ctx.roundRect(fx - 9, fy - 76, 18, 6, 2); // Sombrerete
            ctx.fill();

            // Luz interior brillante
            const gradFarol = ctx.createRadialGradient(fx, fy - 66, 1, fx, fy - 66, 26);
            gradFarol.addColorStop(0, '#FFFBEB');
            gradFarol.addColorStop(0.35, '#FDE047');
            gradFarol.addColorStop(1, 'rgba(250, 204, 21, 0)');
            ctx.fillStyle = gradFarol;
            ctx.beginPath();
            ctx.arc(fx, fy - 66, 26, 0, Math.PI * 2);
            ctx.fill();

            // Vidrio del farol
            ctx.fillStyle = '#FEF08A';
            ctx.fillRect(fx - 6, fy - 70, 12, 12);
            ctx.strokeStyle = '#0F172A';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(fx - 6, fy - 70, 12, 12);
        };
        dibujarFarolColonial(110, 290);
        dibujarFarolColonial(890, 290);

        // 4. Plataforma central elevada de granito pulido para la estación de reciclaje
        const platX = 286, platY = 214, platW = 428, platH = 110;

        // Sombra de la plataforma
        ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
        ctx.beginPath();
        ctx.roundRect(platX - 2, platY + 4, platW + 4, platH + 8, 20);
        ctx.fill();

        // Zócalo de granito
        const gradPlat = ctx.createLinearGradient(0, platY, 0, platY + platH);
        gradPlat.addColorStop(0, '#DCC5A7');
        gradPlat.addColorStop(0.27, '#B39A80');
        gradPlat.addColorStop(0.87, '#786455');
        gradPlat.addColorStop(1, '#53473C');

        ctx.fillStyle = gradPlat;
        ctx.beginPath();
        ctx.roundRect(platX, platY, platW, platH, 18);
        ctx.fill();

        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Moldura dorada de demarcación "ZONA DE RECICLAJE ESCOLAR"
        ctx.strokeStyle = '#F4BF69';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(platX + 4, platY + 4, platW - 8, platH - 8, 14);
        ctx.stroke();

        // Brillo superior biselado de mármol
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(platX + 6, platY + 6, platW - 12, 8, 4);
        ctx.stroke();

        ctx.restore();
    }

    dibujarTacho(ctx, t) {
        ctx.save();
        if (t.temblor > 0) {
            ctx.translate(Math.sin(t.temblor * 60) * 5, 0);
        }

        // Halo guía sobre el tacho que corresponde al siguiente residuo de la mochila
        if (this.mochila.length > 0 && this.mochila[0].material === t.material.id) {
            const pulsoG = 0.5 + 0.5 * Math.sin(this.relojTotal * 6);
            ctx.save();
            ctx.strokeStyle = t.material.color;
            ctx.lineWidth = 2.5 + pulsoG * 1.5;
            ctx.beginPath();
            ctx.roundRect(t.x - 4, t.y - 4, t.w + 8, t.h + 8, 16);
            ctx.stroke();

            // Pequeña flecha flotante indicadora "AQUÍ"
            const arrowY = t.y - 18 - Math.sin(this.relojTotal * 7) * 4;
            ctx.fillStyle = t.material.color;
            ctx.beginPath();
            ctx.moveTo(t.x + t.w / 2, arrowY + 8);
            ctx.lineTo(t.x + t.w / 2 - 6, arrowY);
            ctx.lineTo(t.x + t.w / 2 + 6, arrowY);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        // 1. Brillo aureolar y partículas estelares al depositar residuos correctamente
        if (t.brillo > 0) {
            const resplandor = ctx.createRadialGradient(t.x + t.w / 2, t.y + t.h / 2, 8, t.x + t.w / 2, t.y + t.h / 2, 85);
            resplandor.addColorStop(0, 'rgba(251, 191, 36, 0.75)');
            resplandor.addColorStop(0.5, 'rgba(245, 158, 11, 0.35)');
            resplandor.addColorStop(1, 'rgba(245, 158, 11, 0)');
            ctx.fillStyle = resplandor;
            ctx.beginPath();
            ctx.arc(t.x + t.w / 2, t.y + t.h / 2, 85, 0, Math.PI * 2);
            ctx.fill();

            // Destellos de estrellas celebratorias
            ctx.fillStyle = '#FFFFFF';
            for (let e = 0; e < 6; e++) {
                const ang = (e * Math.PI) / 3 + this.relojTotal * 3;
                const ex = t.x + t.w / 2 + Math.cos(ang) * 55;
                const ey = t.y + t.h / 2 + Math.sin(ang) * 45;
                this.dibujarEstrellaForma(ctx, ex, ey, 4.5, '#FDE047');
            }
        }

        // 2. Anillo de progreso cuando el alumno espera frente al tacho
        if (t === this.tachoFrente && this.mochila.length > 0 && !this.entregaHecha) {
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(t.x + t.w / 2, t.y + t.h + 14, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, this.esperaTacho / this.ESPERA_TACHO));
            ctx.stroke();
        }

        // 3. Sombra de contacto en la base del tacho
        this.dibujarSombraSuelo(ctx, t.x + t.w / 2, t.y + t.h + 4, t.w / 2 + 8, 12);

        const imagen = this.spritesPlaza[t.material.id.toLowerCase()];
        if (imagen.naturalWidth) {
            this.dibujarTachoIlustrado(ctx, t, imagen);
            ctx.restore();
            return;
        }

        // 4. Cuerpo cilíndrico del tacho con acabado metálico/plástico premium
        const gradCuerpo = ctx.createLinearGradient(t.x, 0, t.x + t.w, 0);
        gradCuerpo.addColorStop(0, this.aclararHex(t.material.color, 0.35));
        gradCuerpo.addColorStop(0.25, this.aclararHex(t.material.color, 0.15));
        gradCuerpo.addColorStop(0.6, t.material.color);
        gradCuerpo.addColorStop(1, this.oscurecerHex(t.material.color, 0.38));

        ctx.fillStyle = gradCuerpo;
        ctx.beginPath();
        ctx.roundRect(t.x, t.y + 12, t.w, t.h - 12, 14);
        ctx.fill();

        // Contorno nítido del cuerpo
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.8;
        ctx.stroke();

        // Franja vertical de brillo especular
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.beginPath();
        ctx.roundRect(t.x + 8, t.y + 14, 7, t.h - 18, 3);
        ctx.fill();

        // 5. Tapa abovedada moderna con ranura aerodinámica
        const gradTapa = ctx.createLinearGradient(t.x, 0, t.x + t.w, 0);
        gradTapa.addColorStop(0, '#64748B');
        gradTapa.addColorStop(0.35, '#334155');
        gradTapa.addColorStop(0.7, '#1E293B');
        gradTapa.addColorStop(1, '#0F172A');

        ctx.fillStyle = gradTapa;
        ctx.beginPath();
        ctx.roundRect(t.x - 4, t.y, t.w + 8, 17, 8);
        ctx.fill();
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Ranura oscura para depositar residuos
        ctx.fillStyle = '#020617';
        ctx.beginPath();
        ctx.roundRect(t.x + 14, t.y + 5, t.w - 28, 7, 3.5);
        ctx.fill();

        // 6. Placa frontal blanca esmaltada con logotipo de reciclaje
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(t.x + 8, t.y + 25, t.w - 16, 36, 8);
        ctx.fill();
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Símbolo oficial de reciclaje (3 flechas en bucle Möbius)
        const icX = t.x + 22, icY = t.y + 43;
        ctx.strokeStyle = t.material.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(icX, icY, 7, 0, Math.PI * 1.6);
        ctx.stroke();
        ctx.fillStyle = t.material.color;
        ctx.beginPath();
        ctx.arc(icX, icY - 7, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Nombre del tacho con tipografía nítida
        ctx.fillStyle = '#0F172A';
        ctx.font = '900 14px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(t.material.titulo, t.x + 35, t.y + 43);

        // Subtítulo con ejemplos curriculares
        ctx.fillStyle = '#475569';
        ctx.font = '800 9.5px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(t.material.ejemplos.toUpperCase(), t.x + t.w / 2, t.y + 72);

        ctx.restore();
    }

    dibujarTachoIlustrado(ctx, t, imagen) {
        ctx.drawImage(imagen, t.x - 3, t.y - 13, t.w + 6, t.h + 16);
        const fuente = '#20383D';
        const franja = ctx.createLinearGradient(0, t.y + 20, 0, t.y + 67);
        franja.addColorStop(0, '#FFF6D6');
        franja.addColorStop(1, '#DAC49D');
        ctx.fillStyle = franja;
        ctx.strokeStyle = '#6D533B';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.roundRect(t.x + 11, t.y + 24, t.w - 21, 39, 5);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = fuente;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '900 15.5px system-ui, sans-serif';
        ctx.fillText(t.material.titulo, t.x + t.w / 2, t.y + 37, t.w - 28);
        ctx.font = '750 9px system-ui, sans-serif';
        ctx.fillText(t.material.ejemplos, t.x + t.w / 2, t.y + 53, t.w - 28);
    }

    dibujarJugadorIlustrado(ctx, perfil) {
        const parado = this.relojTotal * 2.5;
        const paso = this.caminando ? this.animPaso : parado;
        const salto = this.caminando ? Math.abs(Math.sin(paso)) * 4.7 : Math.sin(parado) * .75;
        const alto = 111 + (this.caminando ? Math.sin(paso * 2) * 2.8 : 0);
        const zancada = this.caminando && this.movimientoDecorativo ? Math.sin(paso) * 3.8 : 0;
        ctx.save();
        ctx.translate(2, -salto);
        if (this.caminando) ctx.rotate(Math.sin(paso) * .057);
        LimpiezaMonstruosa.dibujarAspecto(ctx, this.spritesPlaza.jugador, perfil, alto, zancada, Math.sin(this.relojTotal * 8) * 7);
        ctx.restore();
    }

    static dibujarAspecto(ctx, imagen, perfil, alto = 111, zancada = 0, viento = 0) {
        const ancho = alto * imagen.naturalWidth / imagen.naturalHeight;
        const izquierda = -ancho * .53;
        ctx.save();
        if (perfil?.accesorio === 'CAPA') {
            const tela = ctx.createLinearGradient(-44, -68, 4, -23);
            tela.addColorStop(0, '#50D0A3'); tela.addColorStop(1, '#09524E');
            ctx.fillStyle = tela;
            ctx.strokeStyle = '#1C523F';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-5, -62);
            ctx.bezierCurveTo(-27 + viento, -53, -33 - viento, -43, -49, -27);
            ctx.bezierCurveTo(-34, -21, -10, -35, 6, -50);
            ctx.closePath(); ctx.fill(); ctx.stroke();
        }

        if (zancada) {
            const corte = Math.round(imagen.naturalHeight * .77);
            const franja = imagen.naturalHeight - corte;
            const mitad = Math.floor(imagen.naturalWidth * .55);
            const anchoIzquierdo = ancho * mitad / imagen.naturalWidth;
            const altoFranja = alto * franja / imagen.naturalHeight;
            ctx.drawImage(imagen, 0, 0, imagen.naturalWidth, corte,
                izquierda, -alto, ancho, alto - altoFranja);
            ctx.drawImage(imagen, 0, corte, mitad, franja,
                izquierda + zancada * .44, -altoFranja, anchoIzquierdo, altoFranja - Math.max(0, zancada));
            ctx.drawImage(imagen, mitad, corte, imagen.naturalWidth - mitad, franja,
                izquierda + anchoIzquierdo - zancada * .44, -altoFranja, ancho - anchoIzquierdo, altoFranja - Math.max(0, -zancada));
        } else ctx.drawImage(imagen, izquierda, -alto, ancho, alto);
        if (perfil?.polo && COLORES_POLO[perfil.polo]) {
            ctx.save();
            ctx.translate(izquierda, -alto);
            ctx.scale(ancho / 100, alto / 100);
            ctx.globalCompositeOperation = 'multiply';
            ctx.fillStyle = COLORES_POLO[perfil.polo].color;
            ctx.fill(LimpiezaMonstruosa.siluetaPolo);
            ctx.restore();
        }
        ctx.translate(izquierda, -alto);
        ctx.scale(ancho / 155, alto / 320);
        LimpiezaMonstruosa.dibujarAccesorioIlustrado(ctx, perfil?.accesorio);
        ctx.restore();
    }

    // Los trazos comparten las coordenadas del personaje ilustrado de 155 × 320.
    static formasAccesorios = Object.fromEntries(Object.entries({
        GORRA: [
            ['M39 39C40 24 54 10 70 5C88 -2 107 0 117 12C124 20 126 28 127 35C107 34 94 42 76 46C61 49 48 46 39 39Z', '#c83d38', '#662c28'],
            ['M43 36C47 22 63 11 77 7C87 4 97 5 104 9C87 7 71 18 64 35C56 39 50 38 43 36Z', '#e96850'],
            ['M76 45C91 36 109 32 127 33C139 32 146 33 147 36C148 40 135 44 122 44C106 43 95 50 81 49Z', '#a82e2c', '#662c28'],
            ['M82 45C96 38 114 34 129 35Q139 34 143 36C133 39 117 39 105 42C95 44 90 47 82 45Z', '#e16752'],
            ['M103 14Q109 16 113 23Q108 22 104 23Z', '#f9d2a3']
        ],
        VISERA: [
            ['M43 43Q67 31 91 31Q111 29 126 29L130 35Q111 35 94 39Q64 40 47 50Z', '#25698f', '#193c53'],
            ['M79 41Q105 32 128 33Q146 31 149 36Q149 42 132 45Q106 42 83 49Z', '#2c83b3', '#193c53'],
            ['M89 43Q117 34 140 36Q133 39 119 39Q104 39 89 43Z', '#83c8dc']
        ],
        LENTES: [
            ['M54 60L75 54M101 55Q105 52 111 55', null, '#533624'],
            ['M75 53Q87 49 100 53L99 61Q97 68 87 68Q77 66 75 61Z', '#344d59b8', '#613f29'],
            ['M110 53Q118 51 126 54L125 61Q123 67 117 67Q112 66 111 62Z', '#344d59b8', '#613f29'],
            ['M80 55L90 53M114 55L120 54', null, '#ffe5ba']
        ],
        AUDIFONOS: [
            ['M48 62C43 45 44 23 62 12C82 -2 101 3 114 17L118 24L113 28C105 14 95 10 85 11C65 13 53 29 55 56L56 65Z', '#423758', '#252237'],
            ['M49 54Q58 51 63 58L65 68Q65 76 58 78Q49 78 45 70L44 61Q44 57 49 54Z', '#674691', '#252237'],
            ['M49 58Q53 56 56 60L59 69Q58 74 54 74Q50 74 48 68L46 63Q46 60 49 58Z', '#a381be']
        ],
        SOMBRERO: [
            ['M43 25Q48 15 55 12Q58 4 67 2Q77 0 85 5Q99 0 109 7Q116 12 122 26Q91 36 43 25Z', '#d4a05b', '#684831'],
            ['M62 7Q75 0 86 8Q101 3 108 10L114 20Q92 14 66 24Z', '#e9bc79'],
            ['M45 23Q78 23 117 18L122 24Q88 31 44 28Z', '#73527e'],
            ['M17 34Q37 25 60 26Q94 25 117 22Q143 22 149 28Q151 36 132 39Q93 38 65 45Q29 48 17 40Q13 37 17 34Z', '#ddb274', '#684831'],
            ['M24 35Q51 29 76 30Q111 24 139 27Q118 31 97 34Q62 40 33 39Z', '#f0c98e']
        ],
        CORONA: [
            ['M46 42Q78 32 104 28Q119 26 130 28', null, '#5f4b29'],
            ['M47 40Q46 27 36 24Q35 38 47 40ZM59 38Q63 24 55 16Q47 28 59 38ZM73 35Q80 24 75 13Q64 24 73 35ZM90 32Q98 20 94 10Q83 19 90 32ZM107 29Q116 23 117 14Q103 17 107 29ZM120 29Q129 24 135 20Q137 28 120 29Z', '#86a951', '#475e32'],
            ['M57 39Q64 32 72 39Q64 46 57 39ZM79 33Q88 29 95 34Q88 41 79 33ZM102 29Q113 27 121 32Q112 38 102 29Z', '#c4b65e', '#666633']
        ],
        CAPA: [
            ['M97 113Q103 108 109 114Q112 120 105 125Q98 126 96 120Z', '#d7ab59', '#5c522c'],
            ['M101 115Q106 112 107 117Q106 122 102 122Q98 119 101 115Z', '#3a846e']
        ]
    }).map(([id, piezas]) =>
        [id, piezas.map(([trazo, relleno, borde]) => ({ forma: new Path2D(trazo), relleno, borde }))]));

    static dibujarAccesorioIlustrado(ctx, id) {
        const piezas = LimpiezaMonstruosa.formasAccesorios[id];
        if (!piezas) return;
        ctx.lineWidth = 1.7;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        for (const { forma, relleno, borde } of piezas) {
            if (relleno) {
                ctx.fillStyle = relleno;
                ctx.fill(forma);
            }
            if (borde) {
                ctx.strokeStyle = borde;
                ctx.stroke(forma);
            }
        }
    }

    dibujarJugador(ctx) {
        if (this.invulnerable > 0 && Math.floor(this.relojTotal * 12) % 2 === 0) return;

        // Aura dorada pulsante cuando tiene la estrella de poder
        if (this.tiempoPoder > 0) {
            const rad = 48 + Math.sin(this.relojTotal * 10) * 5;
            const gradPoder = ctx.createRadialGradient(this.jx, this.jy - 40, 10, this.jx, this.jy - 40, rad);
            gradPoder.addColorStop(0, 'rgba(254, 240, 138, 0.8)');
            gradPoder.addColorStop(0.6, 'rgba(251, 191, 36, 0.4)');
            gradPoder.addColorStop(1, 'rgba(251, 191, 36, 0)');
            ctx.fillStyle = gradPoder;
            ctx.beginPath();
            ctx.arc(this.jx, this.jy - 40, rad, 0, Math.PI * 2);
            ctx.fill();
        }

        this.dibujarSombraSuelo(ctx, this.jx, this.jy + 1, 33, 12);

        ctx.save();
        ctx.translate(this.jx, this.jy);
        if (!this.mirandoDerecha) ctx.scale(-1, 1);
        const perfil = window.storageEco?.obtenerPerfil();
        if (this.spritesPlaza.jugador.naturalWidth) {
            this.dibujarJugadorIlustrado(ctx, perfil);
            ctx.restore();
            return;
        }

        const paso = this.caminando ? Math.sin(this.animPaso) * 7 : 0;
        const bob = this.caminando ? Math.abs(Math.sin(this.animPaso * 2)) * 3 : 0;

        // Piernas con jeans azul oscuro
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.8;
        ctx.fillStyle = '#1E3A8A';

        // Pierna izquierda
        ctx.beginPath();
        ctx.roundRect(-8, -26 - bob, 7, 22 + paso * 0.4, 3);
        ctx.fill();
        ctx.stroke();

        // Pierna derecha
        ctx.beginPath();
        ctx.roundRect(2, -26 - bob, 7, 22 - paso * 0.4, 3);
        ctx.fill();
        ctx.stroke();

        // Zapatillas deportivas con suela blanca y cuerpo colorido
        const dibujarZapato = (zx, zy) => {
            // Suela de goma blanca
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.roundRect(zx - 2, zy + 2, 14, 5, 2);
            ctx.fill();
            ctx.stroke();
            // Empeine azul
            ctx.fillStyle = '#2563EB';
            ctx.beginPath();
            ctx.roundRect(zx - 2, zy - 4, 13, 7, 3);
            ctx.fill();
            ctx.stroke();
        };

        dibujarZapato(-9, -6 - bob + paso * 0.4);
        dibujarZapato(2, -6 - bob - paso * 0.4);

        // Capa de héroe ondeando en la espalda (si está equipada)
        if (perfil && perfil.accesorio === 'CAPA') {
            const flutter = Math.sin((this.tiempoJuego || 0) * 8) * 3.5;
            ctx.fillStyle = '#10B981';
            ctx.strokeStyle = '#1E293B';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(-6, -54 - bob);
            ctx.quadraticCurveTo(-26 + flutter, -38 - bob, -28 + flutter * 1.5, -12 - bob);
            ctx.quadraticCurveTo(-14, -18 - bob, -2, -22 - bob);
            ctx.quadraticCurveTo(-2, -45 - bob, -2, -54 - bob);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Pliegue sombreado
            ctx.strokeStyle = '#059669';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-10, -48 - bob);
            ctx.quadraticCurveTo(-20 + flutter, -30 - bob, -22 + flutter, -14 - bob);
            ctx.stroke();
        }

        // Mochila de reciclaje en la espalda (volumétrica con bolsillo)
        ctx.fillStyle = '#059669';
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-24, -58 - bob, 16, 32, 6);
        ctx.fill();
        ctx.stroke();

        // Bolsillo con cremallera
        ctx.fillStyle = '#047857';
        ctx.beginPath();
        ctx.roundRect(-22, -44 - bob, 12, 14, 3);
        ctx.fill();
        ctx.stroke();

        // Tirante de la mochila
        ctx.strokeStyle = '#047857';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-10, -54 - bob);
        ctx.lineTo(-4, -32 - bob);
        ctx.stroke();

        // Monstruos atrapados asomándose por la mochila
        if (this.mochila.length > 0) {
            ctx.fillStyle = '#F43F5E';
            ctx.beginPath();
            ctx.arc(-16, -64 - bob, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // Ojitos curiosos
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(-18, -65 - bob, 2, 0, Math.PI * 2);
            ctx.arc(-14, -65 - bob, 2, 0, Math.PI * 2);
            ctx.fill();
        }

        // Torso / Polo del estudiante
        const poloInfo = COLORES_POLO[perfil ? (perfil.polo || 0) : 0] || COLORES_POLO[0];

        const gradPolo = ctx.createLinearGradient(0, -60, 0, -26);
        gradPolo.addColorStop(0, poloInfo.color);
        gradPolo.addColorStop(1, this.oscurecerHex(poloInfo.color, 0.25));

        ctx.fillStyle = gradPolo;
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-10, -58 - bob, 22, 34, 6);
        ctx.fill();
        ctx.stroke();

        // Cuello de polo
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(-4, -58 - bob);
        ctx.lineTo(0, -50 - bob);
        ctx.lineTo(4, -58 - bob);
        ctx.stroke();

        // Brazo balanceándose
        ctx.fillStyle = '#FAD4B2';
        ctx.beginPath();
        ctx.roundRect(4, -52 - bob, 6, 18, 3);
        ctx.fill();
        ctx.stroke();

        // Cabeza con volumen y mejillas sonrosadas
        const gradPiel = ctx.createRadialGradient(2, -76 - bob, 4, 1, -74 - bob, 18);
        gradPiel.addColorStop(0, '#FFE8D6');
        gradPiel.addColorStop(0.8, '#FAD4B2');
        gradPiel.addColorStop(1, '#F3B892');

        ctx.fillStyle = gradPiel;
        ctx.beginPath();
        ctx.arc(1, -74 - bob, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Rubor en las mejillas
        ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
        ctx.beginPath();
        ctx.arc(8, -70 - bob, 4, 0, Math.PI * 2);
        ctx.fill();

        // Cabello con mechones y volumen 3D
        ctx.fillStyle = '#451A03';
        ctx.beginPath();
        ctx.arc(1, -78 - bob, 18, Math.PI * 0.9, Math.PI * 2.1);
        ctx.fill();
        ctx.stroke();

        // Mechón frontal
        ctx.beginPath();
        ctx.moveTo(4, -84 - bob);
        ctx.quadraticCurveTo(14, -86 - bob, 15, -77 - bob);
        ctx.quadraticCurveTo(8, -76 - bob, 4, -84 - bob);
        ctx.fill();

        // Ojo anime grande y expresivo
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(8, -74 - bob, 4, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Iris castaño y pupila
        ctx.fillStyle = '#78350F';
        ctx.beginPath();
        ctx.arc(9, -74 - bob, 2.8, 0, Math.PI * 2);
        ctx.fill();

        // Doble destello de luz en el ojo
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(8, -76 - bob, 1.4, 0, Math.PI * 2);
        ctx.arc(10, -73 - bob, 0.7, 0, Math.PI * 2);
        ctx.fill();

        // Ceja alegre
        ctx.strokeStyle = '#451A03';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(8, -80 - bob, 4, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();

        // Sonrisa
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(7, -67 - bob, 3.5, 0.2, Math.PI - 0.2);
        ctx.stroke();

        // Accesorio equipado
        LimpiezaMonstruosa.dibujarAccesorio(ctx, perfil ? perfil.accesorio : 'NINGUNO', bob);

        ctx.restore();
    }

    static dibujarAccesorio(ctx, idAccesorio, bob = 0) {
        if (!idAccesorio || idAccesorio === 'NINGUNO') return;

        if (idAccesorio === 'GORRA') {
            ctx.fillStyle = '#DC2626';
            ctx.strokeStyle = '#1E293B';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(1, -86 - bob, 17, Math.PI * 0.9, Math.PI * 2.1);
            ctx.fill();
            ctx.stroke();
            // Visera deportiva
            ctx.beginPath();
            ctx.roundRect(8, -83 - bob, 17, 5, 2);
            ctx.fill();
            ctx.stroke();
            // Emblema deportivo blanco
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(5, -84 - bob, 2.2, 0, Math.PI * 2);
            ctx.fill();
        } else if (idAccesorio === 'LENTES') {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
            ctx.strokeStyle = '#FBBF24';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(3, -79 - bob, 14, 10, 3);
            ctx.fill();
            ctx.stroke();
            // Destello reflejo en el lente
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(6, -77 - bob);
            ctx.lineTo(10, -73 - bob);
            ctx.stroke();
        } else if (idAccesorio === 'AUDIFONOS') {
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(1, -78 - bob, 19, Math.PI, Math.PI * 2);
            ctx.stroke();
            // Almohadilla superior
            ctx.strokeStyle = '#7C3AED';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.arc(1, -78 - bob, 19, Math.PI * 1.25, Math.PI * 1.75);
            ctx.stroke();
            // Almohadilla lateral
            ctx.fillStyle = '#EF4444';
            ctx.strokeStyle = '#1E293B';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(-3, -76 - bob, 10, 14, 4);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#7C3AED';
            ctx.beginPath();
            ctx.roundRect(-1, -74 - bob, 6, 10, 2);
            ctx.fill();
        } else if (idAccesorio === 'SOMBRERO') {
            // Copa del sombrero tradicional de ala ancha de Ica
            ctx.fillStyle = '#FDE68A';
            ctx.strokeStyle = '#1E293B';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.roundRect(-8, -98 - bob, 18, 14, [6, 6, 0, 0]);
            ctx.fill();
            ctx.stroke();
            // Cinta morada del Señor de Luren
            ctx.fillStyle = '#7C3AED';
            ctx.beginPath();
            ctx.roundRect(-8, -88 - bob, 18, 4, 1);
            ctx.fill();
            ctx.stroke();
            // Ala ancha protectora solar
            ctx.fillStyle = '#FBBF24';
            ctx.beginPath();
            ctx.ellipse(1, -84 - bob, 24, 6.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        } else if (idAccesorio === 'VISERA') {
            // Banda frontal
            ctx.fillStyle = '#2563EB';
            ctx.strokeStyle = '#1E293B';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.roundRect(-7, -82 - bob, 17, 5, 2);
            ctx.fill();
            ctx.stroke();
            // Ala curvada hacia adelante
            ctx.fillStyle = '#3B82F6';
            ctx.beginPath();
            ctx.ellipse(12, -80 - bob, 14, 4.5, 0.15, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // Franja blanca deportiva
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(3, -79.5 - bob, 1.8, 0, Math.PI * 2);
            ctx.fill();
        } else if (idAccesorio === 'CAPA') {
            // Broche pectoral con gema verde
            ctx.fillStyle = '#F59E0B';
            ctx.strokeStyle = '#1E293B';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, -54 - bob, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#10B981';
            ctx.beginPath();
            ctx.arc(0, -54 - bob, 2, 0, Math.PI * 2);
            ctx.fill();
        } else if (idAccesorio === 'CORONA') {
            ctx.fillStyle = '#FBBF24';
            ctx.strokeStyle = '#1E293B';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-10, -90 - bob);
            ctx.lineTo(-12, -102 - bob);
            ctx.lineTo(-5, -96 - bob);
            ctx.lineTo(1, -106 - bob);
            ctx.lineTo(7, -96 - bob);
            ctx.lineTo(14, -102 - bob);
            ctx.lineTo(12, -90 - bob);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Gemas esmeralda y rubí
            ctx.fillStyle = '#10B981';
            ctx.beginPath();
            ctx.arc(1, -98 - bob, 2.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#EF4444';
            ctx.beginPath();
            ctx.arc(-5, -94 - bob, 1.6, 0, Math.PI * 2);
            ctx.arc(7, -94 - bob, 1.6, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    dibujarMonstruo(ctx, m) {
        ctx.save();
        ctx.translate(m.x, m.y);

        // Aura resplandeciente para el monstruo dorado especial
        if (m.esDorado) {
            ctx.save();
            const pulsoDorado = 1 + 0.12 * Math.sin(this.relojTotal * 8);
            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.arc(0, -32, 28 * pulsoDorado, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
            ctx.fill();
            ctx.restore();
        }

        this.dibujarSombraSuelo(ctx, 0, 1, 25 * m.aparicion, 9, .43);

        const s = m.aparicion;
        ctx.scale(s, s);
        const imagen = this.spritesPlaza[m.tipo.id.toLowerCase()];
        if (imagen?.naturalWidth) {
            const oscilacion = Math.sin(m.anim);
            const salto = Math.abs(oscilacion) * 3.3;
            const alto = 68 + oscilacion * 2;
            const ancho = Math.min(76, alto * imagen.naturalWidth / imagen.naturalHeight);
            ctx.translate(0, -salto);
            ctx.rotate(oscilacion * .073);
            if (Math.cos(m.angulo) < 0) ctx.scale(-1, 1);
            if (m.esDorado) {
                ctx.shadowColor = '#FFE379';
                ctx.shadowBlur = 12;
            }
            ctx.drawImage(imagen, -ancho / 2, -alto, ancho, alto);
            ctx.restore();
            return;
        }

        const paso = Math.sin(m.anim) * 5;
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2.5;

        // Patitas animadas con zapatillas cómicas
        ctx.beginPath();
        ctx.moveTo(-8, -8);
        ctx.lineTo(-11 + paso, 0);
        ctx.moveTo(8, -8);
        ctx.lineTo(11 - paso, 0);
        ctx.stroke();

        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.ellipse(-12 + paso, 0, 5, 3, 0, 0, Math.PI * 2);
        ctx.ellipse(12 - paso, 0, 5, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Renderizado volumétrico según la especie del monstruo
        if (m.tipo.id === 'BOTELLIN') {
            // Botellín de plástico PET translúcido con brillo curvo
            const gradBotella = ctx.createLinearGradient(-14, 0, 14, 0);
            gradBotella.addColorStop(0, '#7DD3FC');
            gradBotella.addColorStop(0.3, '#38BDF8');
            gradBotella.addColorStop(1, '#0284C7');

            ctx.fillStyle = gradBotella;
            ctx.beginPath();
            ctx.roundRect(-13, -50, 26, 42, 8);
            ctx.fill();
            ctx.stroke();

            // Reflejo blanco curvo de plástico
            ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
            ctx.beginPath();
            ctx.roundRect(-10, -46, 4, 34, 2);
            ctx.fill();

            // Tapa de botella
            ctx.fillStyle = '#EF4444';
            ctx.beginPath();
            ctx.roundRect(-7, -60, 14, 11, 3);
            ctx.fill();
            ctx.stroke();
        } else if (m.tipo.id === 'CAJETON') {
            // Caja de cartón corrugado kraft con textura y solapas
            const gradCaja = ctx.createLinearGradient(-18, 0, 18, 0);
            gradCaja.addColorStop(0, '#D97706');
            gradCaja.addColorStop(0.5, '#B45309');
            gradCaja.addColorStop(1, '#78350F');

            ctx.fillStyle = gradCaja;
            ctx.beginPath();
            ctx.roundRect(-18, -44, 36, 36, 4);
            ctx.fill();
            ctx.stroke();

            // Cinta de embalaje
            ctx.fillStyle = 'rgba(254, 243, 199, 0.7)';
            ctx.fillRect(-6, -44, 12, 36);

            // Símbolo de reciclaje impreso
            ctx.strokeStyle = '#15803D';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, -18, 6, 0, Math.PI * 2);
            ctx.stroke();
        } else if (m.tipo.id === 'LATOX') {
            // Lata de aluminio metálica brillante
            const gradLata = ctx.createLinearGradient(-14, 0, 14, 0);
            gradLata.addColorStop(0, '#FCA5A5');
            gradLata.addColorStop(0.3, '#FFFFFF');
            gradLata.addColorStop(0.6, '#EF4444');
            gradLata.addColorStop(1, '#991B1B');

            ctx.fillStyle = gradLata;
            ctx.beginPath();
            ctx.roundRect(-14, -46, 28, 38, 7);
            ctx.fill();
            ctx.stroke();

            // Anillo pull-tab en la cabeza
            ctx.strokeStyle = '#CBD5E1';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, -52, 6, 0, Math.PI * 2);
            ctx.stroke();
        } else if (m.tipo.id === 'VASITO') {
            // Vaso descartable estriado
            ctx.fillStyle = '#F8FAFC';
            ctx.beginPath();
            ctx.moveTo(-16, -48);
            ctx.lineTo(16, -48);
            ctx.lineTo(11, -10);
            ctx.lineTo(-11, -10);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Pajilla / sorbete de colores
            ctx.strokeStyle = '#F43F5E';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(3, -48);
            ctx.lineTo(10, -62);
            ctx.stroke();
        } else if (m.tipo.id === 'PERIODICON') {
            // Periódico doblado
            ctx.fillStyle = '#F1F5F9';
            ctx.beginPath();
            ctx.roundRect(-17, -48, 34, 40, 4);
            ctx.fill();
            ctx.stroke();

            // Líneas de texto del periódico
            ctx.strokeStyle = '#94A3B8';
            ctx.lineWidth = 1.5;
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.moveTo(-11, -22 + i * 5);
                ctx.lineTo(11, -22 + i * 5);
                ctx.stroke();
            }
        } else {
            // Atunín (Lata de atún aplastada con colita de pez)
            const gradAtun = ctx.createLinearGradient(-18, 0, 18, 0);
            gradAtun.addColorStop(0, '#E2E8F0');
            gradAtun.addColorStop(0.4, '#FFFFFF');
            gradAtun.addColorStop(1, '#64748B');

            ctx.fillStyle = gradAtun;
            ctx.beginPath();
            ctx.roundRect(-19, -32, 38, 24, 6);
            ctx.fill();
            ctx.stroke();

            // Aleta de pez
            ctx.fillStyle = '#38BDF8';
            ctx.beginPath();
            ctx.moveTo(18, -20);
            ctx.lineTo(26, -26);
            ctx.lineTo(26, -14);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }

        // Ojos de monstruo cómicos y expresivos
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-6, -30, 6, 0, Math.PI * 2);
        ctx.arc(6, -30, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Pupilas verdes radioactivas con brillo
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(-5, -30, 3, 0, Math.PI * 2);
        ctx.arc(7, -30, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-6, -31, 1.2, 0, Math.PI * 2);
        ctx.arc(6, -31, 1.2, 0, Math.PI * 2);
        ctx.fill();

        // Boquita traviesa con colmillitos
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.roundRect(-8, -20, 16, 7, 3);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(-5, -20); ctx.lineTo(-3, -16); ctx.lineTo(-1, -20);
        ctx.moveTo(1, -20); ctx.lineTo(3, -16); ctx.lineTo(5, -20);
        ctx.fill();

        ctx.restore();
    }

    aclararHex(hex, factor) {
        const c = parseInt(hex.replace('#', ''), 16);
        const r = Math.min(255, Math.round(((c >> 16) & 255) + (255 - ((c >> 16) & 255)) * factor));
        const g = Math.min(255, Math.round(((c >> 8) & 255) + (255 - ((c >> 8) & 255)) * factor));
        const b = Math.min(255, Math.round((c & 255) + (255 - (c & 255)) * factor));
        return `rgb(${r}, ${g}, ${b})`;
    }

    oscurecerHex(hex, factor) {
        const c = parseInt(hex.replace('#', ''), 16);
        const r = Math.max(0, Math.round(((c >> 16) & 255) * (1 - factor)));
        const g = Math.max(0, Math.round(((c >> 8) & 255) * (1 - factor)));
        const b = Math.max(0, Math.round((c & 255) * (1 - factor)));
        return `rgb(${r}, ${g}, ${b})`;
    }

    dibujarLodo(ctx, l) {
        ctx.save();
        ctx.translate(l.x, l.y);

        // Sombra suave en el pavimento
        ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, 2, 46, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        const pulso = Math.sin(l.anim) * 0.08;
        ctx.scale(1 + pulso, 1 - pulso);

        // Masa viscosa morada y tóxica con degradado de volumen
        const gradLodo = ctx.createRadialGradient(0, -22, 4, 0, -18, 48);
        gradLodo.addColorStop(0, '#A855F7');
        gradLodo.addColorStop(0.45, '#7C3AED');
        gradLodo.addColorStop(0.85, '#581C87');
        gradLodo.addColorStop(1, '#3B0764');

        ctx.fillStyle = gradLodo;
        ctx.strokeStyle = '#1E1B4B';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-42, 0);
        ctx.quadraticCurveTo(-50, -18, -34, -28);
        ctx.lineTo(-26, -44);
        ctx.lineTo(-16, -30);
        ctx.lineTo(0, -54);
        ctx.lineTo(14, -32);
        ctx.lineTo(26, -46);
        ctx.quadraticCurveTo(46, -28, 44, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Reflejos brillantes de viscosidad gelatinosa
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.beginPath();
        ctx.ellipse(-14, -36, 6, 2.5, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(8, -42, 4, 2, 0.4, 0, Math.PI * 2);
        ctx.fill();

        // Burbujas tóxicas emergiendo del lodo
        for (let b = 0; b < 3; b++) {
            const bx = -20 + b * 18 + Math.sin(this.relojTotal * 4 + b) * 3;
            const by = -8 + Math.cos(this.relojTotal * 5 + b) * 4;
            ctx.fillStyle = '#C084FC';
            ctx.beginPath();
            ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#581C87';
            ctx.lineWidth = 1.2;
            ctx.stroke();
            // Reflejo
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(bx - 1, by - 1, 1, 0, Math.PI * 2);
            ctx.fill();
        }

        // 3 ojos malévolos con pupila radiactiva brillante
        const ojos = [[-14, -20], [2, -24], [18, -18]];
        ojos.forEach(([ox, oy]) => {
            // Fondo oscuro del ojo
            ctx.fillStyle = '#0F172A';
            ctx.beginPath();
            ctx.arc(ox, oy, 5, 0, Math.PI * 2);
            ctx.fill();

            // Pupila verde ácido radiactivo
            ctx.fillStyle = '#4ADE80';
            ctx.beginPath();
            ctx.arc(ox + 0.8, oy, 2.4, 0, Math.PI * 2);
            ctx.fill();

            // Punto negro interior
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(ox + 1.2, oy, 1.2, 0, Math.PI * 2);
            ctx.fill();
        });

        // Boca amenazante en zigzag
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-16, -10);
        for (let i = 1; i <= 6; i++) {
            ctx.lineTo(-16 + i * 5, i % 2 === 0 ? -10 : -4);
        }
        ctx.stroke();

        ctx.restore();
    }

    dibujarBocadillo(ctx, texto, x, y) {
        ctx.save();
        ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
        const w = ctx.measureText(texto).width + 16;
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#2A2340';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(x - w / 2, y - 20, w, 22, 8);
        ctx.fill();
        ctx.stroke();

        // Pico del bocadillo
        ctx.beginPath();
        ctx.moveTo(x - 4, y + 2);
        ctx.lineTo(x, y + 8);
        ctx.lineTo(x + 4, y + 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#2A2340';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(texto, x, y - 9);
        ctx.restore();
    }

    dibujarEtiquetaMonstruo(ctx, nombre, x, y) {
        ctx.save();
        ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
        const w = ctx.measureText(nombre).width + 14;
        ctx.fillStyle = 'rgba(45, 27, 105, 0.85)';
        ctx.beginPath();
        ctx.roundRect(x - w / 2, y, w, 18, 6);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(nombre, x, y + 9);
        ctx.restore();
    }

    dibujarEstrellaForma(ctx, cx, cy, radio, color) {
        ctx.save();
        ctx.fillStyle = color;
        ctx.strokeStyle = '#2A2340';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
            const r = i % 2 === 0 ? radio : radio * 0.45;
            const a = -Math.PI / 2 + (i * Math.PI) / 5;
            const x = cx + Math.cos(a) * r;
            const y = cy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    dibujarBarraInvasion(ctx) {
        const x = this.ESC_DER - 280;
        const y = this.ESC_ABA - 38;
        const w = 175;
        const h = 24;

        ctx.fillStyle = 'rgba(42, 35, 64, 0.85)';
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 10);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        const pct = Math.min(1, this.monstruos.length / this.MAX_INVASION);
        ctx.fillStyle = pct > 0.7 ? '#FF6B6B' : (pct > 0.4 ? '#FFA726' : '#6EE7B7');
        ctx.beginPath();
        ctx.roundRect(x + 3, y + 3, (w - 6) * pct, h - 6, 8);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`INVASIÓN: ${this.monstruos.length}/${this.MAX_INVASION}`, x + w / 2, y + h / 2);
    }

    dibujarRanurasMochila(ctx) {
        const x = this.ESC_X + 14;
        const y = this.ESC_ABA - 46;
        const h = 42;
        const slotTam = 32;
        const slotGap = 6;
        const totalRanurasW = this.CAPACIDAD_MOCHILA * slotTam + (this.CAPACIDAD_MOCHILA - 1) * slotGap;
        const boxW = 122 + totalRanurasW + 12;

        ctx.save();
        // Contenedor blanco con contorno de caricatura
        const cuero = ctx.createLinearGradient(0, y, 0, y + h);
        cuero.addColorStop(0, '#24564D');
        cuero.addColorStop(1, '#162F34');
        ctx.fillStyle = cuero;
        ctx.strokeStyle = '#EDC988';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(x, y, boxW, h, 12);
        ctx.fill();
        ctx.stroke();

        // Texto del encabezado de la mochila
        ctx.fillStyle = '#FFF0CC';
        ctx.font = '900 12px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`MOCHILA (${this.mochila.length}/${this.CAPACIDAD_MOCHILA}):`, x + 12, y + h / 2);

        let tooltipInfo = null;

        for (let i = 0; i < this.CAPACIDAD_MOCHILA; i++) {
            const sx = x + 122 + i * (slotTam + slotGap);
            const sy = y + (h - slotTam) / 2;
            const m = this.mochila[i];

            // Comprobar si el cursor está sobre la ranura
            const hovered = m && (this.ratonX >= sx && this.ratonX <= sx + slotTam && this.ratonY >= sy && this.ratonY <= sy + slotTam);

            if (!m) {
                // Ranura vacía (líneas discontinuas sutiles)
                ctx.fillStyle = '#15343B';
                ctx.strokeStyle = '#709184';
                ctx.lineWidth = 1.8;
                ctx.setLineDash([3, 3]);
                ctx.beginPath();
                ctx.roundRect(sx, sy, slotTam, slotTam, 8);
                ctx.fill();
                ctx.stroke();
                ctx.setLineDash([]);
            } else {
                const mat = this.MATERIALES[m.material] || { color: '#64748B', titulo: m.material };
                const esPrimero = (i === 0);

                // Ranura ocupada con contorno y fondo limpio
                ctx.fillStyle = hovered ? '#FEF9C3' : '#FFFFFF';
                ctx.strokeStyle = hovered ? '#EAB308' : (esPrimero ? '#2563EB' : '#2A2340');
                ctx.lineWidth = hovered ? 3 : (esPrimero ? 2.8 : 2.2);
                ctx.beginPath();
                ctx.roundRect(sx, sy - (hovered ? 2 : 0), slotTam, slotTam, 8);
                ctx.fill();
                ctx.stroke();

                // Banda inferior del color del material correspondiente (Plástico, Papel, Metal)
                ctx.fillStyle = mat.color;
                ctx.fillRect(sx + 2, sy + slotTam - 5 - (hovered ? 2 : 0), slotTam - 4, 3.5);

                // Dibujar el icono gráfico representativo del residuo
                const cx = sx + slotTam / 2;
                const cy = sy + (slotTam - 4) / 2 - (hovered ? 2 : 0);
                const imagen = this.spritesPlaza[m.id.toLowerCase()];
                if (imagen?.naturalWidth) {
                    const ancho = Math.min(25, 26 * imagen.naturalWidth / imagen.naturalHeight);
                    ctx.drawImage(imagen, cx - ancho / 2, cy - 13, ancho, 26);
                } else this.dibujarMiniIconoResiduo(ctx, m.id, cx, cy);

                // Insignia "1º" sobre la primera ranura para remarcar el orden
                if (esPrimero) {
                    ctx.save();
                    ctx.fillStyle = '#2563EB';
                    ctx.strokeStyle = '#FFFFFF';
                    ctx.lineWidth = 1.2;
                    ctx.beginPath();
                    ctx.roundRect(sx - 3, sy - 5, 16, 11, 4);
                    ctx.fill();
                    ctx.stroke();
                    ctx.fillStyle = '#FFFFFF';
                    ctx.font = 'bold 8px "Segoe UI", system-ui, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('1º', sx + 5, sy);
                    ctx.restore();
                }

                if (hovered) {
                    const ordenTxt = esPrimero ? '1º (Siguiente a reciclar)' : `${i + 1}º en fila`;
                    tooltipInfo = {
                        texto: `${ordenTxt}: ${m.nombre} → ${mat.titulo}`,
                        x: cx,
                        y: sy - 10,
                        color: mat.color
                    };
                }
            }
        }

        // Si hay una ranura en hover, dibujar un globito con el nombre del residuo y tacho
        if (tooltipInfo) {
            ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
            const tw = ctx.measureText(tooltipInfo.texto).width + 16;
            ctx.fillStyle = '#2A2340';
            ctx.strokeStyle = tooltipInfo.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(tooltipInfo.x - tw / 2, tooltipInfo.y - 20, tw, 20, 6);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#FFFFFF';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(tooltipInfo.texto, tooltipInfo.x, tooltipInfo.y - 10);
        }

        ctx.restore();
    }

    dibujarMiniIconoResiduo(ctx, tipoId, cx, cy) {
        ctx.save();
        ctx.strokeStyle = '#2A2340';
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        switch (tipoId) {
            case 'BOTELLIN': {
                // Botellita de plástico PET celeste con tapa roja
                ctx.lineWidth = 1.6;
                // Cuerpo
                ctx.fillStyle = '#38BDF8';
                ctx.beginPath();
                ctx.roundRect(cx - 5.5, cy - 5, 11, 14, 3);
                ctx.fill();
                ctx.stroke();

                // Cuello
                ctx.fillStyle = '#7DD3FC';
                ctx.beginPath();
                ctx.rect(cx - 2.5, cy - 9, 5, 4);
                ctx.fill();
                ctx.stroke();

                // Tapa roja
                ctx.fillStyle = '#EF4444';
                ctx.beginPath();
                ctx.roundRect(cx - 4, cy - 12, 8, 3.5, 1.5);
                ctx.fill();
                ctx.stroke();

                // Brillo vertical blanco
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(cx - 2.5, cy - 3);
                ctx.lineTo(cx - 2.5, cy + 6);
                ctx.stroke();
                break;
            }

            case 'CAJETON': {
                // Caja de cartón marrón con cinta adhesiva y solapa
                ctx.lineWidth = 1.6;
                ctx.fillStyle = '#D97706';
                ctx.beginPath();
                ctx.roundRect(cx - 8, cy - 7, 16, 15, 2.5);
                ctx.fill();
                ctx.stroke();

                // Cinta de embalaje beige central
                ctx.fillStyle = '#FEF3C7';
                ctx.fillRect(cx - 2.5, cy - 7, 5, 15);

                // Línea de pliegue de las solapas
                ctx.strokeStyle = '#92400E';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(cx - 8, cy - 3);
                ctx.lineTo(cx, cy - 1);
                ctx.lineTo(cx + 8, cy - 3);
                ctx.stroke();

                // Mini símbolo de reciclaje verde en la caja
                ctx.strokeStyle = '#15803D';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.arc(cx, cy + 3.5, 3, 0, Math.PI * 1.5);
                ctx.stroke();
                break;
            }

            case 'LATOX': {
                // Lata de gaseosa roja con brillo y anilla
                ctx.lineWidth = 1.6;
                ctx.fillStyle = '#EF4444';
                ctx.beginPath();
                ctx.roundRect(cx - 6, cy - 6, 12, 16, 3);
                ctx.fill();
                ctx.stroke();

                // Tapa metálica gris
                ctx.fillStyle = '#E2E8F0';
                ctx.beginPath();
                ctx.ellipse(cx, cy - 6, 6, 2.5, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                // Anilla pull-tab
                ctx.strokeStyle = '#94A3B8';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.arc(cx, cy - 8.5, 2, 0, Math.PI * 2);
                ctx.stroke();

                // Franja blanca ondulada (estilo refresco)
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(cx - 5, cy);
                ctx.quadraticCurveTo(cx, cy + 3, cx + 5, cy - 1);
                ctx.stroke();
                break;
            }

            case 'VASITO': {
                // Vaso descartable blanco con sorbete rojo
                // Sorbete saliendo inclinado
                ctx.strokeStyle = '#F43F5E';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(cx + 1, cy - 6);
                ctx.lineTo(cx + 5, cy - 12);
                ctx.stroke();

                // Cuerpo cónico del vaso
                ctx.lineWidth = 1.6;
                ctx.fillStyle = '#F8FAFC';
                ctx.beginPath();
                ctx.moveTo(cx - 7, cy - 6);
                ctx.lineTo(cx + 7, cy - 6);
                ctx.lineTo(cx + 4.5, cy + 9);
                ctx.lineTo(cx - 4.5, cy + 9);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Borde / reborde superior
                ctx.fillStyle = '#E2E8F0';
                ctx.beginPath();
                ctx.ellipse(cx, cy - 6, 7, 2, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                // Estrías horizontales del vaso
                ctx.strokeStyle = '#CBD5E1';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(cx - 5.5, cy - 1);
                ctx.lineTo(cx + 5.5, cy - 1);
                ctx.moveTo(cx - 4.5, cy + 4);
                ctx.lineTo(cx + 4.5, cy + 4);
                ctx.stroke();
                break;
            }

            case 'PERIODICON': {
                // Periódico doblado con líneas de noticias
                ctx.lineWidth = 1.6;
                ctx.fillStyle = '#F1F5F9';
                ctx.beginPath();
                ctx.roundRect(cx - 7.5, cy - 8, 15, 17, 2);
                ctx.fill();
                ctx.stroke();

                // Esquina doblada
                ctx.fillStyle = '#CBD5E1';
                ctx.beginPath();
                ctx.moveTo(cx + 3.5, cy - 8);
                ctx.lineTo(cx + 7.5, cy - 4);
                ctx.lineTo(cx + 3.5, cy - 4);
                ctx.closePath();
                ctx.fill();

                // Cabecera del diario
                ctx.fillStyle = '#334155';
                ctx.fillRect(cx - 5.5, cy - 5.5, 7, 2.5);

                // Líneas de texto simuladas
                ctx.strokeStyle = '#94A3B8';
                ctx.lineWidth = 1.2;
                for (let i = 0; i < 3; i++) {
                    ctx.beginPath();
                    ctx.moveTo(cx - 5.5, cy - 0.5 + i * 3.2);
                    ctx.lineTo(cx + 5.5, cy - 0.5 + i * 3.2);
                    ctx.stroke();
                }
                break;
            }

            case 'ATUNIN': {
                // Lata de atún ovalada baja con aleta
                ctx.lineWidth = 1.6;
                // Cuerpo de la lata
                ctx.fillStyle = '#94A3B8';
                ctx.beginPath();
                ctx.roundRect(cx - 8, cy - 3, 16, 11, 2.5);
                ctx.fill();
                ctx.stroke();

                // Tapa ovalada
                ctx.fillStyle = '#E2E8F0';
                ctx.beginPath();
                ctx.ellipse(cx, cy - 3, 8, 3, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                // Etiqueta azul de atún
                ctx.fillStyle = '#0284C7';
                ctx.fillRect(cx - 7.5, cy + 1, 15, 5);

                // Silueta de pececito amarillo
                ctx.fillStyle = '#FBBF24';
                ctx.beginPath();
                ctx.ellipse(cx, cy + 3.5, 3, 1.5, 0, 0, Math.PI * 2);
                ctx.fill();

                // Anillita de apertura en la tapa
                ctx.strokeStyle = '#64748B';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.arc(cx - 2, cy - 3.5, 1.8, 0, Math.PI * 2);
                ctx.stroke();
                break;
            }

            default: {
                // Fallback: esfera genérica con signo ?
                ctx.fillStyle = '#FFD84D';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(cx, cy, 6, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                break;
            }
        }

        ctx.restore();
    }

    // Interacción por clic o toque en el suelo o tachos
    alPresionar(x, y) {
        // Clic en un tacho para caminar automáticamente frente a él
        for (const t of this.tachos) {
            if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) {
                this.destinoRaton = { x: t.x + t.w / 2, y: 352 };
                return;
            }
        }

        // Clic en el suelo de la plaza
        if (x >= this.MIN_X && x <= this.MAX_X && y >= this.MIN_Y && y <= this.MAX_Y) {
            this.destinoRaton = { x, y };
        }
    }
}

// Registrar en el objeto global de la ventana
window.LimpiezaMonstruosa = LimpiezaMonstruosa;

