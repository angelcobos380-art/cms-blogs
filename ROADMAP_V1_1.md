# Roadmap y Contexto de Migración — `cms-blogs` v1.1.0

Documento de referencia para continuar el desarrollo en una nueva conversación sin perder contexto técnico ni de infraestructura.

---

## 1. Estado actual en producción (`v1.0.0`)

### Repositorios
- **`angelcobos380-art/cms-blogs`** (Full-Stack Headless CMS — tag `v1.0.0`):
  - `backend/`: API en **FastAPI + SQLModel + Alembic + Pytest** (PostgreSQL / SQLite, JWT + cookies, Cloudinary, sanitizador `nh3`, webhooks de rebuild).
  - `src/`: Panel de Administración en **React 19 + TypeScript + Vite + Tailwind CSS 4 + Tiptap v3 + Recharts + TanStack Query + Zustand + Zod**.
- **`angelcobos380-art/Portafolio-Blog`** (100% Frontend público en **Astro** — tag `v1.3.0`):
  - Consume `PUBLIC_CMS_BASE_URL` en build-time desde `/api/v1/public/*` y registra vistas vía `navigator.sendBeacon`.

### URLs activas en producción
- **Backend API (Render):** `https://cms-api-7jjv.onrender.com` (`/health`, `/docs`, `/api/v1/*`)
- **Panel Admin CMS (Vercel):** `https://cms-blogs-garfield10.vercel.app`
- **Sitio Público (Vercel):** `https://portafolio-blog-nine.vercel.app`
- **Base de datos:** Neon PostgreSQL (`DATABASE_URL` en Render)
- **Media:** Cloudinary (`STORAGE_BACKEND=cloudinary`, cloud name `n91djxn0`)

---

## 2. Objetivos de la versión `v1.1.0`

Los tickets ya están abiertos en GitHub:
- **Issue #7:** `feat(projects): módulo visual de Proyectos en el panel CMS (v1.1.0)`
- **Issue #8:** `feat(dashboard): exportar métricas a CSV y soporte multi-sitio (v1.1.0)`

---

### Feature A — Módulo visual de Proyectos (`Issue #7`)

El **backend ya está implementado y probado**, pero falta su interfaz en el panel React (`src/modules/projects`).

#### Endpoints y contratos existentes (`backend/app/api/v1/endpoints/projects.py`)
- `GET /api/v1/projects` → lista `ProjectResponse[]`
- `POST /api/v1/projects` → crea en estado `BORRADOR` (`title` 3–120 chars, `description` min 10 chars, `demo_url?`, `cover_image_url?`, `stack: string[]`, `is_featured: bool`, `sort_order: int`)
- `PUT /api/v1/projects/{project_id}` → actualización parcial (`ProjectUpdate`)
- `POST /api/v1/projects/{project_id}/publish` → pasa `BORRADOR` → `PUBLICADO` y dispara `trigger_rebuild()`
- `POST /api/v1/projects/{project_id}/unpublish` → pasa `PUBLICADO` → `BORRADOR` y dispara `trigger_rebuild()`
- `DELETE /api/v1/projects/{project_id}` → elimina y dispara `trigger_rebuild()`

#### Tareas en Frontend (`src/`)
1. Crear módulo desacoplado `src/modules/projects/` (`index.ts`, `api/`, `schemas/`, `hooks/`, `pages/`, `components/`).
2. Agregar ruta protegida `/projects` en `src/app/router/` y enlace en `src/app/layout/Sidebar.tsx`.
3. Implementar listado con orden (`sort_order`), insignia de destacado (`is_featured`), estado (`BORRADOR` / `PUBLICADO`), filtros y acciones (crear, editar, publicar/despublicar, eliminar).
4. Reutilizar subida de imágenes (`cover_image_url`) con el endpoint `/api/v1/media/upload` y editor de tags para `stack`.
5. Agregar handlers MSW en `src/test/mocks/handlers.ts` y pruebas unitarias/integración con Vitest.

---

### Feature B — Exportar CSV y soporte Multi-Sitio (`Issue #8`)

1. **Exportar métricas a CSV (Frontend Dashboard):**
   - Botón en `DashboardPage` / `RankingTableCard` / `ViewsOverTimeChart` para descargar en `.csv` (UTF-8 con BOM para compatibilidad con Excel) tanto la serie temporal filtrada como el ranking de publicaciones.
2. **Soporte Multi-Sitio Web (Full-Stack):**
   - **Backend:** nueva tabla `Site` (migración Alembic `0003_*`): `site_id`, `name`, `slug`, `domain`, `rebuild_webhook_url`, `is_active`, `created_at`.
   - Asociar opcionalmente `site_id` a `Post`, `Project` y `ViewEvent` (manteniendo compatibilidad retroactiva con los registros existentes de `v1.0.0`).
   - **API:** CRUD `/api/v1/sites` + filtro opcional `?site_id=` en métricas, posts y `/api/v1/public/*`.
   - **Frontend:** selector de sitio en el Dashboard y en el formulario de publicaciones, más gestión básica de sitios conectados y sus webhooks.

---

## 3. Reglas de arquitectura y verificación antes de cada PR

- **Fronteras de módulos:** ESLint prohíbe importar archivos internos entre módulos (`@dashboard/*/*`, `@blogs/*/*`, `@templates/*/*`, y `@projects/*/*` cuando se agregue). Importar siempre desde el `index.ts` público del módulo.
- **Ramas:** crear ramas `feat/...` desde `develop`, abrir PR hacia `develop`, y al cerrar la versión hacer merge a `main` con tag `v1.1.0`.
- **Checks obligatorios:**
  ```bash
  # Frontend
  npm run typecheck && npm run lint && npm run test && npm run build

  # Backend
  cd backend && pytest
  ```
- **Migraciones:** cualquier cambio de esquema en SQLModel requiere generar migración con Alembic (`alembic revision --autogenerate -m "..."`) para que `entrypoint.sh` la aplique automáticamente en Render.
