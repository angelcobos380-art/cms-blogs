# Guía de Despliegue — CMS Blogs (Full-Stack Headless CMS)

Todo el producto CMS (tanto el **Backend API en FastAPI** como el **Panel de Administración en React**) vive en este único repositorio **`cms-blogs`**. Cualquier sitio web público (como `Portafolio-Blog` en Astro) es únicamente un consumidor externo que lee la API pública del CMS.

---

## 1. Arquitectura real en producción

```text
Repositorio: cms-blogs (El producto CMS completo)
  ├── backend/ (FastAPI)  ──► se despliega en Render (API + PostgreSQL + Cloudinary)
  └── src/ (Panel React)  ──► se despliega en Vercel / Netlify (Panel Admin del CMS)

Repositorio externo: Portafolio-Blog (100% Frontend Astro)
  └── Solo consume PUBLIC_CMS_BASE_URL ◄── API Pública de cms-blogs (/api/v1/public/*)
```

---

## 2. Preparar servicios gratuitos externos (5 min)

Antes de desplegar `cms-blogs`, crea estos dos recursos para que tu backend tenga persistencia real:

1. **PostgreSQL** (en [Neon](https://neon.tech), [Supabase](https://supabase.com) o Render Postgres):
   - Crea un proyecto nuevo y copia la cadena de conexión `DATABASE_URL` (`postgresql://...`).
2. **Cloudinary** (en [cloudinary.com](https://cloudinary.com)):
   - Copia de tu Dashboard:
     - `CLOUDINARY_CLOUD_NAME`
     - `CLOUDINARY_API_KEY`
     - `CLOUDINARY_API_SECRET`

---

## 3. Desplegar el Backend del CMS en Render (desde `cms-blogs`)

Este repositorio ya incluye [`render.yaml`](./render.yaml) configurado con `rootDir: backend`, Docker, migraciones automáticas de Alembic (`entrypoint.sh`) y healthcheck en `/health`.

1. Entra a [render.com](https://render.com) → **New + → Blueprint** (o **Web Service**).
2. Selecciona el repositorio **`angelcobos380-art/cms-blogs`** (rama `main`).
3. Si usas **Web Service** manual, verifica que **Root Directory** sea `backend` y **Runtime** sea `Docker` (si usas **Blueprint**, `render.yaml` lo configura solo).
4. Carga las variables de entorno:

| Variable | Valor | Notas |
|---|---|---|
| `SECRET_KEY` | *(Generada automáticamente o aleatoria)* | Ej.: `python -c "import secrets; print(secrets.token_urlsafe(48))"` |
| `ADMIN_EMAIL` | `tu-correo@ejemplo.com` | Correo con el que iniciarás sesión en el CMS |
| `ADMIN_PASSWORD` | `TuPasswordSegura!` | Contraseña inicial del administrador |
| `DATABASE_URL` | `postgresql://...` | Cadena de conexión de Neon / Supabase / Render |
| `STORAGE_BACKEND` | `cloudinary` | Evita perder imágenes cuando el contenedor reinicie |
| `CLOUDINARY_CLOUD_NAME` | `<tu-cloud-name>` | De tu panel de Cloudinary |
| `CLOUDINARY_API_KEY` | `<tu-api-key>` | De tu panel de Cloudinary |
| `CLOUDINARY_API_SECRET` | `<tu-api-secret>` | De tu panel de Cloudinary |
| `CORS_ORIGINS` | `http://localhost:5173` | Valor inicial; en el **Paso 5** pondrás el dominio real |
| `REBUILD_WEBHOOK_URL` | *(vacío por ahora)* | Deploy Hook de tu sitio público (opcional) |

5. Espera a que termine el despliegue, copia la URL de tu API (ej. `https://cms-api-xxxx.onrender.com`) y abre `https://cms-api-xxxx.onrender.com/health` → debe responder `{"status":"ok"}`.

---

## 4. Desplegar el Panel Admin del CMS en Vercel (desde `cms-blogs`)

Ahora despliega la interfaz administrativa desde **este mismo repositorio `cms-blogs`**:

1. Entra a [vercel.com](https://vercel.com) → **Add New Project** e importa **`angelcobos380-art/cms-blogs`** (rama `main`).
2. Verifica la configuración:
   - **Root Directory:** `./` *(la raíz del repositorio)*
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. En **Environment Variables**, agrega:

| Variable | Valor | Obligatoria |
|---|---|---|
| `VITE_API_URL` | `https://cms-api-xxxx.onrender.com/api/v1` | Sí |
| `VITE_ENABLE_MOCKS` | `false` | Sí |
| `VITE_APP_NAME` | `CMS Admin` | Opcional |
| `VITE_AUTOSAVE_DELAY_MS` | `2000` | Opcional |

4. Haz clic en **Deploy** y copia el dominio generado (ej. `https://cms-blogs.vercel.app`).

> [!IMPORTANT]
> Las variables `VITE_*` se incrustan durante el build. Si cambias `VITE_API_URL` más adelante en Vercel o Netlify, ejecuta un **Redeploy**.

*(También puedes desplegarlo en **Netlify** con los mismos valores; [`public/_redirects`](./public/_redirects) ya está incluido).*

---

## 5. Autorizar CORS y conectar tu sitio público (`Portafolio-Blog`)

1. **Actualizar CORS en Render:**
   - Ve a tu servicio `cms-api` en Render → **Environment**.
   - Actualiza `CORS_ORIGINS` con la URL de tu panel CMS y la de cualquier sitio público que tengas conectado (separadas por coma y **sin `/` al final**):
     ```text
     https://cms-blogs.vercel.app,https://portafolio-blog-nine.vercel.app
     ```
2. **Conectar `Portafolio-Blog` (solo frontend Astro):**
   - En el proyecto de Vercel (o secretos de GitHub Actions) de `Portafolio-Blog`, configura únicamente:
     ```text
     PUBLIC_CMS_BASE_URL=https://cms-api-xxxx.onrender.com/api/v1
     ```
   - *(Opcional)* En Vercel dentro de `Portafolio-Blog`, ve a **Settings → Git → Deploy Hooks**, crea un hook y pega esa URL en `REBUILD_WEBHOOK_URL` dentro de Render (`cms-api`). Así, cada vez que publiques o actualices un post en el CMS, tu portafolio Astro se actualizará automáticamente.

---

## 6. Checklist de verificación final

- [ ] `https://cms-api-xxxx.onrender.com/health` devuelve `{"status":"ok"}`.
- [ ] `https://cms-blogs.vercel.app/login` permite iniciar sesión con `ADMIN_EMAIL` y `ADMIN_PASSWORD`.
- [ ] El **Dashboard** carga sin errores de red ni CORS.
- [ ] Puedes crear un artículo en `BORRADOR`, subir una imagen (se guarda en Cloudinary), elegir plantilla y pasarlo a `PUBLICADO`.
- [ ] Tu sitio público (`Portafolio-Blog`) muestra los artículos publicados desde `PUBLIC_CMS_BASE_URL`.
