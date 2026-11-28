<div align="center">

# CMS Blogs — Full-Stack Headless CMS

Sistema **CMS Headless completo** con **API Backend en FastAPI + SQLModel + Alembic** y **Panel de Administración en React 19 + TypeScript + Vite**, diseñado para crear y publicar blogs, gestionar plantillas con *design tokens* JSON, almacenar multimedia y exponer contenido mediante API REST a cualquier frontend público (Astro, Next.js, etc.).

![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=flat-square&logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.12+-3776AB?style=flat-square&logo=python&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL_%2F_SQLite-Ready-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Tiptap](https://img.shields.io/badge/Editor-Tiptap_v3-111827?style=flat-square)
![License](https://img.shields.io/badge/License-MIT-4f46e5?style=flat-square)

</div>

---

## Características principales

### ⚙️ Backend Headless API (`backend/` — FastAPI)
- **Autenticación y seguridad:** login con JWT / cookies `HttpOnly` + `Secure`, protección CORS configurable y sanitización HTML en servidor.
- **Persistencia y migraciones:** **SQLModel + SQLAlchemy + Alembic**, compatible con **SQLite** en desarrollo y **PostgreSQL** (Neon, Supabase, Render) en producción.
- **API Administrativa (`/api/v1/*`):** CRUD completo de publicaciones (`draft`, `published`, `archived`), plantillas de *design tokens*, proyectos, subida de archivos (**Cloudinary** o disco local) y analítica agregada.
- **API Pública (`/api/v1/public/*`):** endpoints de lectura rápida y registro de vistas para que cualquier sitio web externo consuma el contenido publicado sin acoplarse al panel.
- **Webhooks de despliegue:** disparo automático a `REBUILD_WEBHOOK_URL` al publicar, actualizar o archivar contenido para reconstruir sitios estáticos (SSG).

### 📊 Panel Admin — Dashboard (`/dashboard`)
- **KPIs consolidados:** vistas del periodo con tendencia (`%`), tasa de publicación, borradores pendientes y promedio de vistas por artículo.
- **Analítica por artículo y global:** gráfica de visitas en el tiempo (Recharts) filtrable por rango (`7d`, `30d`, `12m`), granularidad (`Día`, `Semana`) y **por publicación específica**.
- **Salud editorial:** distribución por estado (donut), cadencia mensual (*Creados vs. Publicados*), top tags, recientes y ranking interactivo.

### ✍️ Blogs y Editor WYSIWYG (`/blogs` y `/blogs/:postId`)
- **Ciclo de 3 estados:** `BORRADOR` ↔ `PUBLICADO` ↔ `ARCHIVADO` (reversible), con checklist previa de validación al publicar.
- **Guardado inteligente:** autoguardado *debounced* en `BORRADOR`, y respaldo local + confirmación explícita (**Actualizar publicación**) en `PUBLICADO` para evitar *rebuilds* innecesarios.
- **Edición sobre la vista previa (`TemplateScope`):** énfasis en la sección activa (`ActiveBlock`), callouts (`info`, `tip`, `warning`, `danger`), código, citas, imágenes con pie de foto y `ReaderPreview` (escritorio y móvil).
- **Inspector de 4 pestañas:** **Estilo**, **Detalles**, **SEO** e **Índice** (métricas de lectura y navegación por encabezados).

### 🎨 Estudio de Plantillas (`/templates`)
- **Design Tokens JSON:** nunca CSS libre; los mismos tokens estilizan el editor y cualquier sitio web consumidor.
- **Editor interactivo:** vista previa clicable a la izquierda y controles por capas (**Colores**, **Tipografía**, **Layout**, **Bloques**) a la derecha, además de 3 estilos base predefinidos.

---

## Arquitectura del repositorio

```text
cms-blogs/
├── backend/                # API Headless (FastAPI + SQLModel + Alembic)
│   ├── alembic/            # Migraciones versionadas de base de datos
│   ├── app/
│   │   ├── api/v1/         # Endpoints: auth, posts, templates, media, metrics, projects, public
│   │   ├── core/           # Config, DB, seguridad JWT, sanitizador HTML, storage y webhooks
│   │   ├── schemas/        # Contratos Pydantic v2
│   │   └── main.py         # Entrypoint FastAPI + CORS + /health
│   ├── tests/              # Suite de pruebas de integración (Pytest)
│   ├── Dockerfile          # Imagen de producción (Python 3.12 + Alembic + Uvicorn)
│   └── requirements.txt
├── src/                    # Panel de Administración (React 19 + TypeScript + Vite)
│   ├── app/                # Providers, Router, ProtectedRoute y AppShell
│   ├── core/               # Env (Zod), httpClient (Axios), authStore
│   ├── shared/             # UI primitivos, ErrorBoundary, Toaster y utilidades
│   └── modules/            # Módulos desacoplados: dashboard, blogs, templates
├── docker-compose.yml      # Orquestación local con Docker para la API
├── render.yaml             # Blueprint de despliegue del backend en Render
├── vercel.json             # Configuración SPA del panel para Vercel
└── DEPLOY.md               # Guía paso a paso de despliegue en producción
```

---

## Desarrollo local

### 1. Levantar el Backend (`backend/`)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
# Define SECRET_KEY, ADMIN_EMAIL y ADMIN_PASSWORD en backend/.env

alembic upgrade head
uvicorn app.main:app --reload --port 8000
```
*(Alternativa con Docker desde la raíz: `docker compose up --build`)*

Documentación interactiva OpenAPI disponible en `http://localhost:8000/docs`.

### 2. Levantar el Panel Admin (raíz del proyecto)
```bash
cp .env.example .env
# Verifica VITE_API_URL=http://localhost:8000/api/v1 y VITE_ENABLE_MOCKS=false
npm install
npm run dev
```
El panel abrirá en `http://localhost:5173`.

---

## Variables de entorno

### Backend (`backend/.env`)
| Variable | Descripción | Ejemplo / Default |
|---|---|---|
| `SECRET_KEY` | Clave secreta para firmar sesiones/JWT | *(requerida)* |
| `ADMIN_EMAIL` | Correo del usuario administrador inicial | `admin@example.com` |
| `ADMIN_PASSWORD` | Contraseña inicial del administrador | *(requerida)* |
| `DATABASE_URL` | Conexión SQLite local o PostgreSQL en prod | `sqlite:///./cms.db` |
| `CORS_ORIGINS` | Orígenes permitidos (panel CMS + sitios públicos) | `http://localhost:5173,http://localhost:4321` |
| `STORAGE_BACKEND` | Almacenamiento multimedia (`local` o `cloudinary`) | `local` |
| `CLOUDINARY_*` | `CLOUD_NAME`, `API_KEY`, `API_SECRET` | *(si `STORAGE_BACKEND=cloudinary`)* |
| `REBUILD_WEBHOOK_URL` | Deploy Hook para reconstruir el sitio público | *(opcional)* |

### Frontend Panel (`.env`)
| Variable | Descripción | Default |
|---|---|---|
| `VITE_API_URL` | URL base del backend (`/api/v1`) | `http://localhost:8000/api/v1` |
| `VITE_APP_NAME` | Nombre visible en el panel | `CMS Admin` |
| `VITE_AUTOSAVE_DELAY_MS` | Debounce de autoguardado (ms) | `2000` |
| `VITE_ENABLE_MOCKS` | Modo demostración sin backend (`true`/`false`) | `false` |

---

## Despliegue en producción

Desde este **mismo repositorio** se despliegan ambas capas del CMS:
1. **API Backend (`backend/`):** en **Render** usando [`render.yaml`](./render.yaml) + PostgreSQL + Cloudinary.
2. **Panel Admin (`src/`):** en **Vercel** o **Netlify** usando [`vercel.json`](./vercel.json) o [`public/_redirects`](./public/_redirects).
3. **Sitios públicos consumidores** (ej. un blog en Astro): solo necesitan apuntar su variable `PUBLIC_CMS_BASE_URL` a `https://<tu-cms-api>.onrender.com/api/v1`.

Consulta la guía completa paso a paso en **[DEPLOY.md](./DEPLOY.md)**.

---

## Licencia

Distribuido bajo la licencia **MIT**. Consulta [LICENSE](./LICENSE) para más detalles.

### Stack y licencias de terceros
Construido sobre proyectos open-source con licencias permisivas (**MIT** / **Apache-2.0** / **BSD**): FastAPI, SQLModel, SQLAlchemy, Alembic, Pydantic, Uvicorn, Bleach, React, TypeScript, Vite, Tailwind CSS, TanStack Query, Zustand, Tiptap, Recharts, Zod, Axios, DOMPurify y Lucide Icons.
