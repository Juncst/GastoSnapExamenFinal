import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export function validarToken(
    req: Request,
    res: Response,
    next: NextFunction
) {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith('Bearer ')) {
        return res.status(401).json({
            mensaje: 'Debe iniciar sesión'
        });
    }

    const token = authorization.split(' ')[1];

    try {
        const datos = jwt.verify(
            token,
            process.env.JWT_SECRET!,
            { algorithms: ['HS256'] }
        );

        if (typeof datos === 'string' || !datos.sub) {
            return res.status(401).json({
                mensaje: 'Token inválido'
            });
        }

        const usuarioId = Number(datos.sub);

        if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
            return res.status(401).json({
                mensaje: 'Token inválido'
            });
        }

        res.locals.usuarioId = usuarioId;

        next();

    } catch {
        return res.status(401).json({
            mensaje: 'Token inválido o expirado'
        });
    }
}
