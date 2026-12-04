export interface Site {
  site_id: string;
  name: string;
  slug: string;
  domain: string | null;
  webhook_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SitePayload {
  name: string;
  domain?: string | null;
  webhook_url?: string | null;
  is_active?: boolean;
}

export type SiteUpdatePayload = Partial<SitePayload>;
