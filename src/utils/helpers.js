import { differenceInDays, parseISO, isValid, parse } from 'date-fns';

/**
 * Normalizes data from various Excel structures into a standard format.
 * Target format: ID, Proveedor, Documento, Monto, Fecha_Vencimiento, Subcentro, Estado
 */
/**
 * Normalizes data from various Excel structures into a standard format.
 * Target format: ID, Proveedor, Documento, Monto, Fecha_Vencimiento, Subcentro, Estado, + 30 new columns
 */
export const normalizeData = (rawData) => {
    return rawData.map((row, index) => {
        // Helper to find value by potential key names (case insensitive, partial match)
        const findValue = (keys) => {
            if (!row) return null;
            // 1. Try exact match first
            for (const key of keys) {
                if (row[key] !== undefined) return row[key];
            }
            // 2. Try case-insensitive matching
            const rowKeys = Object.keys(row);
            for (const key of keys) {
                const foundKey = rowKeys.find(k => k.trim().toLowerCase() === key.toLowerCase());
                if (foundKey) return row[foundKey];
            }
            // 3. Try partial inclusion (careful with short keys)
            for (const key of keys) {
                if (key.length < 3) continue; // Skip short keys to avoid false positives
                const foundKey = rowKeys.find(k => k.toLowerCase().includes(key.toLowerCase()));
                if (foundKey) return row[foundKey];
            }
            return null;
        };

        // --- Core Fields Logic ---

        // 1. ID
        const id = findValue(['id', 'ordenes tesoreria', 'consecutivo', 'referencia']) || `auto-${index}-${Date.now()}`;

        // 2. Monto (Neto Pagar)
        // Priorities: 'Neto Pagar: $', 'Neto Pagar', 'Valor Total $', 'Total'
        let montoRaw = findValue(['neto pagar', 'neto pagar: $', 'valor total $', 'valor total', 'valor', 'monto']);
        let monto = 0;
        if (typeof montoRaw === 'number') {
            monto = montoRaw;
        } else if (typeof montoRaw === 'string') {
            let clean = montoRaw.replace(/[^0-9,.-]/g, '');
            // Handle different number formats (1.000,00 vs 1,000.00)
            if (clean.includes(',') && clean.includes('.')) {
                clean = clean.replace(/\./g, '').replace(',', '.');
            } else if (clean.includes(',')) {
                clean = clean.replace(',', '.');
            }
            monto = parseFloat(clean) || 0;
        }

        // 3. Fechas (Reg, Vencimiento, Pago)
        // The file has 'Fecha Reg', 'Reg Actual', 'Estimada de Pago', 'Fecha de Pago' (status-like)
        // We prioritize explicit dates.
        const parseExcelDate = (val) => {
            if (!val) return null;
            if (typeof val === 'number') {
                // Excel serial date
                const date = new Date(Math.round((val - 25569) * 86400 * 1000));
                return isValid(date) ? date.toISOString() : null;
            }
            if (typeof val === 'string') {
                const cleanVal = val.trim();
                // Avoid text statuses like "A tiempo"
                if (cleanVal.length < 5 || /[a-z]/i.test(cleanVal.replace(/ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic/i, ''))) {
                    // It's likely text, unless it's a month name. 
                    // But "A tiempo" is definitely text.
                    // Let's rely on date-fns parse
                }

                // Try DD/MM/YYYY
                let parsed = parse(cleanVal, 'd/M/yyyy', new Date());
                if (isValid(parsed)) return parsed.toISOString();

                parsed = parse(cleanVal, 'yyyy-MM-dd', new Date());
                if (isValid(parsed)) return parsed.toISOString();

                // Basic ISO parsing
                parsed = new Date(cleanVal);
                if (isValid(parsed) && parsed.getFullYear() > 1900) return parsed.toISOString();
            }
            return null;
        };

        const fechaReg = parseExcelDate(findValue(['fecha reg', 'fecha registro']));
        const regActual = parseExcelDate(findValue(['reg actual']));
        const fechaEstimada = parseExcelDate(findValue(['estimada de pago', 'fecha estimada']));
        // 'Fecha de Pago' column sometimes contains text status like "A tiempo".
        // We only use it if it parses as a date.
        const fechaPagoRaw = findValue(['fecha de pago', 'fecha pago']);
        const fechaPago = parseExcelDate(fechaPagoRaw); // Will correspond to 'fechaVencimiento' if valid

        // Determine main "Due Date" for the alerts
        // Priority: Fecha de Pago (if date) > Estimada > Reg Actual > Today
        let fechaVencimiento = fechaPago || fechaEstimada || regActual || new Date().toISOString();

        // 4. Certificación Bancaria (CRITICAL FOR N8N)
        const certificacionBancaria = findValue(['certificacion bancaria', 'certificacion bancaria:', 'cert. bancaria', 'certificado bancario']);

        // 5. Estado
        let estado = findValue(['estado', 'estado del flujo de trabajo', 'status']);
        // If 'Fecha de Pago' is actually a status like "A tiempo", we can use it as auxiliary status
        if (fechaPagoRaw && !fechaPago && typeof fechaPagoRaw === 'string') {
            // It was text, maybe useful
        }
        if (!estado) estado = 'Por Pagar';

        // --- Construction of Full Object ---
        return {
            // Main Fields (Standardized)
            id: id,
            proveedor: findValue(['proveedor', 'proveedor:', 'tercero']) || 'Desconocido',
            documento: findValue(['documento', 'identificacion', 'nit']) || '',
            monto: monto,
            fechaVencimiento: fechaVencimiento,
            subcentro: findValue(['subcentro', 'subcentro:']) || 'General',
            estado: estado,

            // New Fields (Mapped from Excel)
            fechaReg: fechaReg,
            regActual: regActual,
            estimadaPago: fechaEstimada,
            proceso: findValue(['proceso', 'proceso - filtrar']),
            fechaDoc: parseExcelDate(findValue(['fecha de doc'])),
            tipoOrden: findValue(['tipo orden', 'tipo orden - filtrar']),
            concepto: findValue(['concepto', 'concepto:']),
            ordenNumero: findValue(['orden numero', 'orden numero:']),
            valorBase: findValue(['valor $', 'valor']),
            iva: findValue(['iva', 'iva $']),
            valorTotal: findValue(['valor total $', 'valor total']),
            causacionNumero: findValue(['causacion numero']),
            causacionMonto: findValue(['causacion: $', 'causacion $']),
            retenciones: findValue(['retensiones: $', 'retenciones']),
            netoPagar: findValue(['neto pagar: $', 'neto pagar']), // Original string/val
            facturaCC: findValue(['factura/ccobro/contrato']),
            rut: findValue(['rut', 'rut:']),
            ordenPago: findValue(['orden de pago', 'orden de pago:']),

            // Critical Field
            certificacionBancaria: certificacionBancaria,

            ordenAprobada: findValue(['orden aprobada']),
            requisicion: findValue(['requisicion']),
            requisicionId: findValue(['requisicion#']),
            causacion: findValue(['causacion', 'causacion:']), // The status one
            soportePago: findValue(['soporte de pago']),
            comentarios: findValue(['comentarios']),
            facturaLegalizacion: findValue(['factura/orden (legalizacion)']),
            idu: findValue(['idu']),
            pasoActual: findValue(['paso actual del flujo']),
            estadoFlujo: findValue(['estado del flujo de trabajo']),
            fechaPagoStatus: fechaPago ? null : fechaPagoRaw, // Save "A tiempo" here if it wasn't a date
            verDetalles: findValue(['ver detalles']),

            // Metadata
            _raw: row
        };
    });
};

/**
 * Calculates the alert status based on due date.
 * 
 * Alerta Roja/Peligro: 1-3 días para vencer.
 * Alerta Crítica/Vencida: Ya pasó (diferencia < 0).
 * Alerta Amarilla: 4-7 días.
 * Check Verde: > 7 días.
 */
export const getAlertStatus = (dueDateString) => {
    const today = new Date();
    // Reset time for accurate day comparison
    today.setHours(0, 0, 0, 0);

    const dueDate = new Date(dueDateString);
    dueDate.setHours(0, 0, 0, 0);

    if (!isValid(dueDate)) return { status: 'unknown', daysDiff: 0, color: 'bg-gray-100 text-gray-500' };

    const daysDiff = differenceInDays(dueDate, today);

    if (daysDiff < 0) {
        return { status: 'critical', label: 'VENCIDA', daysDiff, color: 'bg-red-600 text-white animate-pulse' };
    }
    if (daysDiff <= 3) {
        // 0 to 3 days (Note: 0 days means due today, which is critical/red context usually)
        return { status: 'danger', label: 'URGENTE', daysDiff, color: 'bg-red-100 text-red-700 border border-red-200' };
    }
    if (daysDiff <= 7) {
        return { status: 'warning', label: 'PRÓXIMO', daysDiff, color: 'bg-yellow-100 text-yellow-800 border border-yellow-200' };
    }

    return { status: 'safe', label: 'NORMAL', daysDiff, color: 'bg-emerald-100 text-emerald-700 border border-emerald-200' };
};
