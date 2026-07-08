# Red de Emergencia

MVP para registrar pacientes por personal autorizado y permitir su búsqueda pública durante una emergencia. Construido con Next.js 16, TypeScript, Tailwind CSS y Supabase.

## Funciones

- Búsqueda pública mobile-first, con debounce, filtros, paginación y límite de 20 resultados.
- Inicio de sesión con Supabase Auth.
- CRUD médico protegido tanto en el servidor como por Row Level Security.
- Eliminación y gestión de usuarios exclusivas para administradores.
- Importación CSV validada (hasta 500 filas), por lotes y con deduplicación.
- Auditoría automática de altas, cambios y eliminaciones.
- Interfaz tolerante a una configuración local todavía incompleta.

## Instalación local

Requisitos: Node.js 20.9 o superior, npm y un proyecto Supabase.

```powershell
npm install
Copy-Item .env.local.example .env.local
npm run dev
```

Abra `http://localhost:3000`. Complete `.env.local` con:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://SU_PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=su_clave_anon_publica
SUPABASE_SERVICE_ROLE_KEY=su_clave_service_role_privada
```

`NEXT_PUBLIC_SUPABASE_ANON_KEY` está diseñada para el navegador y queda limitada por RLS. `SUPABASE_SERVICE_ROLE_KEY` es privada: solo se usa en el servidor para crear cuentas desde `/admin/usuarios`. No use el prefijo `NEXT_PUBLIC_` para esa clave. Si no se configura, todo funciona salvo la creación de cuentas desde el panel.

## Base de datos y primer administrador

La migración está en `supabase/migrations/202607030001_initial_schema.sql`. Con Supabase CLI:

```powershell
npx supabase login
npx supabase link --project-ref SU_PROJECT_REF
npx supabase db push
```

Como alternativa, copie la migración completa al SQL Editor de Supabase.

1. En Supabase Dashboard, vaya a **Authentication > Users** y cree el primer usuario.
2. Copie su UUID.
3. En SQL Editor ejecute, sustituyendo el UUID:

```sql
update public.profiles
set rol = 'admin', nombre = 'Administrador'
where id = 'UUID_DEL_USUARIO';
```

Desactive el registro público en **Authentication > Providers > Email**. Las cuentas siguientes se crean desde `/admin/usuarios`.

## Importación CSV

Descargue `public/plantilla-pacientes.csv` o use el enlace del panel. Las columnas son:

```text
nombre,apellido,cedula,edad,sexo,fecha_nacimiento,estado_medico,observaciones_generales,fecha_ingreso,hospital
```

Fechas: `AAAA-MM-DD`; fecha de ingreso: ISO 8601 recomendado. `nombre` y `apellido` son obligatorios. La importación omite cédulas ya existentes; si no hay cédula, compara nombre + apellido + fecha de nacimiento.

## Seguridad

- RLS está activa en las tres tablas.
- `patients` no concede acceso directo a `anon`; la vista `public_patients` expone solo campos aprobados.
- Cada Server Action vuelve a comprobar usuario y rol. El proxy solo refresca la sesión y redirige; no es la única barrera.
- Zod valida formularios e importación. PostgreSQL aplica restricciones adicionales.
- El buscador aplica 30 solicitudes por minuto por IP, como protección básica por instancia. Para operación de emergencia a escala, configure además Vercel Firewall/Rate Limiting o un limitador distribuido (por ejemplo Upstash).
- Las observaciones son públicas. El personal no debe escribir diagnósticos privados ni información sensible innecesaria.
- No hay datos ficticios ni seed de producción.

## Verificación

```powershell
npm run lint
npm run build
```

## Deploy en Vercel

1. Importe el repositorio en Vercel.
2. Configure las tres variables en **Project Settings > Environment Variables**.
3. Marque `SUPABASE_SERVICE_ROLE_KEY` como sensible y limítela a Production/Preview según necesidad.
4. Despliegue. Vercel detecta Next.js automáticamente.
5. En Supabase Auth, agregue la URL de producción en **URL Configuration**.
6. Pruebe con una cuenta `medico` y otra `admin`; confirme que un usuario anónimo no puede escribir.

Antes de abrir el portal al público, revise los textos legales, minimización de datos, consentimiento y tiempo de retención con la dirección del hospital. Este repositorio implementa controles técnicos, pero no sustituye esa evaluación.

