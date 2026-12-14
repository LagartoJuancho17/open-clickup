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

## Entrar con Google

La pantalla de `/login` tiene el botón "Continue with Google". Para que funcione:

1. En Google Cloud Console (console.cloud.google.com), creá un proyecto o usá uno existente.
2. En "Google Auth Platform" (o "APIs & Services > OAuth consent screen"), configurá la pantalla de consentimiento: tipo "External", nombre de la app y tu email de soporte. Podés dejarla en modo "Testing" y agregar tu cuenta como usuario de prueba.
3. En "Clients" (o "Credentials > Create credentials > OAuth client ID"), creá un cliente de tipo "Web application" con:
   - Authorized JavaScript origins: `https://open-clickup.vercel.app`
   - Authorized redirect URIs: `https://open-clickup.vercel.app/api/auth/google/callback`
4. En Vercel > open-clickup > Settings > Environment Variables (Production), agregá `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` con los valores del cliente. Opcional: `APP_URL=https://open-clickup.vercel.app` si usás un dominio propio.
5. Volvé a publicar.

Quién puede entrar con Google:

- Una cuenta que ya existe en la app entra si su email de Google es el mismo.
- Una cuenta nueva se crea solo si es la primera de todas, si su email está en `ALLOWED_EMAILS` (separados por comas) o si `OPEN_SIGNUP=true`.
