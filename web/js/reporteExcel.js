// Genera un libro OOXML sin dependencias de red. ZIP usa el método de almacenamiento sin compresión.
function crearLibroExcel(hojas) {
    const codificador = new TextEncoder();
    const cabecera = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const formato = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const relaciones = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const relacionesPaquete = 'http://schemas.openxmlformats.org/package/2006/relationships';
    const escape = valor => String(valor).replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
        .replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
    const partes = {
        '[Content_Types].xml': `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
            <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
            <Default Extension="xml" ContentType="application/xml"/>
            <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
            ${hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}
        </Types>`,
        '_rels/.rels': `<Relationships xmlns="${relacionesPaquete}"><Relationship Id="rId1" Type="${relaciones}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
        'xl/workbook.xml': `<workbook xmlns="${formato}" xmlns:r="${relaciones}"><sheets>${hojas.map(({ nombre }, i) =>
            `<sheet name="${escape(nombre)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
        'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${relacionesPaquete}">${hojas.map((_, i) =>
            `<Relationship Id="rId${i + 1}" Type="${relaciones}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>`
    };
    for (const [i, { filas }] of hojas.entries()) {
        const anchos = filas[0].map((titulo, columna) => Math.min(42, Math.max(14, titulo.length + 4,
            ...filas.slice(1, 200).map(fila => String(fila[columna] ?? '').length + 2))));
        const columnas = anchos.map((ancho, n) => `<col min="${n + 1}" max="${n + 1}" width="${ancho}" customWidth="1"/>`).join('');
        const datos = filas.map((fila, n) => `<row r="${n + 1}">${fila.map((valor, c) => {
            const ref = `${String.fromCharCode(65 + c)}${n + 1}`;
            return typeof valor === 'number' && Number.isFinite(valor)
                ? `<c r="${ref}"><v>${valor}</v></c>`
                : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escape(valor ?? '')}</t></is></c>`;
        }).join('')}</row>`).join('');
        partes[`xl/worksheets/sheet${i + 1}.xml`] = `<worksheet xmlns="${formato}">
            <sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
            <cols>${columnas}</cols><sheetData>${datos}</sheetData></worksheet>`;
    }

    const tablaCRC = Uint32Array.from({ length: 256 }, (_, valor) => {
        for (let bit = 0; bit < 8; bit++) valor = (valor >>> 1) ^ (valor & 1 ? 0xEDB88320 : 0);
        return valor;
    });
    const archivos = [];
    const directorio = [];
    let desplazamiento = 0;
    let longitudDirectorio = 0;
    for (const [ruta, xml] of Object.entries(partes)) {
        const nombre = codificador.encode(ruta);
        const datos = codificador.encode(cabecera + xml);
        let crc = 0xFFFFFFFF;
        for (const byte of datos) crc = (crc >>> 8) ^ tablaCRC[(crc ^ byte) & 0xFF];
        crc = (crc ^ 0xFFFFFFFF) >>> 0;

        const local = new DataView(new ArrayBuffer(30));
        local.setUint32(0, 0x04034B50, true);
        local.setUint16(4, 20, true);
        local.setUint16(12, 33, true);
        local.setUint32(14, crc, true);
        local.setUint32(18, datos.length, true);
        local.setUint32(22, datos.length, true);
        local.setUint16(26, nombre.length, true);
        archivos.push(local.buffer, nombre, datos);

        const central = new DataView(new ArrayBuffer(46));
        central.setUint32(0, 0x02014B50, true);
        central.setUint16(4, 20, true);
        central.setUint16(6, 20, true);
        central.setUint16(14, 33, true);
        central.setUint32(16, crc, true);
        central.setUint32(20, datos.length, true);
        central.setUint32(24, datos.length, true);
        central.setUint16(28, nombre.length, true);
        central.setUint32(42, desplazamiento, true);
        directorio.push(central.buffer, nombre);
        longitudDirectorio += central.byteLength + nombre.length;
        desplazamiento += local.byteLength + nombre.length + datos.length;
    }
    const fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054B50, true);
    fin.setUint16(8, directorio.length / 2, true);
    fin.setUint16(10, directorio.length / 2, true);
    fin.setUint32(12, longitudDirectorio, true);
    fin.setUint32(16, desplazamiento, true);
    return new Blob([...archivos, ...directorio, fin.buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
}
