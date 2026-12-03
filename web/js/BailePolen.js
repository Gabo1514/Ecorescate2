class BailePolen extends MinijuegoBase {
    constructor(canvas, tipoJuegoId) {
        super(canvas, tipoJuegoId);
        this.cargarSpritesEscena(['abeja', 'flor-rosa', 'flor-amarilla']);
    }

    correReloj() { return !this.repaseConPoder; }
    poderPuedeActivarse() { return this.fase === 'jugar'; }

    aplicarPoderMision() {
        if (this.fase !== 'jugar') return false;
        this.mostrarRuta();
        this.repaseConPoder = true;
        return true;
    }

    reiniciar() {
        const paleta = [
            { petalos: '#F5889A', sombra: '#973A61', centro: '#FFE38A', forma: 5, especie: 'Rosa' },
            { petalos: '#FFD375', sombra: '#9C622C', centro: '#C36F3E', forma: 8, especie: 'Amarilla' }
        ];
        this.flores = Array.from({ length: this.def.flores }, (_, i) => ({
            ...paleta[i % 2], x: 142 + i * 716 / (this.def.flores - 1), y: 377 + (i % 2 ? 18 : -10)
        }));
        this.abeja = { x: 105, y: 257, direccion: 1 };
        this.ruta = [];
        this.nuevaRuta();
    }

    nuevaRuta() {
        const inicio = Math.floor(Math.random() * this.flores.length);
        const destino = (inicio + 2) % this.flores.length;
        this.ruta = [inicio];
        while (this.ruta.length < this.def.longitud - 1) {
            const anterior = this.ruta.at(-1);
            const candidatas = [0, 1, 2, 3].filter(i => i !== anterior && i !== destino);
            this.ruta.push(candidatas[Math.floor(Math.random() * candidatas.length)]);
        }
        this.ruta.push(destino);
        this.mostrarRuta();
    }

    mostrarRuta() {
        this.fase = 'mirar';
        this.repaseConPoder = false;
        this.paso = 0;
        this.relojFase = 0;
        this.destinoAbeja = null;
    }

    alTeclaPresionada(codigo, repetida) {
        if (codigo === 'KeyR' && this.fase === 'jugar') {
            if (!repetida) this.volverAVer();
            return true;
        }
        const numero = /^(?:Digit|Numpad)([1-4])$/.exec(codigo);
        if (!numero) return false;
        if (!repetida) this.elegirFlor(Number(numero[1]) - 1);
        return true;
    }

    alPresionar(x, y) {
        if (this.fase !== 'jugar') return;
        if (x >= 726 && x <= 950 && y >= 158 && y <= 210) {
            this.volverAVer();
            return;
        }
        const indice = this.flores.findIndex(flor => Math.hypot(flor.x - x, flor.y - y) < 86
            || (Math.abs(flor.x - x) < 40 && y >= flor.y && y < 515));
        this.elegirFlor(indice);
    }

    volverAVer() {
        this.tiempoJuego += this.def.costoPista;
        this.mostrarRuta();
    }

    elegirFlor(indice) {
        if (this.fase !== 'jugar' || !this.flores[indice]) return;
        this.destinoAbeja = this.flores[indice];
        if (indice !== this.ruta[this.paso]) {
            const correccion = this.paso === this.ruta.length - 1
                ? 'Termina en la flor hermana de la primera. Fíjate en su forma y color.'
                : 'Esa flor no era la siguiente parada. Mira de nuevo el vuelo.';
            this.registrarError(correccion, .16);
            this.fase = 'repetir';
            this.relojFase = 0;
            return;
        }
        this.paso++;
        this.crearChispas(this.destinoAbeja.x, this.destinoAbeja.y, '#FFEE93', 10);
        if (this.paso === this.ruta.length) {
            this.registrarAcierto('RUTAS', 1, 30, this.destinoAbeja.x, this.destinoAbeja.y - 90);
            this.mensajeToast = { texto: '¡Polinización lograda! El polen llegó a otra flor de la misma especie.', esError: false, tiempo: 2.4 };
            this.fase = 'celebrar';
            this.relojFase = 0;
        } else {
            window.audioEco.clic();
        }
    }

    actualizar(dt) {
        if (!this.repaseConPoder) this.relojFase += dt;
        else this.relojFase += dt * .85;
        if (this.fase === 'mirar') {
            const tiempo = this.relojFase - .65;
            const indice = Math.floor(tiempo / this.def.pulso);
            const visibles = this.ruta.length - (this.nivelNumero >= 3 ? 1 : 0);
            const activo = indice >= 0 && tiempo % this.def.pulso < this.def.pulso * .71;
            this.destinoAbeja = activo && indice < visibles ? this.flores[this.ruta[indice]] : null;
            if (indice >= visibles) {
                this.fase = 'jugar';
                this.repaseConPoder = false;
                this.relojFase = 0;
            }
        } else if (this.fase === 'repetir' && this.relojFase >= .85) {
            this.mostrarRuta();
        } else if (this.fase === 'celebrar' && this.relojFase >= 1.05) {
            this.nuevaRuta();
        }
        const destino = this.destinoAbeja;
        const mezcla = 1 - Math.exp(-11 * dt);
        const distancia = (destino?.x ?? 105) - this.abeja.x;
        if (Math.abs(distancia) > 8) this.abeja.direccion = Math.sign(distancia);
        const vuelo = this.movimientoDecorativo ? Math.min(31, Math.abs(distancia) * .15) : 0;
        this.abeja.x += distancia * mezcla;
        this.abeja.y += ((destino ? destino.y - 101 : 257) - vuelo - this.abeja.y) * mezcla;
    }

    pista() { return ['Termina en la flor hermana de la primera. Toca o usa los números.']; }
    motivoDerrota() { return 'La abeja necesita descansar. Inténtalo una vez más.'; }

    dibujarEscena(ctx) {
        const t = this.relojTotal;
        const aire = ctx.createLinearGradient(0, 110, 0, 500);
        aire.addColorStop(0, '#F7DEBA');
        aire.addColorStop(.5, '#FFE8CC');
        aire.addColorStop(1, '#B4DDB1');
        ctx.fillStyle = aire;
        ctx.fillRect(22, 110, 956, 464);
        ctx.fillStyle = '#FFF1BC';
        ctx.beginPath(); ctx.arc(770, 229, 67, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#CFAC99';
        ctx.fill(new Path2D('M22 332 Q146 265 254 296 T479 335 Q618 219 786 301 T978 283 L978 492 L22 492Z'));
        ctx.fillStyle = '#83AB8E';
        ctx.fill(new Path2D('M22 367 Q162 316 298 363 T568 358 Q738 266 978 355 L978 531 L22 531Z'));
        ctx.fillStyle = '#458267';
        ctx.fill(new Path2D('M22 438 Q164 403 340 436 T664 426 Q823 390 978 439 L978 574 L22 574Z'));
        ctx.fillStyle = '#255F52';
        ctx.fill(new Path2D('M22 540 Q248 480 481 536 T978 513 L978 574 L22 574Z'));
        this.dibujarPaisaje(ctx, this.ESC_X, this.ESC_Y, this.ESC_W, this.ESC_H, .92, .53);
        const claro = ctx.createRadialGradient(500, 381, 55, 500, 381, 480);
        claro.addColorStop(0, 'rgba(240, 251, 218, .19)');
        claro.addColorStop(1, 'rgba(17, 70, 53, .32)');
        ctx.fillStyle = claro;
        ctx.fillRect(22, 110, 956, 464);
        for (let i = 0; i < 46; i++) {
            const x = 22 + (i * 113) % 955;
            const y = 452 + (i * 67) % 120;
            ctx.strokeStyle = i % 2 ? '#70AE82' : '#B4C783';
            ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 2, y - 8, x + 5, y - 13); ctx.stroke();
        }
        const mostrarBrillo = this.fase !== 'jugar' || this.relojFase < .22;
        this.flores.forEach((flor, i) => this.dibujarFlor(ctx, flor, i + 1, mostrarBrillo && this.destinoAbeja === flor));
        this.dibujarAbeja(ctx, t);
        this.dibujarTurno(ctx);
    }

    dibujarFlor(ctx, flor, numero, activa) {
        ctx.save();
        ctx.translate(flor.x, flor.y);
        ctx.strokeStyle = '#245B4F';
        ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(-4, 20); ctx.quadraticCurveTo(22, 92, 0, 151); ctx.stroke();
        ctx.fillStyle = '#86BD7D';
        ctx.fill(new Path2D('M8 101 Q-31 99 -45 69 Q-12 62 8 101 M9 80 Q18 50 50 51 Q45 76 9 80'));
        ctx.fillStyle = activa ? '#FFF5B3' : '#EBF2D8';
        ctx.strokeStyle = activa ? '#FFE575' : '#7C9B76';
        ctx.lineWidth = activa ? 6 : 2;
        ctx.shadowColor = '#16392977';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 4;
        ctx.beginPath(); ctx.arc(0, 0, 77, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
        ctx.shadowColor = 'transparent';
        if (activa) {
            ctx.strokeStyle = '#FFF6D0';
            ctx.lineWidth = 4;
            ctx.beginPath(); ctx.arc(0, 0, 85, 0, 2 * Math.PI); ctx.stroke();
        }
        ctx.save();
        if (this.movimientoDecorativo) {
            ctx.rotate(Math.sin(this.relojTotal * 2.4 + numero) * .055);
            if (activa) ctx.scale(1 + Math.sin(this.relojTotal * 5) * .042, 1 + Math.sin(this.relojTotal * 5) * .042);
        }
        const ilustrada = this.pintarSprite(ctx, flor.especie === 'Rosa' ? 'flor-rosa' : 'flor-amarilla', -67, -67, 134, 134);
        ctx.restore();
        if (!ilustrada) {
            ctx.strokeStyle = flor.sombra;
            ctx.lineWidth = 2.5;
            const textura = ctx.createLinearGradient(0, -59, 0, -8);
            textura.addColorStop(0, '#FFF9DF');
            textura.addColorStop(.38, flor.petalos);
            textura.addColorStop(1, flor.sombra);
            ctx.fillStyle = textura;
            for (let i = 0; i < flor.forma; i++) {
                const giro = i * 2 * Math.PI / flor.forma;
                ctx.save(); ctx.rotate(giro);
                ctx.beginPath(); ctx.ellipse(0, -36, 18, 23, 0, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
                ctx.strokeStyle = '#FFF6C68C'; ctx.lineWidth = 1.7;
                ctx.beginPath(); ctx.moveTo(0, -48); ctx.quadraticCurveTo(6, -34, 0, -23); ctx.stroke();
                ctx.restore();
        }
        ctx.fillStyle = flor.centro;
        ctx.beginPath(); ctx.arc(0, 0, 21, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = '#203C3E';
        ctx.beginPath(); ctx.roundRect(-20, 78, 40, 37, 11); ctx.fill();
        ctx.fillStyle = '#FFF9E4';
        ctx.font = 'bold 24px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(numero, 0, 96);
        ctx.restore();
    }

    dibujarAbeja(ctx, t) {
        ctx.save();
        ctx.translate(this.abeja.x, this.abeja.y + Math.sin(t * 6) * 4);
        ctx.scale(this.abeja.direccion, 1);
        if (this.movimientoDecorativo) {
            for (let i = 0; i < 7; i++) {
                const edad = (t * 2.4 + i / 7) % 1;
                ctx.globalAlpha = (1 - edad) * .64;
                ctx.fillStyle = i % 2 ? '#FFF7C2' : '#FFD365';
                ctx.beginPath();
                ctx.arc(-16 - 56 * edad, 3 + Math.sin(t * 4 + i) * 7 + edad * 8,
                    2.5 - edad * 1.5, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
            ctx.rotate(Math.sin(t * 6) * .085);
            const aleteo = 5 + Math.abs(Math.sin(t * 32)) * 8;
            ctx.strokeStyle = 'rgba(249,255,243,.82)';
            ctx.lineWidth = 1.7;
            ctx.beginPath();
            ctx.ellipse(-15, -24, aleteo, 7, -.65, Math.PI, Math.PI * 2);
            ctx.stroke();
        }
        if (this.pintarSprite(ctx, 'abeja', -31, -36, 65, 56)) {
            ctx.restore();
            return;
        }
        const alas = 7 + Math.abs(Math.sin(t * 26)) * 10;
        ctx.fillStyle = '#EEFFFF'; ctx.strokeStyle = '#80B7AE'; ctx.lineWidth = 2;
        for (const giro of [-.7, .7]) {
            ctx.beginPath(); ctx.ellipse(-5 + giro * 13, -16, alas, 17, giro, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = '#FFD25E'; ctx.strokeStyle = '#453239'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(0, 1, 27, 17, .1, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#453239';
        ctx.beginPath(); ctx.ellipse(-10, 1, 5, 15, -.2, 0, 2 * Math.PI); ctx.fill();
        ctx.beginPath(); ctx.arc(12, -1, 2.7, 0, 2 * Math.PI); ctx.fill();
        ctx.beginPath(); ctx.arc(20, -2, 2.4, 0, 2 * Math.PI); ctx.fill();
        ctx.beginPath(); ctx.arc(16, 4, 4, 0, Math.PI); ctx.stroke();
        ctx.restore();
    }

    dibujarTurno(ctx) {
        const texto = {
            mirar: this.repaseConPoder ? 'Sendero de polen · repaso' : 'Mira las paradas', jugar: this.paso === this.ruta.length - 1
                ? 'Encuentra la flor hermana' : 'Tu turno · Parada ' + (this.paso + 1) + '/' + this.ruta.length,
            repetir: 'Prueba de nuevo', celebrar: '¡Ruta completa!'
        }[this.fase];
        ctx.fillStyle = '#264A43'; ctx.beginPath(); ctx.roundRect(300, 158, 400, 52, 18); ctx.fill();
        ctx.fillStyle = '#FFF8E5'; ctx.font = '800 26px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(texto, 500, 184);
        if (this.fase === 'jugar') {
            const primero = this.flores[this.ruta[0]];
            if (this.paso > 0) this.rotuloEscena(ctx, 'Polen · ' + primero.especie, 46, 170,
                { ancho: 178, fondo: primero.sombra, letra: 17 });
            ctx.fillStyle = '#FFF8E5'; ctx.beginPath(); ctx.roundRect(726, 158, 224, 52, 16); ctx.fill();
            ctx.fillStyle = '#274842'; ctx.font = '700 18px system-ui';
            ctx.fillText(this.def.costoPista ? 'Ver ruta · 3 s' : 'Ver ruta otra vez', 838, 184);
        }
    }
}
window.BailePolen = BailePolen;
