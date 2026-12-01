import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';

export async function registro(req: Request, res: Response) {
    const { nombre, correo, password } = req.body ?? {};

    if (
        typeof nombre !== 'string' ||
        !nombre.trim() ||
        nombre.trim().length > 100 ||
        typeof correo !== 'string' ||
        correo.length > 255 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim()) ||
        typeof password !== 'string' ||
        password.length < 6 ||
        Buffer.byteLength(password) > 72
    ) {
        return res.status(422).json({
            mensaje: 'Los datos ingresados no son válidos'
        });
    }

    const hash = await bcrypt.hash(password, 12); //hasheo de la contra

    const resultado = await pool.query(
        `INSERT INTO usuarios (nombre, correo, password_hash)
         VALUES ($1, $2, $3)
         ON CONFLICT (correo) DO NOTHING
         RETURNING id, nombre, correo`,
        [nombre.trim(), correo.trim().toLowerCase(), hash]
    );

    if (resultado.rows.length === 0) {
        return res.status(409).json({
            mensaje: 'El correo ya está registrado'
        });
    }

    return res.status(201).json({
        mensaje: 'Usuario registrado correctamente',
        usuario: resultado.rows[0]
    });
}

export async function login(req: Request, res: Response) {
    const { correo, password } = req.body ?? {};

    if (
        typeof correo !== 'string' ||
        !correo.trim() ||
        typeof password !== 'string' ||
        !password ||
        Buffer.byteLength(password) > 72
    ) {
        return res.status(422).json({
            mensaje: 'Ingrese el correo y la contraseña'
        });
    }

    const resultado = await pool.query(
        'SELECT * FROM usuarios WHERE correo = $1',
        [correo.trim().toLowerCase()]
    );

    const usuario = resultado.rows[0];

    if (!usuario || !(await bcrypt.compare(password, usuario.password_hash))) {
        return res.status(401).json({
            mensaje: 'Correo o contraseña incorrectos'
        });
    }

    const token = jwt.sign(
        { sub: String(usuario.id) },
        process.env.JWT_SECRET!,
        { algorithm: 'HS256', expiresIn: '2h' }
    );

    return res.json({
        mensaje: 'Inicio de sesión correcto',
        token,
        usuario: {
            id: usuario.id,
            nombre: usuario.nombre,
            correo: usuario.correo
        }
    });
}
