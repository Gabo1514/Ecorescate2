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
            <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
            <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
            ${hojas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}
        </Types>`,
        '_rels/.rels': `<Relationships xmlns="${relacionesPaquete}"><Relationship Id="rId1" Type="${relaciones}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
        'xl/workbook.xml': `<workbook xmlns="${formato}" xmlns:r="${relaciones}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${hojas.map(({ nombre }, i) =>
            `<sheet name="${escape(nombre)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
        'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${relacionesPaquete}">${hojas.map((_, i) =>
            `<Relationship Id="rId${i + 1}" Type="${relaciones}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${hojas.length + 1}" Type="${relaciones}/styles" Target="styles.xml"/></Relationships>`
    };
    const nombresFuente = '<name val="Calibri"/><family val="2"/>';
    const relleno = color => `<fill><patternFill patternType="solid"><fgColor rgb="${color}"/><bgColor indexed="64"/></patternFill></fill>`;
    const estilo = (fuente, fondo, alineacion) => `<xf numFmtId="0" fontId="${fuente}" fillId="${fondo}" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" ${alineacion}/></xf>`;
    partes['xl/styles.xml'] = `<styleSheet xmlns="${formato}">
        <fonts count="4">
            <font><sz val="11"/><color rgb="FF182E31"/>${nombresFuente}</font>
            <font><b/><sz val="16"/><color rgb="FFFFFFFF"/>${nombresFuente}</font>
            <font><b/><sz val="11"/><color rgb="FFFFFFFF"/>${nombresFuente}</font>
            <font><sz val="11"/><color rgb="FF355662"/>${nombresFuente}</font>
        </fonts>
        <fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
            ${relleno('FF163F42')}${relleno('FF226263')}${relleno('FFEDF5F4')}</fills>
        <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
        <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
        <cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
            ${estilo(1, 2, '')}${estilo(3, 4, 'wrapText="1"')}${estilo(2, 3, 'wrapText="1"')}
            ${estilo(0, 0, 'wrapText="1"')}${estilo(0, 4, 'wrapText="1"')}
        </cellXfs>
        <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
    </styleSheet>`;

    const letra = indice => {
        let codigo = '';
        for (let n = indice + 1; n > 0; n = Math.floor((n - 1) / 26)) {
            codigo = String.fromCharCode(65 + (n - 1) % 26) + codigo;
        }
        return codigo;
    };
    const celda = (valor, ref, estilo) => typeof valor === 'number' && Number.isFinite(valor)
        ? `<c r="${ref}" s="${estilo}"><v>${valor}</v></c>`
        : `<c r="${ref}" s="${estilo}" t="inlineStr"><is><t xml:space="preserve">${escape(valor ?? '')}</t></is></c>`;

    for (const [i, { titulo, subtitulo, filas, filtros }] of hojas.entries()) {
        const columnaNombre = filas[0].findIndex(texto => texto === "Estudiante" || texto === "Nombre completo");
        const ultimaColumna = letra(filas[0].length - 1);
        const anchos = filas[0].map((texto, c) => c === columnaNombre ? 42 : Math.min(44, Math.max(13, texto.length + 3,
            ...filas.slice(1, 200).map(fila => String(fila[c] ?? '').length + 2))));
        const columnas = anchos.map((ancho, n) => `<col min="${n + 1}" max="${n + 1}" width="${ancho}" customWidth="1"/>`).join('');
        const datos = filas.map((fila, n) => {
            const r = n + 4;
            const nombreLargo = String(fila[columnaNombre] ?? '').length > 32;
            const altura = n === 0 || nombreLargo ? ' ht="34" customHeight="1"' : '';
            const estiloFila = n === 0 ? 3 : n % 2 ? 4 : 5;
            return `<row r="${r}"${altura}>${fila.map((valor, c) => celda(valor, `${letra(c)}${r}`, estiloFila)).join('')}</row>`;
        }).join('');
        const rango = `A4:${ultimaColumna}${filas.length + 3}`;
        partes[`xl/worksheets/sheet${i + 1}.xml`] = `<worksheet xmlns="${formato}">
            <sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
            <sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/>
                <selection pane="bottomLeft" activeCell="A5" sqref="A5"/></sheetView></sheetViews>
            <cols>${columnas}</cols><sheetData>
                <row r="1" ht="30" customHeight="1">${celda(titulo, 'A1', 1)}</row>
                <row r="2" ht="30" customHeight="1">${celda(subtitulo, 'A2', 2)}</row>
                ${datos}
            </sheetData>${filtros ? `<autoFilter ref="${rango}"/>` : ''}
            <mergeCells count="2"><mergeCell ref="A1:${ultimaColumna}1"/><mergeCell ref="A2:${ultimaColumna}2"/></mergeCells>
            <pageMargins left="0.35" right="0.35" top="0.45" bottom="0.45" header="0.2" footer="0.2"/>
            <pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>
        </worksheet>`;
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
