const { createServer } = require('node:http');
const { createReadStream, statSync } = require('node:fs');
const { join, extname } = require('node:path');
const { createHash, randomBytes, timingSafeEqual } = require('node:crypto');

// Servidor de aula para un equipo administrado. Sirve únicamente los archivos públicos de web/.
const usuario = process.env.ECORESCATE_DOCENTE_USUARIO?.trim();
const clave = process.env.ECORESCATE_DOCENTE_CLAVE;
const puerto = Number(process.env.ECORESCATE_PUERTO || 8080);
const origen = `http://127.0.0.1:${puerto}`;
if (!usuario || !clave || clave.length < 12 || usuario.length > 200 || clave.length > 256) {
    throw new Error('Configura ECORESCATE_DOCENTE_USUARIO y ECORESCATE_DOCENTE_CLAVE (12 a 256 caracteres).');
}

const digerir = valor => createHash('sha256').update(valor).digest();
const usuarioEsperado = digerir(usuario);
const claveEsperada = digerir(clave);
const sesiones = new Map();
const intentos = new Map();
const duracionSesion = 30 * 60 * 1000;
const duracionBloqueo = 30 * 1000;
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' };

function json(res, codigo, datos, extras = {}) {
    res.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extras });
    res.end(JSON.stringify(datos));
}

function cookieDocente(valor, edad) {
    return `ecorescate_docente=${valor}; HttpOnly; SameSite=Strict; Path=/api/docente; Max-Age=${edad}`;
}

async function credencialesDe(req) {
    if (!req.headers['content-type']?.startsWith('application/json')) return null;
    let datos = '';
    for await (const parte of req) {
        datos += parte;
        if (datos.length > 2048) return null;
    }
    try {
        const entrada = JSON.parse(datos);
        if (typeof entrada?.usuario === 'string' && typeof entrada?.clave === 'string') return entrada;
    } catch {
        return null;
    }
    return null;
}

async function atenderDocente(req, res) {
    const metodo = req.method;
    const token = /(?:^|;\s*)ecorescate_docente=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
    const ahora = Date.now();
    for (const [id, expira] of sesiones) if (expira <= ahora) sesiones.delete(id);
    if (metodo === 'GET') {
        return json(res, 200, { disponible: true, usuario: sesiones.has(token) ? usuario : null });
    }
    if (!['POST', 'DELETE'].includes(metodo)) return json(res, 405, { disponible: true });
    if (req.headers.origin !== origen) return json(res, 403, { disponible: true });
    if (metodo === 'DELETE') {
        sesiones.delete(token);
        return json(res, 200, { disponible: true, usuario: null }, { 'Set-Cookie': cookieDocente('', 0) });
    }

    const entrada = await credencialesDe(req);
    const ip = req.socket.remoteAddress;
    const estado = intentos.get(ip);
    if (estado?.hasta > ahora) {
        return json(res, 429, { disponible: true, mensaje: `Espera ${Math.ceil((estado.hasta - ahora) / 1000)} segundos para volver a intentar.` });
    }
    const coincideUsuario = timingSafeEqual(usuarioEsperado, digerir(entrada?.usuario || ''));
    const coincideClave = timingSafeEqual(claveEsperada, digerir(entrada?.clave || ''));
    if (!coincideUsuario || !coincideClave) {
        const fallos = !estado?.hasta ? (estado?.fallos || 0) + 1 : 1;
        const hasta = fallos >= 3 ? ahora + duracionBloqueo : 0;
        intentos.set(ip, { fallos, hasta });
        return json(res, hasta ? 429 : 401, { disponible: true, mensaje: hasta
            ? 'Demasiados intentos. Espera 30 segundos.' : 'Usuario o contraseña incorrectos.' });
    }

    intentos.delete(ip);
    sesiones.delete(token);
    const nueva = randomBytes(32).toString('hex');
    sesiones.set(nueva, Date.now() + duracionSesion);
    return json(res, 200, { disponible: true, usuario }, { 'Set-Cookie': cookieDocente(nueva, duracionSesion / 1000) });
}

createServer(async (req, res) => {
    try {
        if (req.headers.host !== `127.0.0.1:${puerto}`) return json(res, 403, {});
        const ruta = new URL(req.url, origen).pathname;
        if (ruta === '/api/docente') return await atenderDocente(req, res);
        if (!['GET', 'HEAD'].includes(req.method)) return json(res, 405, {});
        if (ruta === '/' || ruta === '/web') {
            res.writeHead(302, { Location: '/web/' });
            return res.end();
        }
        const archivo = ruta === '/web/' ? 'index.html' : /^\/web\/((?:js|css)\/[\w-]+\.(?:js|css)|assets\/[\w-]+\.webp|index\.html)$/.exec(ruta)?.[1];
        if (!archivo) return json(res, 404, {});
        const local = join(__dirname, 'web', archivo);
        if (!statSync(local, { throwIfNoEntry: false })?.isFile()) return json(res, 404, {});
        res.writeHead(200, { 'Content-Type': `${tipos[extname(local)]}${extname(local) === '.webp' ? '' : '; charset=utf-8'}`, 'X-Content-Type-Options': 'nosniff' });
        if (req.method === 'HEAD') return res.end();
        return createReadStream(local).pipe(res);
    } catch {
        if (!res.headersSent && !res.destroyed) json(res, 500, {});
    }
}).listen(puerto, '127.0.0.1', () => console.log(`EcoRescate · ${origen}/web/`));
