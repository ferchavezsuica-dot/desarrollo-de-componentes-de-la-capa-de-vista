-- SURTIA - esquema normalizado
-- 18 tablas base + 7 vistas
-- Sin tablas stock/kardex. Sin columnas total/subtotal/vuelto/saldo.

-- 1. Rol
CREATE TABLE rol (
  id_rol INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(30) NOT NULL UNIQUE,
  descripcion VARCHAR(150)
) ENGINE=InnoDB;

-- 2. Tienda
CREATE TABLE tienda (
  id_tienda INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL UNIQUE,
  direccion VARCHAR(200),
  telefono VARCHAR(20),
  activo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

-- 3. Usuario
CREATE TABLE usuario (
  id_usuario INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  id_rol INT NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_usuario_rol FOREIGN KEY (id_rol) REFERENCES rol(id_rol)
) ENGINE=InnoDB;

-- 4. Usuario - Tienda (N:M)
CREATE TABLE usuario_tienda (
  id_usuario INT NOT NULL,
  id_tienda INT NOT NULL,
  PRIMARY KEY (id_usuario, id_tienda),
  CONSTRAINT fk_ut_usuario FOREIGN KEY (id_usuario)
    REFERENCES usuario(id_usuario),
  CONSTRAINT fk_ut_tienda FOREIGN KEY (id_tienda)
    REFERENCES tienda(id_tienda)
) ENGINE=InnoDB;

-- 5. Unidad de medida
CREATE TABLE unidad_medida (
  id_unidad INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(30) NOT NULL UNIQUE,
  abreviatura VARCHAR(10) NOT NULL
) ENGINE=InnoDB;

-- 6. Producto
CREATE TABLE producto (
  id_producto INT AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(50) NOT NULL UNIQUE,
  codigo_barras VARCHAR(50) UNIQUE,
  nombre VARCHAR(150) NOT NULL,
  id_unidad INT NOT NULL,
  costo DECIMAL(12,2) NOT NULL DEFAULT 0,
  precio DECIMAL(12,2) NOT NULL,
  stock_minimo DECIMAL(12,3) NOT NULL DEFAULT 0,
  imagen_url VARCHAR(500),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_producto_unidad FOREIGN KEY (id_unidad)
    REFERENCES unidad_medida(id_unidad)
) ENGINE=InnoDB;

-- 7. Lote
CREATE TABLE lote (
  id_lote INT AUTO_INCREMENT PRIMARY KEY,
  id_producto INT NOT NULL,
  codigo_lote VARCHAR(50) NOT NULL,
  fecha_vencimiento DATE,
  UNIQUE KEY uq_lote_producto_codigo (id_producto, codigo_lote),
  CONSTRAINT fk_lote_producto FOREIGN KEY (id_producto)
    REFERENCES producto(id_producto)
) ENGINE=InnoDB;

-- 8. Proveedor
CREATE TABLE proveedor (
  id_proveedor INT AUTO_INCREMENT PRIMARY KEY,
  razon_social VARCHAR(150) NOT NULL,
  ruc VARCHAR(11) UNIQUE,
  telefono VARCHAR(20),
  email VARCHAR(150),
  direccion VARCHAR(200),
  activo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

-- 9. Medio de pago
CREATE TABLE medio_pago (
  id_medio_pago INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(30) NOT NULL UNIQUE,
  activo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

-- 10. Caja
CREATE TABLE caja_sesion (
  id_caja_sesion INT AUTO_INCREMENT PRIMARY KEY,
  id_tienda INT NOT NULL,
  id_usuario_apertura INT NOT NULL,
  id_usuario_cierre INT,
  fecha_apertura DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  monto_inicial DECIMAL(12,2) NOT NULL DEFAULT 0,
  fecha_cierre DATETIME,
  monto_final DECIMAL(12,2),
  estado ENUM('ABIERTA','CERRADA') NOT NULL DEFAULT 'ABIERTA',
  UNIQUE KEY uq_caja_sesion_tienda (id_caja_sesion, id_tienda),
  CONSTRAINT fk_caja_apertura FOREIGN KEY (id_usuario_apertura, id_tienda)
    REFERENCES usuario_tienda(id_usuario, id_tienda),
  CONSTRAINT fk_caja_cierre FOREIGN KEY (id_usuario_cierre, id_tienda)
    REFERENCES usuario_tienda(id_usuario, id_tienda)
) ENGINE=InnoDB;

-- 11. Venta
CREATE TABLE venta (
  id_venta INT AUTO_INCREMENT PRIMARY KEY,
  id_tienda INT NOT NULL,
  id_usuario INT NOT NULL,
  id_medio_pago INT NOT NULL,
  id_caja_sesion INT,
  fecha_hora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  monto_recibido DECIMAL(12,2) NOT NULL DEFAULT 0,
  numero_comprobante VARCHAR(30) NOT NULL,
  estado ENUM('CONFIRMADA','ANULADA') NOT NULL DEFAULT 'CONFIRMADA',
  UNIQUE KEY uq_venta_comprobante (id_tienda, numero_comprobante),
  KEY idx_venta_fecha (id_tienda, fecha_hora),
  CONSTRAINT fk_venta_usuario_tienda FOREIGN KEY (id_usuario, id_tienda)
    REFERENCES usuario_tienda(id_usuario, id_tienda),
  CONSTRAINT fk_venta_medio_pago FOREIGN KEY (id_medio_pago)
    REFERENCES medio_pago(id_medio_pago),
  CONSTRAINT fk_venta_caja FOREIGN KEY (id_caja_sesion, id_tienda)
    REFERENCES caja_sesion(id_caja_sesion, id_tienda)
) ENGINE=InnoDB;

-- 12. Detalle de venta
CREATE TABLE detalle_venta (
  id_detalle_venta INT AUTO_INCREMENT PRIMARY KEY,
  id_venta INT NOT NULL,
  id_lote INT NOT NULL,
  cantidad DECIMAL(12,3) NOT NULL,
  precio_unitario DECIMAL(12,2) NOT NULL,
  UNIQUE KEY uq_detalle_venta_lote (id_venta, id_lote),
  CONSTRAINT fk_dv_venta FOREIGN KEY (id_venta) REFERENCES venta(id_venta),
  CONSTRAINT fk_dv_lote FOREIGN KEY (id_lote) REFERENCES lote(id_lote),
  CONSTRAINT chk_dv_cantidad CHECK (cantidad > 0),
  CONSTRAINT chk_dv_precio CHECK (precio_unitario >= 0)
) ENGINE=InnoDB;

-- 13. Ajuste de stock
CREATE TABLE ajuste_stock (
  id_ajuste INT AUTO_INCREMENT PRIMARY KEY,
  id_tienda INT NOT NULL,
  id_usuario INT NOT NULL,
  fecha_hora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  motivo ENUM('MERMA','VENCIMIENTO','PERDIDA','CORRECCION') NOT NULL,
  observacion VARCHAR(255),
  CONSTRAINT fk_ajuste_usuario_tienda FOREIGN KEY (id_usuario, id_tienda)
    REFERENCES usuario_tienda(id_usuario, id_tienda)
) ENGINE=InnoDB;

-- 14. Detalle de ajuste
CREATE TABLE detalle_ajuste (
  id_detalle_ajuste INT AUTO_INCREMENT PRIMARY KEY,
  id_ajuste INT NOT NULL,
  id_lote INT NOT NULL,
  cantidad DECIMAL(12,3) NOT NULL,
  tipo ENUM('ENTRADA','SALIDA') NOT NULL,
  UNIQUE KEY uq_detalle_ajuste (id_ajuste, id_lote, tipo),
  CONSTRAINT fk_da_ajuste FOREIGN KEY (id_ajuste)
    REFERENCES ajuste_stock(id_ajuste),
  CONSTRAINT fk_da_lote FOREIGN KEY (id_lote) REFERENCES lote(id_lote),
  CONSTRAINT chk_da_cantidad CHECK (cantidad > 0)
) ENGINE=InnoDB;

-- 15. Pedido de compra
CREATE TABLE pedido_compra (
  id_pedido INT AUTO_INCREMENT PRIMARY KEY,
  id_proveedor INT NOT NULL,
  id_tienda INT NOT NULL,
  id_usuario INT NOT NULL,
  fecha_hora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  estado ENUM('BORRADOR','ENVIADO','RECIBIDO','CANCELADO')
    NOT NULL DEFAULT 'BORRADOR',
  observacion VARCHAR(255),
  CONSTRAINT fk_pedido_proveedor FOREIGN KEY (id_proveedor)
    REFERENCES proveedor(id_proveedor),
  CONSTRAINT fk_pedido_usuario_tienda FOREIGN KEY (id_usuario, id_tienda)
    REFERENCES usuario_tienda(id_usuario, id_tienda)
) ENGINE=InnoDB;

-- 16. Detalle de pedido
CREATE TABLE detalle_pedido_compra (
  id_detalle_pedido INT AUTO_INCREMENT PRIMARY KEY,
  id_pedido INT NOT NULL,
  id_producto INT NOT NULL,
  cantidad DECIMAL(12,3) NOT NULL,
  costo_unitario_estimado DECIMAL(12,2) NOT NULL DEFAULT 0,
  UNIQUE KEY uq_detalle_pedido_producto (id_pedido, id_producto),
  CONSTRAINT fk_dpc_pedido FOREIGN KEY (id_pedido)
    REFERENCES pedido_compra(id_pedido),
  CONSTRAINT fk_dpc_producto FOREIGN KEY (id_producto)
    REFERENCES producto(id_producto),
  CONSTRAINT chk_dpc_cantidad CHECK (cantidad > 0),
  CONSTRAINT chk_dpc_costo CHECK (costo_unitario_estimado >= 0)
) ENGINE=InnoDB;

-- 17. Compra
CREATE TABLE compra (
  id_compra INT AUTO_INCREMENT PRIMARY KEY,
  id_proveedor INT NOT NULL,
  id_tienda INT NOT NULL,
  id_usuario INT NOT NULL,
  id_pedido INT,
  fecha_hora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  estado ENUM('REGISTRADA','ANULADA') NOT NULL DEFAULT 'REGISTRADA',
  CONSTRAINT fk_compra_proveedor FOREIGN KEY (id_proveedor)
    REFERENCES proveedor(id_proveedor),
  CONSTRAINT fk_compra_usuario_tienda FOREIGN KEY (id_usuario, id_tienda)
    REFERENCES usuario_tienda(id_usuario, id_tienda),
  CONSTRAINT fk_compra_pedido FOREIGN KEY (id_pedido)
    REFERENCES pedido_compra(id_pedido)
) ENGINE=InnoDB;

-- 18. Detalle de compra
CREATE TABLE detalle_compra (
  id_detalle_compra INT AUTO_INCREMENT PRIMARY KEY,
  id_compra INT NOT NULL,
  id_lote INT NOT NULL,
  cantidad DECIMAL(12,3) NOT NULL,
  costo_unitario DECIMAL(12,2) NOT NULL,
  UNIQUE KEY uq_detalle_compra_lote (id_compra, id_lote),
  CONSTRAINT fk_dc_compra FOREIGN KEY (id_compra) REFERENCES compra(id_compra),
  CONSTRAINT fk_dc_lote FOREIGN KEY (id_lote) REFERENCES lote(id_lote),
  CONSTRAINT chk_dc_cantidad CHECK (cantidad > 0),
  CONSTRAINT chk_dc_costo CHECK (costo_unitario >= 0)
) ENGINE=InnoDB;

-- Vistas
CREATE OR REPLACE VIEW v_kardex AS
SELECT
  CONCAT('V', dv.id_detalle_venta) AS id_movimiento,
  v.fecha_hora,
  'VENTA' AS origen,
  v.id_venta AS id_documento,
  v.id_tienda,
  dv.id_lote,
  l.id_producto,
  'SALIDA' AS tipo,
  dv.cantidad,
  v.id_usuario
FROM detalle_venta dv
JOIN venta v ON v.id_venta = dv.id_venta
JOIN lote l ON l.id_lote = dv.id_lote
WHERE v.estado = 'CONFIRMADA'
UNION ALL
SELECT
  CONCAT('C', dc.id_detalle_compra),
  c.fecha_hora,
  'COMPRA',
  c.id_compra,
  c.id_tienda,
  dc.id_lote,
  l.id_producto,
  'ENTRADA',
  dc.cantidad,
  c.id_usuario
FROM detalle_compra dc
JOIN compra c ON c.id_compra = dc.id_compra
JOIN lote l ON l.id_lote = dc.id_lote
WHERE c.estado = 'REGISTRADA'
UNION ALL
SELECT
  CONCAT('A', da.id_detalle_ajuste),
  a.fecha_hora,
  'AJUSTE',
  a.id_ajuste,
  a.id_tienda,
  da.id_lote,
  l.id_producto,
  da.tipo,
  da.cantidad,
  a.id_usuario
FROM detalle_ajuste da
JOIN ajuste_stock a ON a.id_ajuste = da.id_ajuste
JOIN lote l ON l.id_lote = da.id_lote;

CREATE OR REPLACE VIEW v_stock_actual AS
SELECT
  id_tienda,
  id_lote,
  id_producto,
  SUM(CASE WHEN tipo = 'ENTRADA' THEN cantidad ELSE -cantidad END)
    AS cantidad
FROM v_kardex
GROUP BY id_tienda, id_lote, id_producto;

CREATE OR REPLACE VIEW v_stock_bajo AS
SELECT
  s.id_tienda,
  s.id_lote,
  s.id_producto,
  s.cantidad,
  p.nombre,
  p.stock_minimo
FROM v_stock_actual s
JOIN producto p ON p.id_producto = s.id_producto
WHERE s.cantidad <= p.stock_minimo;

CREATE OR REPLACE VIEW v_venta_total AS
SELECT
  v.id_venta,
  COALESCE(SUM(dv.cantidad * dv.precio_unitario), 0) AS total
FROM venta v
LEFT JOIN detalle_venta dv ON dv.id_venta = v.id_venta
WHERE v.estado = 'CONFIRMADA'
GROUP BY v.id_venta;

CREATE OR REPLACE VIEW v_compra_total AS
SELECT
  c.id_compra,
  COALESCE(SUM(dc.cantidad * dc.costo_unitario), 0) AS total
FROM compra c
LEFT JOIN detalle_compra dc ON dc.id_compra = c.id_compra
WHERE c.estado = 'REGISTRADA'
GROUP BY c.id_compra;

CREATE OR REPLACE VIEW v_pedido_total AS
SELECT
  p.id_pedido,
  COALESCE(SUM(dpc.cantidad * dpc.costo_unitario_estimado), 0)
    AS total_estimado
FROM pedido_compra p
LEFT JOIN detalle_pedido_compra dpc ON dpc.id_pedido = p.id_pedido
GROUP BY p.id_pedido;

CREATE OR REPLACE VIEW v_caja_resumen AS
SELECT
  cs.id_caja_sesion,
  cs.id_tienda,
  cs.monto_inicial,
  cs.monto_final,
  COALESCE(
    SUM(CASE WHEN mp.nombre = 'EFECTIVO' THEN vt.total ELSE 0 END),
    0
  ) AS ventas_efectivo
FROM caja_sesion cs
LEFT JOIN venta v ON v.id_caja_sesion = cs.id_caja_sesion
LEFT JOIN v_venta_total vt ON vt.id_venta = v.id_venta
LEFT JOIN medio_pago mp ON mp.id_medio_pago = v.id_medio_pago
GROUP BY cs.id_caja_sesion, cs.id_tienda, cs.monto_inicial, cs.monto_final;
