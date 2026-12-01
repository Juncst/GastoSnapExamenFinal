import { Router } from 'express';
import {
    crearGasto,
    listarGastos,
    eliminarGasto
} from '../controllers/gastos.controller.js';

import { validarToken } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(validarToken);

router.post('/', crearGasto);
router.get('/', listarGastos);
router.delete('/:id', eliminarGasto);

export default router;
