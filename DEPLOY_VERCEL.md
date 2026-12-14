# Publicar en Vercel

## Qué está preparado

- `pnpm vercel-build`: Vercel lo usa en lugar de `build`. Genera el cliente de Prisma, aplica las migraciones si hay `DATABASE_URL` y compila Next.js.
- Adjuntos y fotos de perfil van a Supabase Storage cuando están `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`. En tu Mac, sin esas variables, se siguen guardando en `public/uploads`.

## Pasos en Vercel

1. Importá este repo en Vercel (framework: Next.js; no cambies el comando de build).
2. En Settings > Environment Variables cargá:
   - `DATABASE_URL`: la conexión que usa la app. En Supabase, botón **Connect** > "Transaction pooler" (puerto 6543). Reemplazá `[YOUR-PASSWORD]` por la contraseña de la base.
   - `DIRECT_URL`: la conexión para crear las tablas. En Supabase, **Connect** > "Session pooler" (puerto 5432), con la misma contraseña.
   - `SUPABASE_URL`: la URL del proyecto de Supabase.
   - `SUPABASE_SERVICE_ROLE_KEY`: la clave service_role (secreta, nunca en el frontend).
   - `SUPABASE_STORAGE_BUCKET` (opcional): por defecto `uploads`.
3. En Supabase > Storage creá un bucket público llamado `uploads`.
4. Volvé a desplegar. La primera vez se crean las tablas solas.

## Límites en Vercel

- Sin `DATABASE_URL` la app compila pero no deja entrar.
- Vercel acepta subidas de hasta unos 4,5 MB por archivo.
- El tiempo real usa memoria del servidor: los cambios de otro dispositivo aparecen al recargar.

## Opción automática: integración de Supabase con Vercel

En vez de copiar las variables a mano, podés conectar el proyecto de Supabase
con el de Vercel desde Supabase (Organization > Integrations > Vercel). La
integración carga sola POSTGRES_PRISMA_URL, POSTGRES_URL,
POSTGRES_URL_NON_POOLING, SUPABASE_URL y la clave de servicio, y la app las lee
sin cambios: el build usa el session pooler (puerto 5432) para las migraciones
y la app usa el transaction pooler (puerto 6543). Después hacé un Redeploy.

## Primera cuenta y registros

- Con la base vacía (sin `pnpm db:seed`), la primera persona que se registra en `/login` crea el workspace y queda como OWNER. El nombre sale de `WORKSPACE_NAME` si la definís; si no, "<tu nombre>'s Workspace".
- Después de esa primera cuenta, los registros quedan cerrados. Para dejar que otras personas se registren, agregá `OPEN_SIGNUP=true` en las variables de Vercel y volvé a publicar.
- No corras el seed en una URL pública: crea usuarios de prueba con la contraseña `password`.
