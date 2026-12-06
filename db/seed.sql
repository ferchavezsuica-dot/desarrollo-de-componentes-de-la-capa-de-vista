-- SURTIA - datos de ejemplo (idempotente)
-- Contraseñas: admin123 / empleado123 (bcryptjs, 10 rondas)

-- Roles
INSERT INTO rol (id_rol, nombre, descripcion) VALUES
  (1, 'ADMINISTRADOR', 'Acceso a RMS, reportes, configuración y POS'),
  (2, 'EMPLEADO', 'Acceso a POS y consulta de stock')
ON DUPLICATE KEY UPDATE
  nombre = VALUES(nombre), descripcion = VALUES(descripcion);

-- Tiendas
INSERT INTO tienda (id_tienda, nombre, direccion, telefono, activo) VALUES
  (1, 'Tienda Principal', 'Av. Los Andes 123', '999111222', TRUE),
  (2, 'Tienda Norte', 'Jr. Comercio 456', '999333444', TRUE)
ON DUPLICATE KEY UPDATE
  nombre = VALUES(nombre), direccion = VALUES(direccion),
  telefono = VALUES(telefono), activo = VALUES(activo);

-- Usuarios (password_hash = bcrypt de admin123 / empleado123)
INSERT INTO usuario
  (id_usuario, nombre, email, password_hash, id_rol, activo) VALUES
  (1, 'Administrador', 'admin@surtia.local',
   '$2a$10$8qM/JzDzd8xmi9Y2Tl2hHOaOCcN5VkZnWQL.7LoKXZbSBp0S/adui', 1, TRUE),
  (2, 'Empleado', 'empleado@surtia.local',
   '$2a$10$gWF5ekeywNteELZhjzUuputDgDTh08a82Aompi08X5nLYUPSW6QqG', 2, TRUE)
ON DUPLICATE KEY UPDATE
  nombre = VALUES(nombre), email = VALUES(email),
  password_hash = VALUES(password_hash), id_rol = VALUES(id_rol),
  activo = VALUES(activo);

-- Usuario - Tienda
INSERT INTO usuario_tienda (id_usuario, id_tienda) VALUES
  (1, 1), (1, 2), (2, 1)
ON DUPLICATE KEY UPDATE id_usuario = VALUES(id_usuario);

-- Unidades de medida
INSERT INTO unidad_medida (id_unidad, nombre, abreviatura) VALUES
  (1, 'UNIDAD', 'UND'),
  (2, 'CAJA', 'CJA'),
  (3, 'KILOGRAMO', 'KG')
ON DUPLICATE KEY UPDATE
  nombre = VALUES(nombre), abreviatura = VALUES(abreviatura);

-- Productos
INSERT INTO producto
  (id_producto, codigo, codigo_barras, nombre, id_unidad, costo, precio,
   stock_minimo, activo) VALUES
  (1, 'P001', '7750000000011', 'Arroz 1 kg', 1, 3.50, 5.00, 10, TRUE),
  (2, 'P002', '7750000000028', 'Azúcar 1 kg', 1, 3.20, 4.50, 8, TRUE),
  (3, 'P003', '7750000000035', 'Leche 1 L', 1, 3.80, 5.50, 12, TRUE)
ON DUPLICATE KEY UPDATE
  codigo_barras = VALUES(codigo_barras), nombre = VALUES(nombre),
  id_unidad = VALUES(id_unidad), costo = VALUES(costo),
  precio = VALUES(precio), stock_minimo = VALUES(stock_minimo),
  activo = VALUES(activo);

-- Lotes
INSERT INTO lote
  (id_lote, id_producto, codigo_lote, fecha_vencimiento) VALUES
  (1, 1, 'L-ARROZ-2026-01', '2026-12-31'),
  (2, 2, 'L-AZUCAR-2026-01', '2027-06-30'),
  (3, 3, 'L-LECHE-2026-01', '2027-08-31'),
  (4, 1, 'L-ARROZ-2026-02', '2027-03-31')
ON DUPLICATE KEY UPDATE
  id_producto = VALUES(id_producto), codigo_lote = VALUES(codigo_lote),
  fecha_vencimiento = VALUES(fecha_vencimiento);

-- Proveedor
INSERT INTO proveedor
  (id_proveedor, razon_social, ruc, telefono, email, direccion, activo) VALUES
  (1, 'Distribuidora Andina SAC', '20123456789', '014445566',
   'ventas@andina.local', 'Av. Industrial 789', TRUE)
ON DUPLICATE KEY UPDATE
  razon_social = VALUES(razon_social), ruc = VALUES(ruc),
  telefono = VALUES(telefono), email = VALUES(email),
  direccion = VALUES(direccion), activo = VALUES(activo);

-- Medios de pago
INSERT INTO medio_pago (id_medio_pago, nombre, activo) VALUES
  (1, 'EFECTIVO', TRUE),
  (2, 'YAPE', TRUE),
  (3, 'PLIN', TRUE),
  (4, 'TARJETA', TRUE)
ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), activo = VALUES(activo);

-- Stock inicial mediante ajuste (NO existe tabla stock)
INSERT INTO ajuste_stock
  (id_ajuste, id_tienda, id_usuario, motivo, observacion) VALUES
  (1, 1, 1, 'CORRECCION', 'Carga de stock inicial')
ON DUPLICATE KEY UPDATE
  id_tienda = VALUES(id_tienda), id_usuario = VALUES(id_usuario),
  motivo = VALUES(motivo), observacion = VALUES(observacion);

INSERT INTO detalle_ajuste
  (id_detalle_ajuste, id_ajuste, id_lote, cantidad, tipo) VALUES
  (1, 1, 1, 50, 'ENTRADA'),
  (2, 1, 2, 30, 'ENTRADA'),
  (3, 1, 3, 40, 'ENTRADA'),
  (4, 1, 4, 20, 'ENTRADA')
ON DUPLICATE KEY UPDATE
  id_ajuste = VALUES(id_ajuste), id_lote = VALUES(id_lote),
  cantidad = VALUES(cantidad), tipo = VALUES(tipo);
