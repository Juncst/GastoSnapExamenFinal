# GastoSnap

Aplicación móvil para registrar gastos personales en quetzales. Permite iniciar sesión, tomar fotografías de recibos, filtrar gastos por categoría y consultar el total de los gastos visibles.

El proyecto usa Ionic y Angular con TypeScript y componentes standalone. Capacitor integra Android, Camera y Preferences. El backend utiliza Node.js, Express, PostgreSQL, JWT y bcrypt.

## Requisitos

- Node.js 26 y npm 11.
- PostgreSQL y un cliente como `psql` o pgAdmin.
- Ionic CLI. Si hace falta, instala la versión del proyecto con `npm install -g @ionic/cli@7.2.1`.
- Android Studio, Android SDK 37, JDK 25 para el daemon de Gradle y un emulador con cámara configurada.

## Base de datos y backend

1. Crea una base de datos llamada `gastosnap_db` en PostgreSQL.
2. Ejecuta [database.sql](backend/sql/database.sql) en esa base para crear las tablas. Desde la raíz puedes usar `psql -U postgres -d gastosnap_db -f backend/sql/database.sql`.
3. Dentro de `backend`, copia `.env.example` a `.env`. Configura `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER` y `PGPASSWORD` con los datos de tu instalación. Asigna un valor secreto propio a `JWT_SECRET` y usa el puerto `3000` para conservar la URL configurada en la app.
4. Instala las dependencias y deja el servidor en ejecución.

```sh
cd backend
npm ci
npm run dev
```

El emulador accede al servidor de la computadora mediante `http://10.0.2.2:3000`. La API guarda los recibos JPEG en `backend/uploads` y exige un JWT para consultarlos.

## Compilar y ejecutar en Android

Desde la raíz, en otra terminal:

```sh
cd mobile
npm ci
ionic build
npx cap sync android
```

Abre `mobile/android` como proyecto existente en Android Studio. Espera la sincronización de Gradle, selecciona el módulo `app` y el emulador API 37, y presiona **Run**. Para probar la captura, configura una cámara trasera virtual o una webcam en el emulador y acepta el permiso de cámara en la aplicación.

Si PowerShell bloquea los scripts de npm o Ionic, ejecuta `npm.cmd`, `ionic.cmd` y `npx.cmd` en esa terminal. Cuando cambie el código de Ionic, ejecuta de nuevo la compilación y sincronización antes de abrir la nueva versión en el emulador.
