export type ProjectStatus = 'BORRADOR' | 'PUBLICADO';

export interface Project {
  project_id: string;
  slug: string;
  title: string;
  description: string;
  demo_url: string | null;
  cover_image_url: string | null;
  stack: string[];
  status: ProjectStatus;
  is_featured: boolean;
  sort_order: number;
  site_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectPayload {
  title: string;
  description: string;
  demo_url?: string | null;
  cover_image_url?: string | null;
  stack: string[];
  is_featured: boolean;
  sort_order: number;
  site_id?: string | null;
}

export type ProjectUpdatePayload = Partial<ProjectPayload>;
export type ProjectStatusFilter = 'ALL' | ProjectStatus;
