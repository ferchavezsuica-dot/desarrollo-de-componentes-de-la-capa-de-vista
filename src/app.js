'use strict';

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const { config } = require('./config/env');
const { authenticate } = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/error');

const authRoutes = require('./routes/auth.routes');
const tiendasRoutes = require('./routes/tiendas.routes');
const unidadesRoutes = require('./routes/unidades.routes');
const productosRoutes = require('./routes/productos.routes');
const stockRoutes = require('./routes/stock.routes');
const ventasRoutes = require('./routes/ventas.routes');
const proveedoresRoutes = require('./routes/proveedores.routes');
const comprasRoutes = require('./routes/compras.routes');
const pedidosRoutes = require('./routes/pedidos.routes');
const reportesRoutes = require('./routes/reportes.routes');
const usuariosRoutes = require('./routes/usuarios.routes');
const cajaRoutes = require('./routes/caja.routes');
const uploadsRoutes = require('./routes/uploads.routes');

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(morgan(config.isProduction ? 'combined' : 'dev'));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'surtia', env: config.nodeEnv });
});

const apiRouter = express.Router();
apiRouter.use('/tiendas', tiendasRoutes);
apiRouter.use('/unidades', unidadesRoutes);
apiRouter.use('/productos', productosRoutes);
apiRouter.use('/stock', stockRoutes);
apiRouter.use('/ventas', ventasRoutes);
apiRouter.use('/proveedores', proveedoresRoutes);
apiRouter.use('/compras', comprasRoutes);
apiRouter.use('/pedidos', pedidosRoutes);
apiRouter.use('/reportes', reportesRoutes);
apiRouter.use('/usuarios', usuariosRoutes);
apiRouter.use('/caja', cajaRoutes);
apiRouter.use('/uploads', uploadsRoutes);

app.use('/api/auth', authRoutes);
app.use('/api', authenticate, apiRouter);
app.use('/api', notFound);

app.use(express.static(path.join(__dirname, '..', 'public')));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
