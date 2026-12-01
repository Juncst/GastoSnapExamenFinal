CREATE TABLE usuarios (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    correo VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE gastos (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
    descripcion VARCHAR(50) NOT NULL,
    monto NUMERIC(12,2) NOT NULL CHECK (monto > 0),
    categoria VARCHAR(30) NOT NULL CHECK (
        categoria IN (
            'Alimentación',
            'Transporte',
            'Servicios',
            'Entretenimiento',
            'Otros'
        )
    ),
    fecha DATE NOT NULL,
    nota VARCHAR(150),
    foto_url TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);