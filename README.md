# Sistema de gimnasio

Aplicación para administrar miembros, membresías, pagos y visitas. La interfaz usa Vue 2 y Vuetify; la API usa PHP y MySQL/MariaDB.

## Instalación

1. Instala Node.js, PHP 7.4 o posterior con PDO MySQL y MySQL/MariaDB.
2. Crea la base de datos importando `sistema_gimnasio.sql` (o ejecuta `bd_esquema.sql`).
3. Crea un usuario de base de datos dedicado para la aplicación; no uses `root`. Configura estas variables en el entorno de PHP/Apache:

   - `GYM_DB_HOST`
   - `GYM_DB_NAME`
   - `GYM_DB_USER`
   - `GYM_DB_PASSWORD`

   El usuario necesita permisos de lectura y escritura sobre la base `sistema_gimnasio`. La API no utiliza credenciales predeterminadas y no funcionará hasta configurar estas variables.
4. Ejecuta `npm ci` y `npm run build`.
5. Sirve la aplicación y el directorio `api` desde el mismo origen, con HTTPS en despliegues reales. Al iniciar sin usuarios, la pantalla de acceso permite crear la primera cuenta. Usa una contraseña de al menos 12 caracteres.

Las sesiones usan cookies `HttpOnly`, `SameSite=Strict` y `Secure` bajo HTTPS. Las solicitudes de la API deben ser del mismo origen.

## Actualizar instalaciones existentes

Antes de desplegar, haz un respaldo de la base de datos. Asegúrate de que no haya nombres de usuario duplicados y crea el índice único:

```sql
ALTER TABLE usuarios ADD UNIQUE KEY usuario_unico (usuario);
```

Las cuentas creadas por la versión anterior con la contraseña temporal deberán cambiarla al iniciar sesión. Protege la instalación durante la actualización para que nadie más pueda usar esa contraseña temporal.
