import { http, HttpResponse } from 'msw';
import type { Post } from '@blogs';
import { env } from '@core/config/env';
import type { Project } from '@projects';
import type { Site } from '@settings';
import { slugify } from '@shared/lib/slug';

const API = env.VITE_API_URL.replace(/\/$/, '');

export const mockUser = {
  user_id: '019a-user-01',
  email: 'admin@example.com',
  role: 'ADMIN',
};

export const mockTemplates = [
  {
    template_id: '019a-tpl-01',
    name: 'Oscuro Editorial (Predeterminada)',
    description: 'Estilo oscuro minimalista.',
    status: 'ACTIVA',
    is_default: true,
    tokens: {
      version: 1,
      colors: {
        accent: '#e34b4e',
        background: '#0b0a0b',
        surface: '#1c191b',
        text: '#f7f3f1',
        textMuted: '#b6adab',
        border: '#2e292b',
        link: '#e34b4e',
        codeBg: '#070607',
      },
      typography: {
        headingFont: 'Inter, sans-serif',
        bodyFont: 'Inter, sans-serif',
        codeFont: 'ui-monospace, monospace',
        baseSize: 17,
        lineHeight: 1.8,
      },
      layout: {
        maxWidth: 780,
        density: 'comfortable',
        headerStyle: 'minimal',
        imageRadius: 12,
        shadow: 'soft',
      },
      blocks: {
        callout: {
          info: { bg: '#172536', border: '#38bdf8' },
          tip: { bg: '#14291f', border: '#22c55e' },
          warning: { bg: '#2e2412', border: '#eab308' },
          danger: { bg: '#311619', border: '#e34b4e' },
        },
        quote: { borderColor: '#e34b4e', style: 'italic' },
        code: { radius: 12, showLanguageBadge: true },
      },
    },
    created_at: '2026-11-25T00:00:00+00:00',
    updated_at: '2026-11-25T00:00:00+00:00',
  },
  {
    template_id: '019a-tpl-02',
    name: 'Editorial Minimal',
    description: 'Tipografía serif en títulos, fondo claro y lectura aireada.',
    status: 'ACTIVA',
    is_default: false,
    tokens: {
      version: 1,
      colors: {
        accent: '#0ea5e9',
        background: '#ffffff',
        surface: '#f8fafc',
        text: '#0f172a',
        textMuted: '#475569',
        border: '#e2e8f0',
        link: '#0369a1',
        codeBg: '#0f172a',
      },
      typography: {
        headingFont: "Georgia, 'Times New Roman', serif",
        bodyFont: 'Inter, sans-serif',
        codeFont: 'ui-monospace, monospace',
        baseSize: 17,
        lineHeight: 1.75,
      },
      layout: {
        maxWidth: 700,
        density: 'spacious',
        headerStyle: 'editorial-centered',
        imageRadius: 8,
        shadow: 'none',
      },
      blocks: {
        callout: {
          info: { bg: '#e0f2fe', border: '#0284c7' },
          tip: { bg: '#dcfce7', border: '#16a34a' },
          warning: { bg: '#fef9c3', border: '#ca8a04' },
          danger: { bg: '#fee2e2', border: '#dc2626' },
        },
        quote: { borderColor: '#0ea5e9', style: 'italic' },
        code: { radius: 8, showLanguageBadge: true },
      },
    },
    created_at: '2026-11-25T00:00:00+00:00',
    updated_at: '2026-11-25T00:00:00+00:00',
  },
  {
    template_id: '019a-tpl-03',
    name: 'Cuaderno Cálido',
    description: 'Tonos crema y acento terracota para ensayos y bitácoras.',
    status: 'ACTIVA',
    is_default: false,
    tokens: {
      version: 1,
      colors: {
        accent: '#c2410c',
        background: '#faf7f2',
        surface: '#f3ede2',
        text: '#292524',
        textMuted: '#57534e',
        border: '#e7e0d3',
        link: '#c2410c',
        codeBg: '#1c1917',
      },
      typography: {
        headingFont: 'Georgia, serif',
        bodyFont: 'Georgia, serif',
        codeFont: 'ui-monospace, monospace',
        baseSize: 17,
        lineHeight: 1.8,
      },
      layout: {
        maxWidth: 680,
        density: 'comfortable',
        headerStyle: 'banner',
        imageRadius: 16,
        shadow: 'soft',
      },
      blocks: {
        callout: {
          info: { bg: '#e0f2fe', border: '#0284c7' },
          tip: { bg: '#ecfccb', border: '#65a30d' },
          warning: { bg: '#ffedd5', border: '#ea580c' },
          danger: { bg: '#fee2e2', border: '#dc2626' },
        },
        quote: { borderColor: '#c2410c', style: 'italic' },
        code: { radius: 12, showLanguageBadge: true },
      },
    },
    created_at: '2026-11-25T00:00:00+00:00',
    updated_at: '2026-11-25T00:00:00+00:00',
  },
];

export const mockSites: Site[] = [
  {
    site_id: '019a-site-01',
    name: 'Blog Principal',
    slug: 'blog-principal',
    domain: 'https://blog.example.com',
    webhook_url: 'https://hook.example.com/1',
    is_active: true,
    created_at: '2026-11-25T00:00:00+00:00',
    updated_at: '2026-11-25T00:00:00+00:00',
  },
];

export const mockProjects: Project[] = [
  {
    project_id: '019a-proj-01',
    slug: 'cms-headless-studio',
    title: 'CMS Headless Studio',
    description: 'Panel editorial con editor de bloques y analítica de lectura.',
    demo_url: 'https://cms.example.com',
    cover_image_url: null,
    stack: ['React', 'FastAPI', 'TypeScript'],
    status: 'PUBLICADO',
    is_featured: true,
    sort_order: 0,
    created_at: '2026-11-25T00:00:00+00:00',
    updated_at: '2026-11-25T00:00:00+00:00',
  },
  {
    project_id: '019a-proj-02',
    slug: 'astro-portfolio-kit',
    title: 'Astro Portfolio Kit',
    description: 'Sitio estático conectado al CMS vía webhook y API pública.',
    demo_url: null,
    cover_image_url: null,
    stack: ['Astro', 'Tailwind'],
    status: 'BORRADOR',
    is_featured: false,
    sort_order: 1,
    created_at: '2026-11-26T00:00:00+00:00',
    updated_at: '2026-11-26T00:00:00+00:00',
  },
];

export const mockPosts: Post[] = [
  {
    post_id: '019a-post-01',
    slug: 'arquitectura-cms-headless',
    title: 'Arquitectura CMS Headless',
    status: 'PUBLICADO',
    tags: ['fastapi', 'react'],
    excerpt: 'Cómo construir un CMS headless reutilizable.',
    cover_image_url: null as string | null,
    seo: null as Record<string, unknown> | null,
    template_id: '019a-tpl-01',
    content_json: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Contenido inicial del artículo.' }],
        },
      ],
    },
    content_html: '<p>Contenido inicial del artículo.</p>',
    content: 'Contenido inicial del artículo.',
    content_schema_version: 1,
    created_at: '2026-11-24T10:00:00+00:00',
    updated_at: '2026-11-25T10:00:00+00:00',
    published_at: '2026-11-25T10:00:00+00:00',
  },
  {
    post_id: '019a-post-02',
    slug: 'borrador-alembic',
    title: 'Migraciones con Alembic',
    status: 'BORRADOR',
    tags: ['python', 'alembic'],
    excerpt: 'Notas iniciales sobre migraciones.',
    cover_image_url: null,
    seo: null,
    template_id: null,
    content_json: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Borrador de ejemplo listo para editar.' }],
        },
      ],
    },
    content_html: '<p>Borrador de ejemplo listo para editar.</p>',
    content: 'Borrador de ejemplo listo para editar.',
    content_schema_version: 1,
    created_at: '2026-11-25T12:00:00+00:00',
    updated_at: '2026-11-25T12:00:00+00:00',
    published_at: null,
  },
];

export const handlers = [
  http.post(`${API}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email?: string; password?: string };
    if (body.email === 'admin@example.com' && body.password === 'Admin123!') {
      return HttpResponse.json({ access_token: 'mock-jwt-token', token_type: 'Bearer' });
    }
    return HttpResponse.json({ detail: 'Credenciales incorrectas' }, { status: 401 });
  }),

  http.post(`${API}/auth/register`, async () => {
    return HttpResponse.json(
      { access_token: 'mock-jwt-token', token_type: 'Bearer' },
      { status: 201 },
    );
  }),

  http.get(`${API}/auth/me`, ({ request }) => {
    const auth = request.headers.get('Authorization');
    if (!auth?.startsWith('Bearer ')) {
      return HttpResponse.json({ detail: 'Token inválido' }, { status: 401 });
    }
    return HttpResponse.json(mockUser);
  }),

  http.get(`${API}/posts`, ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    const q = url.searchParams.get('q')?.toLowerCase() ?? '';
    const tag = url.searchParams.get('tag')?.toLowerCase() ?? '';

    const filtered = mockPosts.filter((p) => {
      if (status && p.status !== status) return false;
      if (tag && !p.tags.includes(tag)) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.slug.toLowerCase().includes(q)) return false;
      return true;
    });

    return HttpResponse.json({
      items: filtered.map(({ content_json: _j, content_html: _h, content: _c, seo: _s, ...rest }) => rest),
      total: filtered.length,
      page: 1,
      page_size: 20,
    });
  }),

  http.post(`${API}/posts`, async ({ request }) => {
    const body = (await request.json()) as { title: string; template_id?: string | null };
    const created: Post = {
      post_id: `019a-post-${Date.now()}`,
      slug: slugify(body.title) || `borrador-${Date.now()}`,
      title: body.title,
      status: 'BORRADOR',
      tags: [] as string[],
      excerpt: null,
      cover_image_url: null,
      seo: null,
      template_id: body.template_id ?? null,
      content_json: null,
      content_html: null,
      content: null,
      content_schema_version: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      published_at: null,
    };
    mockPosts.unshift(created);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.get(`${API}/posts/:postId`, ({ params }) => {
    const found = mockPosts.find((p) => p.post_id === params.postId);
    if (!found) return HttpResponse.json({ detail: 'Post no encontrado.' }, { status: 404 });
    return HttpResponse.json(found);
  }),

  http.patch(`${API}/posts/:postId`, async ({ params, request }) => {
    const found = mockPosts.find((p) => p.post_id === params.postId);
    if (!found) return HttpResponse.json({ detail: 'Post no encontrado.' }, { status: 404 });
    if (found.status === 'ARCHIVADO') {
      return HttpResponse.json({ detail: 'Post archivado es solo lectura.' }, { status: 409 });
    }
    const body = (await request.json()) as Record<string, unknown>;
    Object.assign(found, body, { updated_at: new Date().toISOString() });
    return HttpResponse.json(found);
  }),

  http.post(`${API}/posts/:postId/publish`, ({ params }) => {
    const found = mockPosts.find((p) => p.post_id === params.postId);
    if (!found) return HttpResponse.json({ detail: 'Post no encontrado.' }, { status: 404 });
    found.status = 'PUBLICADO';
    found.published_at = found.published_at ?? new Date().toISOString();
    found.updated_at = new Date().toISOString();
    return HttpResponse.json(found);
  }),

  http.post(`${API}/posts/:postId/unpublish`, ({ params }) => {
    const found = mockPosts.find((p) => p.post_id === params.postId);
    if (!found) return HttpResponse.json({ detail: 'Post no encontrado.' }, { status: 404 });
    found.status = 'BORRADOR';
    found.updated_at = new Date().toISOString();
    return HttpResponse.json(found);
  }),

  http.post(`${API}/posts/:postId/archive`, ({ params }) => {
    const found = mockPosts.find((p) => p.post_id === params.postId);
    if (!found) return HttpResponse.json({ detail: 'Post no encontrado.' }, { status: 404 });
    found.status = 'ARCHIVADO';
    found.updated_at = new Date().toISOString();
    return HttpResponse.json(found);
  }),

  http.post(`${API}/posts/:postId/restore`, ({ params }) => {
    const found = mockPosts.find((p) => p.post_id === params.postId);
    if (!found) return HttpResponse.json({ detail: 'Post no encontrado.' }, { status: 404 });
    found.status = 'BORRADOR';
    found.updated_at = new Date().toISOString();
    return HttpResponse.json(found);
  }),

  http.delete(`${API}/posts/:postId`, ({ params }) => {
    const idx = mockPosts.findIndex((p) => p.post_id === params.postId);
    if (idx === -1) return HttpResponse.json({ detail: 'Post no encontrado.' }, { status: 404 });
    if (mockPosts[idx].status !== 'BORRADOR') {
      return HttpResponse.json({ detail: 'Solo borradores se pueden eliminar.' }, { status: 409 });
    }
    mockPosts.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${API}/templates`, ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    const q = url.searchParams.get('q')?.toLowerCase() ?? '';
    const items = mockTemplates.filter((t) => {
      if (status && status !== 'ALL' && t.status !== status) return false;
      if (q && !t.name.toLowerCase().includes(q)) return false;
      return true;
    });
    return HttpResponse.json({
      items,
      total: items.length,
      page: 1,
      page_size: 20,
    });
  }),

  http.post(`${API}/templates`, async ({ request }) => {
    const body = (await request.json()) as {
      name: string;
      description?: string;
      tokens: (typeof mockTemplates)[0]['tokens'];
    };
    const created = {
      template_id: `019a-tpl-${Date.now()}`,
      name: body.name,
      description: body.description ?? '',
      status: 'ACTIVA',
      is_default: false,
      tokens: body.tokens,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    mockTemplates.push(created);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.get(`${API}/templates/:id`, ({ params }) => {
    const found = mockTemplates.find((t) => t.template_id === params.id);
    if (!found) return HttpResponse.json({ detail: 'Plantilla no encontrada.' }, { status: 404 });
    return HttpResponse.json(found);
  }),

  http.put(`${API}/templates/:id`, async ({ params, request }) => {
    const found = mockTemplates.find((t) => t.template_id === params.id);
    if (!found) return HttpResponse.json({ detail: 'Plantilla no encontrada.' }, { status: 404 });
    const body = (await request.json()) as Record<string, unknown>;
    Object.assign(found, body, { updated_at: new Date().toISOString() });
    return HttpResponse.json(found);
  }),

  http.post(`${API}/templates/:id/duplicate`, ({ params }) => {
    const orig = mockTemplates.find((t) => t.template_id === params.id);
    if (!orig) return HttpResponse.json({ detail: 'Plantilla no encontrada.' }, { status: 404 });
    const copy = {
      ...JSON.parse(JSON.stringify(orig)),
      template_id: `019a-tpl-${Date.now()}`,
      name: `${orig.name} (copia)`,
      is_default: false,
    };
    mockTemplates.push(copy);
    return HttpResponse.json(copy, { status: 201 });
  }),

  http.post(`${API}/templates/:id/set-default`, ({ params }) => {
    const found = mockTemplates.find((t) => t.template_id === params.id);
    if (!found) return HttpResponse.json({ detail: 'Plantilla no encontrada.' }, { status: 404 });
    mockTemplates.forEach((t) => {
      t.is_default = t.template_id === found.template_id;
    });
    return HttpResponse.json(found);
  }),

  http.post(`${API}/templates/:id/archive`, ({ params }) => {
    const found = mockTemplates.find((t) => t.template_id === params.id);
    if (!found) return HttpResponse.json({ detail: 'Plantilla no encontrada.' }, { status: 404 });
    found.status = 'ARCHIVADA';
    found.is_default = false;
    return HttpResponse.json(found);
  }),

  http.post(`${API}/templates/:id/restore`, ({ params }) => {
    const found = mockTemplates.find((t) => t.template_id === params.id);
    if (!found) return HttpResponse.json({ detail: 'Plantilla no encontrada.' }, { status: 404 });
    found.status = 'ACTIVA';
    return HttpResponse.json(found);
  }),

  http.delete(`${API}/templates/:id`, ({ params }) => {
    const idx = mockTemplates.findIndex((t) => t.template_id === params.id);
    if (idx === -1) return HttpResponse.json({ detail: 'Plantilla no encontrada.' }, { status: 404 });
    mockTemplates.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${API}/metrics/views`, ({ request }) => {
    const url = new URL(request.url);
    const from = url.searchParams.get('from') ?? '2026-11-01';
    const to = url.searchParams.get('to') ?? '2026-11-25';
    const granularity = url.searchParams.get('granularity') ?? 'day';
    return HttpResponse.json({
      from,
      to,
      granularity,
      series: [
        { date: '2026-11-21', views: 8 },
        { date: '2026-11-22', views: 12 },
        { date: '2026-11-23', views: 5 },
        { date: '2026-11-24', views: 10 },
        { date: '2026-11-25', views: 7 },
      ],
    });
  }),

  http.get(`${API}/metrics/overview`, () => {
    return HttpResponse.json({
      total_post_views: 42,
      total_project_views: 10,
      posts: [
        {
          post_id: '019a-post-01',
          slug: 'arquitectura-cms-headless',
          title: 'Arquitectura CMS Headless',
          views: 42,
          last_viewed_at: '2026-11-25T12:00:00+00:00',
        },
        {
          post_id: '019a-post-02',
          slug: 'migraciones-con-alembic',
          title: 'Migraciones con Alembic',
          views: 0,
          last_viewed_at: null,
        },
      ],
    });
  }),

  http.get(`${API}/metrics/summary`, () => {
    return HttpResponse.json({
      totals: {
        posts: mockPosts.length,
        by_status: { BORRADOR: 1, PUBLICADO: 1, ARCHIVADO: 0 },
        views: 42,
      },
      top_tags: [{ tag: 'fastapi', count: 1 }],
      posts_per_month: [{ month: '2026-11', created: 2, published: 1 }],
      top_posts: [
        {
          post_id: '019a-post-01',
          slug: 'arquitectura-cms-headless',
          title: 'Arquitectura CMS Headless',
          views: 42,
        },
      ],
    });
  }),

  http.post(`${API}/media`, () => {
    return HttpResponse.json(
      {
        media_id: '019a-media-01',
        url: 'https://cdn.example.com/uploads/cover.png',
        mime: 'image/png',
        size: 1024,
        width: 1200,
        height: 630,
        alt: 'Portada',
        created_at: '2026-12-01T00:00:00+00:00',
      },
      { status: 201 },
    );
  }),

  http.get(`${API}/projects`, () => {
    return HttpResponse.json(mockProjects);
  }),

  http.post(`${API}/projects`, async ({ request }) => {
    const body = (await request.json()) as Partial<Project>;
    const now = new Date().toISOString();
    const title = body.title ?? 'Proyecto';
    const created: Project = {
      project_id: `019a-proj-${Date.now()}`,
      slug: slugify(title),
      title,
      description: body.description ?? 'Descripción del proyecto',
      demo_url: body.demo_url ?? null,
      cover_image_url: body.cover_image_url ?? null,
      stack: body.stack ?? [],
      status: 'BORRADOR',
      is_featured: body.is_featured ?? false,
      sort_order: body.sort_order ?? mockProjects.length,
      created_at: now,
      updated_at: now,
    };
    mockProjects.push(created);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.put(`${API}/projects/:projectId`, async ({ params, request }) => {
    const idx = mockProjects.findIndex((p) => p.project_id === params.projectId);
    if (idx === -1) {
      return HttpResponse.json({ detail: 'Proyecto no encontrado.' }, { status: 404 });
    }
    const body = (await request.json()) as Partial<Project>;
    const current = mockProjects[idx];
    const nextTitle = body.title ?? current.title;
    mockProjects[idx] = {
      ...current,
      ...body,
      slug:
        current.status === 'BORRADOR' && body.title && body.title !== current.title
          ? slugify(nextTitle)
          : current.slug,
      updated_at: new Date().toISOString(),
    };
    return HttpResponse.json(mockProjects[idx]);
  }),

  http.post(`${API}/projects/:projectId/publish`, ({ params }) => {
    const found = mockProjects.find((p) => p.project_id === params.projectId);
    if (!found) return HttpResponse.json({ detail: 'Proyecto no encontrado.' }, { status: 404 });
    found.status = 'PUBLICADO';
    found.updated_at = new Date().toISOString();
    return HttpResponse.json(found);
  }),

  http.post(`${API}/projects/:projectId/unpublish`, ({ params }) => {
    const found = mockProjects.find((p) => p.project_id === params.projectId);
    if (!found) return HttpResponse.json({ detail: 'Proyecto no encontrado.' }, { status: 404 });
    found.status = 'BORRADOR';
    found.updated_at = new Date().toISOString();
    return HttpResponse.json(found);
  }),

  http.delete(`${API}/projects/:projectId`, ({ params }) => {
    const idx = mockProjects.findIndex((p) => p.project_id === params.projectId);
    if (idx === -1) return HttpResponse.json({ detail: 'Proyecto no encontrado.' }, { status: 404 });
    mockProjects.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${API}/sites`, () => {
    return HttpResponse.json(mockSites);
  }),

  http.post(`${API}/sites`, async ({ request }) => {
    const body = (await request.json()) as Partial<Site>;
    const now = new Date().toISOString();
    const name = body.name ?? 'Sitio';
    const created: Site = {
      site_id: `019a-site-${Date.now()}`,
      name,
      slug: slugify(name),
      domain: body.domain ?? null,
      webhook_url: body.webhook_url ?? null,
      is_active: body.is_active ?? true,
      created_at: now,
      updated_at: now,
    };
    mockSites.push(created);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.put(`${API}/sites/:siteId`, async ({ params, request }) => {
    const idx = mockSites.findIndex((s) => s.site_id === params.siteId);
    if (idx === -1) return HttpResponse.json({ detail: 'Sitio no encontrado.' }, { status: 404 });
    const body = (await request.json()) as Partial<Site>;
    mockSites[idx] = {
      ...mockSites[idx],
      ...body,
      updated_at: new Date().toISOString(),
    };
    return HttpResponse.json(mockSites[idx]);
  }),

  http.delete(`${API}/sites/:siteId`, ({ params }) => {
    const idx = mockSites.findIndex((s) => s.site_id === params.siteId);
    if (idx === -1) return HttpResponse.json({ detail: 'Sitio no encontrado.' }, { status: 404 });
    mockSites.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),
];
