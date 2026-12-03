class MareaParacas extends MinijuegoBase {
    constructor(canvas, tipoJuegoId) {
        super(canvas, tipoJuegoId);
        this.cargarSpritesEscena(['kayak', 'lobo']);
    }

    aplicarPoderMision() { return true; }

    reiniciar() {
        this.carriles = [294, 384, 474];
        this.carril = 1;
        this.alturaKayak = this.carriles[1];
        this.oleada = 0;
        this.residuosCargados = 0;
        this.cupo = this.def.cupo;
        this.proximoMuelle = this.def.oleadasMuelle;
        this.objetos = [];
        this.generarOleada(650);
        this.hastaOleada = this.def.intervalo;
    }

    generarOleada(x) {
        const carril = this.oleada === 0 ? 1 : Math.floor(Math.random() * 3);
        if (this.oleada === this.proximoMuelle) {
            const carrilMuelle = this.nivelNumero < 4 ? 2 : (this.oleada / this.def.oleadasMuelle + 1) % 3;
            this.objetos.push({ x, carril: carrilMuelle, tipo: 'muelle' });
            this.proximoMuelle += this.def.oleadasMuelle;
            this.oleada++;
            return;
        }
        this.objetos.push({ x, carril, tipo: 'botella', color: this.oleada % 3 });
        if (this.nivelNumero > 1 && (this.oleada % 2 === 1 || this.nivelNumero >= 6)) {
            const otro = (carril + 1 + Math.floor(Math.random() * 2)) % 3;
            this.objetos.push({ x, carril: otro, tipo: 'lobo' });
        }
        this.oleada++;
    }

    alTeclaPresionada(codigo, repetida) {
        const paso = ['ArrowUp', 'KeyW'].includes(codigo) ? -1 : ['ArrowDown', 'KeyS'].includes(codigo) ? 1 : 0;
        if (!repetida) this.carril = Math.max(0, Math.min(2, this.carril + paso));
        return paso !== 0;
    }

    alPresionar(x, y) {
        if (x < this.ESC_X || x > this.ESC_DER || y < 248 || y > 525) return;
        this.carril = Math.max(0, Math.min(2, Math.round((y - this.carriles[0]) / 90)));
    }

    actualizar(dt) {
        const conPoder = this.tiempoPoderMision > 0;
        const ritmoCorriente = conPoder ? .59 : 1;
        this.alturaKayak += (this.carriles[this.carril] - this.alturaKayak) * (1 - Math.exp(-(conPoder ? 21 : 13) * dt));
        this.hastaOleada -= dt * ritmoCorriente;
        if (this.hastaOleada <= 0) {
            this.generarOleada(1000);
            this.hastaOleada += this.def.intervalo;
        }
        for (const objeto of this.objetos) {
            objeto.x -= this.def.velocidad * dt * ritmoCorriente;
            const y = this.carriles[objeto.carril];
            if (objeto.tipo === 'muelle' && objeto.x < 150 && !objeto.recogido) {
                objeto.recogido = true;
                if (this.residuosCargados) this.mensajeToast = {
                    texto: 'Pasó el punto de entrega. Conservas la carga para el siguiente.', esError: false, tiempo: 2.5
                };
                continue;
            }
            if (Math.abs(objeto.x - 226) > 42 || Math.abs(this.alturaKayak - y) > 31) continue;
            objeto.recogido = true;
            if (objeto.tipo === 'botella') {
                const lleno = this.residuosCargados >= this.cupo;
                if (!lleno) {
                    this.residuosCargados++;
                    this.crearChispas(240, y, '#FFF49C', 16);
                    this.crearTextoFlotante('Residuo a bordo', 226, y - 56, '#FFF39C', .86);
                    window.audioEco.recoger();
                }
                if (lleno || this.residuosCargados === this.cupo) this.mensajeToast = {
                    texto: 'Kayak lleno. Busca el punto verde de entrega.', esError: false, tiempo: 2.2
                };
            } else if (objeto.tipo === 'muelle') {
                if (!this.residuosCargados) continue;
                const cantidad = this.residuosCargados;
                this.residuosCargados = 0;
                this.medidor = Math.min(1, this.medidor + .045 * cantidad);
                this.registrarAcierto('RESIDUOS', cantidad, 18 + cantidad * 12, 226, y - 50, '¡EN TIERRA!');
                this.crearChispas(235, y, '#BCF4AA', 28);
                this.mensajeToast = { texto: `Entregaste ${cantidad} ${cantidad === 1 ? 'residuo' : 'residuos'} para su disposición en tierra.`,
                    esError: false, tiempo: 2.6 };
            } else {
                this.registrarError('Dale espacio al lobo marino. Cambia de carril cuando lo veas.', .17);
            }
        }
        this.objetos = this.objetos.filter(o => !o.recogido && o.x > -70);
    }

    pista() { return ['Rema con ↑ y ↓ o toca el agua. Entrega en el punto verde.']; }
    motivoDerrota() { return 'La bahía necesita calma. Prueba otra ruta.'; }

    dibujarEscena(ctx) {
        const t = this.relojTotal;
        const cielo = ctx.createLinearGradient(0, 110, 0, 250);
        cielo.addColorStop(0, '#89DADC');
        cielo.addColorStop(1, '#FFE1A8');
        ctx.fillStyle = cielo;
        ctx.fillRect(22, 110, 956, 464);
        ctx.fillStyle = '#FFF0B7';
        ctx.beginPath(); ctx.arc(784, 159, 39, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#D7AB86';
        ctx.fill(new Path2D('M22 221 Q114 207 187 172 Q226 155 277 184 L354 211 Q405 197 460 192 Q530 187 626 222 L978 205 L978 254 L22 254Z'));
        ctx.fillStyle = '#AE6D50';
        ctx.fill(new Path2D('M22 178 L90 160 Q135 150 173 168 L204 181 L217 206 L250 219 L319 233 L22 254Z'));
        ctx.fillStyle = '#E5A355';
        ctx.fill(new Path2D('M22 176 Q83 151 130 154 Q175 158 205 180 L156 179 L130 170 L81 182 L52 196 L22 198Z'));
        ctx.fillStyle = '#DEAA76';
        ctx.fill(new Path2D('M681 231 Q748 203 809 199 L844 174 L880 170 L914 147 L978 130 L978 245Z'));
        const mar = ctx.createLinearGradient(0, 238, 0, 574);
        mar.addColorStop(0, '#76D9CD'); mar.addColorStop(.35, '#239FAD'); mar.addColorStop(1, '#12687B');
        ctx.fillStyle = mar; ctx.fillRect(22, 238, 956, 336);
        this.dibujarPaisaje(ctx, this.ESC_X, this.ESC_Y, this.ESC_W, this.ESC_H, .96, .25);
        const contrasteMar = ctx.createLinearGradient(0, 235, 0, 574);
        contrasteMar.addColorStop(0, 'rgba(18, 93, 92, 0)');
        contrasteMar.addColorStop(1, 'rgba(7, 55, 76, .36)');
        ctx.fillStyle = contrasteMar; ctx.fillRect(22, 235, 956, 339);
        if (this.residuosCargados > 0) {
            const muelle = this.objetos.find(o => o.tipo === 'muelle');
            if (muelle) {
                ctx.fillStyle = 'rgba(192, 255, 146, .14)';
                ctx.fillRect(22, this.carriles[muelle.carril] - 42, 956, 84);
            }
        }
        for (let i = 0; i < 72; i++) {
            const y = 241 + ((i * 47) % 325);
            const x = ((i * 131 - t * (18 + y * .055)) % 1060 + 1060) % 1060 - 40;
            ctx.strokeStyle = i % 4 === 0 ? '#C0F3E6' : 'rgba(198,245,233,.43)';
            ctx.lineWidth = y < 270 ? 1.3 : 2.4;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 13, y + 4, x + 33, y); ctx.stroke();
        }
        ctx.save(); ctx.setLineDash([7, 15]); ctx.strokeStyle = 'rgba(246,255,234,.52)';
        for (const y of [339, 429]) {
            ctx.beginPath(); ctx.moveTo(22, y); ctx.lineTo(978, y); ctx.stroke();
        }
        ctx.restore();
        for (const objeto of this.objetos) {
            ctx.save();
            ctx.translate(objeto.x, this.carriles[objeto.carril] + Math.sin(t * 3 + objeto.carril) * 3);
            if (objeto.tipo === 'botella') this.dibujarBotella(ctx, t, objeto.color);
            else if (objeto.tipo === 'muelle') this.dibujarMuelle(ctx);
            else this.dibujarLobo(ctx, t, objeto.carril);
            ctx.restore();
        }
        ctx.save(); ctx.translate(226, this.alturaKayak + Math.sin(t * 4) * 2.5);
        this.dibujarKayak(ctx, t); ctx.restore();
        this.rotuloEscena(ctx, 'Recoge y entrega en el punto verde', 42, 127, { ancho: 312 });
        this.rotuloEscena(ctx, `Carga del kayak · ${this.residuosCargados}/${this.cupo}`, 692, 127, { ancho: 242 });
        const muelle = this.objetos.find(o => o.tipo === 'muelle');
        if (muelle && muelle.x > 926 && this.residuosCargados) {
            this.rotuloEscena(ctx, 'Entrega cerca', 801, this.carriles[muelle.carril] - 50, { ancho: 135, fondo: '#22613F' });
        }
    }

    dibujarMuelle(ctx) {
        ctx.fillStyle = 'rgba(13, 76, 71, .56)';
        ctx.beginPath(); ctx.ellipse(0, 18, 60, 14, 0, 0, 2 * Math.PI); ctx.fill();
        ctx.fillStyle = '#A6DB82'; ctx.strokeStyle = '#285949'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(-53, -2, 106, 19, 6); ctx.fill(); ctx.stroke();
        const luz = ctx.createLinearGradient(0, -57, 0, -10);
        luz.addColorStop(0, '#C8F598'); luz.addColorStop(1, '#438D54');
        ctx.fillStyle = luz;
        ctx.beginPath(); ctx.roundRect(-40, -58, 80, 54, [14, 14, 6, 6]); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#214D41'; ctx.font = '800 12px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('ENTREGA', 0, -38);
        ctx.strokeStyle = '#FFF4DC'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-12, -30); ctx.lineTo(0, -18); ctx.lineTo(12, -30); ctx.stroke();
    }

    dibujarBotella(ctx, t, color) {
        ctx.fillStyle = 'rgba(255,232,120,.24)';
        ctx.beginPath(); ctx.arc(0, -5, 27 + Math.sin(t * 4) * 2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#FFEF9B'; ctx.lineWidth = 2; ctx.stroke();
        ctx.rotate(.38);
        ctx.fillStyle = '#CAF7EC'; ctx.strokeStyle = '#1B5063'; ctx.lineWidth = 2.6;
        const botella = new Path2D('M-4 -23 L4 -23 L4 -16 Q11 -13 11 -8 L11 12 Q11 17 6 17 L-6 17 Q-11 17 -11 12 L-11 -8 Q-11 -13 -4 -16Z');
        ctx.fill(botella); ctx.stroke(botella);
        ctx.fillStyle = '#E87545'; ctx.fillRect(-5, -26, 10, 5);
        ctx.fillStyle = ['#4985A6', '#639B71', '#B35866'][color]; ctx.fillRect(-10, -4, 20, 10);
    }

    dibujarLobo(ctx, t, carril) {
        ctx.strokeStyle = 'rgba(255,223,155,.82)'; ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.ellipse(0, -4, 55, 30, 0, 0, 2 * Math.PI); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#A0E1D6'; ctx.beginPath(); ctx.ellipse(0, 12, 42, 5, 0, 0, 2*Math.PI); ctx.fill();
        ctx.save();
        if (this.movimientoDecorativo) {
            const balanceo = Math.sin(t * 3.8 + carril);
            ctx.translate(0, balanceo * 4);
            ctx.rotate(balanceo * .065);
        }
        const ilustrado = this.pintarSprite(ctx, 'lobo', -47, -54, 94, 64);
        ctx.restore();
        if (ilustrado) return;
        const cuerpo = new Path2D('M-32 4 Q-46 1 -42 -6 Q-34 -11 -32 -15 Q-32 -24 -21 -25 Q-10 -26 -8 -12 L0 -3 Q16 -8 30 3 L42 1 L34 10 Q14 16 -17 12Z');
        ctx.fillStyle = '#795747'; ctx.strokeStyle = '#443B3B'; ctx.lineWidth = 2.6; ctx.fill(cuerpo); ctx.stroke(cuerpo);
        ctx.fillStyle = '#453839'; ctx.beginPath(); ctx.arc(-25,-15,2.3,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = '#C4936D'; ctx.fill(new Path2D('M-40 -7 Q-26 -9 -20 -5 Q-25 2 -36 0Z'));
    }

    dibujarKayak(ctx, t) {
        if (this.movimientoDecorativo) {
            ctx.save();
            ctx.lineWidth = this.tiempoPoderMision > 0 ? 3.5 : 2;
            for (let i = 0; i < 8; i++) {
                const avance = (t * (this.tiempoPoderMision ? 2.1 : 1.25) + i / 8) % 1;
                const x = -52 - avance * 103, y = (i % 2 ? 1 : -1) * (10 + avance * 10);
                ctx.strokeStyle = '#D8FFF1';
                ctx.globalAlpha = (1 - avance) * .64;
                ctx.beginPath(); ctx.ellipse(x, y, 8 + avance * 11, 3 + avance * 4, 0, 0, 2 * Math.PI); ctx.stroke();
            }
            const remada = (t * 1.3) % 1;
            ctx.globalAlpha = (1 - remada) * .74;
            ctx.strokeStyle = '#E5FFFA';
            ctx.fillStyle = '#E5FFFA';
            ctx.beginPath();
            ctx.ellipse(39 - remada * 29, 14, 5 + remada * 16, 2 + remada * 5, 0, 0, 2 * Math.PI);
            ctx.stroke();
            for (let i = 0; i < 4; i++) {
                ctx.beginPath();
                ctx.arc(39 + (i - 2) * 9 * remada, 12 - Math.sin(remada * Math.PI) * (8 + i * 4), 1.75, 0, 2 * Math.PI);
                ctx.fill();
            }
            ctx.restore();
        }
        ctx.save();
        if (this.movimientoDecorativo) ctx.rotate(Math.sin(t * 4) * .044 + Math.sign(this.carriles[this.carril] - this.alturaKayak) * .039);
        const kayak = this.pintarSprite(ctx, 'kayak', -97, -95, 194, 112);
        ctx.restore();
        if (kayak) return;
        ctx.fillStyle = 'rgba(6,66,82,.32)'; ctx.beginPath(); ctx.ellipse(0, 16, 76, 8, 0, 0, 2*Math.PI); ctx.fill();
        const casco = new Path2D('M-78 -3 Q-28 5 0 1 Q39 0 81 -12 Q64 9 32 16 Q-43 24 -78 -3Z');
        ctx.fillStyle = '#F5AA37'; ctx.strokeStyle = '#653D36'; ctx.lineWidth = 3; ctx.fill(casco); ctx.stroke(casco);
        ctx.fillStyle = '#CC5933'; ctx.fill(new Path2D('M-69 4 Q-8 19 69 -4 Q50 12 23 16 Q-35 20 -69 4Z'));
        ctx.fillStyle = '#274C61'; ctx.beginPath(); ctx.ellipse(-2,1,24,6,-.05,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = '#3B6579'; ctx.fill(new Path2D('M-19 0 Q-20 -26 -9 -32 Q5 -34 13 -22 L17 0Z'));
        ctx.fillStyle = '#FA7147'; ctx.fill(new Path2D('M-16 -27 L-8 -32 L-5 -18 L4 -29 L11 -25 L15 -4 L-15 -2Z'));
        ctx.fillStyle = '#9E6249'; ctx.beginPath(); ctx.ellipse(-3,-42,12,14,0,0,Math.PI*2); ctx.fill();
        ctx.fillStyle = '#32303A'; ctx.fill(new Path2D('M-16 -39 Q-22 -57 -7 -59 Q8 -63 12 -49 Q2 -52 -6 -43 L-10 -37Z'));
        ctx.save(); ctx.rotate(-.38 + Math.sin(t * 5) * .17);
        ctx.strokeStyle = '#5B4142'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-47, -20); ctx.lineTo(53,-20); ctx.stroke();
        ctx.fillStyle = '#FFF2BB';
        for (const x of [-47, 53]) { ctx.beginPath(); ctx.ellipse(x,-20,15,5,0,0,Math.PI*2); ctx.fill(); }
        ctx.restore();
    }
}
window.MareaParacas = MareaParacas;
