import 'dotenv/config';
import express, { ErrorRequestHandler } from 'express';
import cors from 'cors';

import { pool } from './config/db.js';
import authRoutes from './routes/auth.routes.js';
import gastosRoutes from './routes/gastos.routes.js';
import { validarToken } from './middlewares/auth.middleware.js';
import { obtenerFoto } from './controllers/gastos.controller.js';

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Rutas
app.use('/auth', authRoutes);
app.use('/gastos', gastosRoutes);

// Acceso a las fotografías
app.get('/uploads/:archivo', validarToken, obtenerFoto);

// Ruta no encontrada
app.use((_req, res) => {
    res.status(404).json({
        mensaje: 'Ruta no encontrada'
    });
});

// Manejo de errores
const manejarError: ErrorRequestHandler = (error, req, res, next) => {
    if (res.headersSent) {
        next(error);
        return;
    }

    if ([400, 404, 413].includes(error.status)) {
        res.status(error.status).json({
            mensaje: 'No se pudo procesar la solicitud'
        });
        return;
    }

    console.error(error);

    res.status(500).json({
        mensaje: 'Error interno del servidor'
    });
};

app.use(manejarError);

// Iniciar servidor
async function iniciar() {
    if (!process.env.JWT_SECRET) {
        throw new Error('Debe configurar JWT_SECRET');
    }

    const resultado = await pool.query(
        'SELECT current_database() AS database'
    );

    console.log('Conexión exitosa con PostgreSQL');
    console.log('Base de datos:', resultado.rows[0].database);

    app.listen(PORT, '0.0.0.0', () => {
        console.log(`Backend ejecutándose en http://localhost:${PORT}`);
    });
}

iniciar().catch((error) => {
    console.error('Error al iniciar el backend:', error.message);
    process.exit(1);
});
