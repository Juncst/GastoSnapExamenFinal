import { Request, Response } from 'express';
import { pool } from '../config/db.js';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';

const uploadsDir = path.resolve('uploads');

const categorias = [
    'Alimentación',
    'Transporte',
    'Servicios',
    'Entretenimiento',
    'Otros'
];

// Registrar gasto
export async function crearGasto(req: Request, res: Response) {
    const usuarioId = res.locals.usuarioId;

    const {
        descripcion,
        monto,
        categoria,
        fecha,
        nota,
        foto
    } = req.body ?? {};

    const valor = Number(monto);

    // Validar descripción
    if (
        typeof descripcion !== 'string' ||
        descripcion.trim().length < 3 ||
        descripcion.trim().length > 50
    ) {
        return res.status(422).json({
            mensaje: 'La descripción debe tener entre 3 y 50 caracteres'
        });
    }

    // Validar monto
    if (
        !['string', 'number'].includes(typeof monto) ||
        !/^\d+(\.\d{1,2})?$/.test(String(monto)) ||
        !Number.isFinite(valor) ||
        valor <= 0 ||
        valor > 9999999999.99
    ) {
        return res.status(422).json({
            mensaje: 'Ingrese un monto válido con máximo dos decimales'
        });
    }

    // Validar categoría
    if (!categorias.includes(categoria)) {
        return res.status(422).json({
            mensaje: 'Seleccione una categoría válida'
        });
    }

    // Validar fecha
    if (
        typeof fecha !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(fecha)
    ) {
        return res.status(422).json({
            mensaje: 'Ingrese una fecha válida'
        });
    }

    const fechaGasto = new Date(fecha + 'T00:00:00Z');

    if (
        Number.isNaN(fechaGasto.getTime()) ||
        fechaGasto.toISOString().slice(0, 10) !== fecha
    ) {
        return res.status(422).json({
            mensaje: 'Ingrese una fecha válida'
        });
    }

    const hoy = new Date().toLocaleDateString('sv-SE', {
        timeZone: 'America/Guatemala'
    });

    if (fecha > hoy) {
        return res.status(422).json({
            mensaje: 'La fecha no puede ser futura'
        });
    }

    // Validar nota
    if (
        nota != null &&
        (typeof nota !== 'string' || nota.length > 150)
    ) {
        return res.status(422).json({
            mensaje: 'La nota no puede superar los 150 caracteres'
        });
    }

    if (categoria === 'Otros' && !nota?.trim()) {
        return res.status(422).json({
            mensaje: 'La nota es obligatoria para la categoría Otros'
        });
    }

    // Validar fotografía
    if (valor >= 100 && !foto) {
        return res.status(422).json({
            mensaje: 'La fotografía es obligatoria desde Q100.00'
        });
    }

    let fotoUrl: string | null = null;
    let archivo: string | null = null;

    // Convertir Base64 a JPG para guardarlo
    if (foto != null && foto !== '') {
        if (
            typeof foto !== 'string' ||
            !/^[A-Za-z0-9+/]+={0,2}$/.test(foto) ||
            foto.length % 4 !== 0
        ) {
            return res.status(422).json({
                mensaje: 'La fotografía no es válida'
            });
        }

        const imagen = Buffer.from(foto, 'base64');

        if (
            imagen.length < 4 ||
            imagen.length > 3 * 1024 * 1024 ||
            imagen[0] !== 0xff ||
            imagen[1] !== 0xd8 ||
            imagen[imagen.length - 2] !== 0xff ||
            imagen[imagen.length - 1] !== 0xd9
        ) {
            return res.status(422).json({
                mensaje: 'La fotografía debe ser JPG y no superar 3 MB'
            });
        }

        const nombreArchivo = randomUUID() + '.jpg';

        await mkdir(uploadsDir, { recursive: true });

        archivo = path.join(uploadsDir, nombreArchivo);

        await writeFile(archivo, imagen);

        fotoUrl = '/uploads/' + nombreArchivo;
    }

    // Guardar gasto en PostgreSQL
    try {
        const resultado = await pool.query(
            `INSERT INTO gastos
            (usuario_id, descripcion, monto, categoria, fecha, nota, foto_url)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id, foto_url`,
            [
                usuarioId,
                descripcion.trim(),
                valor,
                categoria,
                fecha,
                nota?.trim() || null,
                fotoUrl
            ]
        );

        return res.status(201).json({
            mensaje: 'Gasto registrado correctamente',
            gasto: resultado.rows[0]
        });

    } catch (error) {
        if (archivo) {
            await rm(archivo, { force: true }).catch(console.error);
        }

        throw error;
    }
}

// Consultar los gastos
export async function listarGastos(req: Request, res: Response) {
    const usuarioId = res.locals.usuarioId;

    const resultado = await pool.query(
        `SELECT
            id,
            usuario_id,
            descripcion,
            monto::float8 AS monto,
            categoria,
            fecha::text AS fecha,
            nota,
            foto_url,
            created_at
         FROM gastos
         WHERE usuario_id = $1
         ORDER BY fecha DESC, id DESC`,
        [usuarioId]
    );

    return res.json(resultado.rows);
}

// Eliminar el gasto
export async function eliminarGasto(req: Request, res: Response) {
    const usuarioId = res.locals.usuarioId;
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
        return res.status(422).json({
            mensaje: 'ID de gasto inválido'
        });
    }

    const resultado = await pool.query(
        `DELETE FROM gastos
         WHERE id = $1 AND usuario_id = $2
         RETURNING foto_url`,
        [id, usuarioId]
    );

    if (resultado.rows.length === 0) {
        return res.status(404).json({
            mensaje: 'Gasto no encontrado'
        });
    }

    const fotoUrl = resultado.rows[0].foto_url;

    if (fotoUrl) {
        const archivo = path.join(
            uploadsDir,
            path.basename(fotoUrl)
        );

        await rm(archivo, { force: true }).catch(console.error);
    }

    return res.json({
        mensaje: 'Gasto eliminado correctamente'
    });
}

// Consultar fotografía
export async function obtenerFoto(req: Request, res: Response) {
    const usuarioId = res.locals.usuarioId;
    const archivo = req.params.archivo;

    if (
        typeof archivo !== 'string' ||
        !/^[a-f0-9-]{36}\.jpg$/.test(archivo)
    ) {
        return res.status(404).json({
            mensaje: 'Fotografía no encontrada'
        });
    }

    const resultado = await pool.query(
        `SELECT id FROM gastos
         WHERE foto_url = $1 AND usuario_id = $2`,
        ['/uploads/' + archivo, usuarioId]
    );

    if (resultado.rows.length === 0) {
        return res.status(404).json({
            mensaje: 'Fotografía no encontrada'
        });
    }

    res.setHeader('Cache-Control', 'private, no-store');

    return res.sendFile(archivo, {
        root: uploadsDir
    });
}
