import { z } from 'zod';

const optionalUrlSchema = z
  .string()
  .trim()
  .refine((val) => val === '' || /^https?:\/\/.+/.test(val) || val.startsWith('/'), {
    message: 'Ingresa una URL válida (https://... o ruta /...)',
  });

export const projectSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'El título debe tener al menos 3 caracteres')
    .max(120, 'El título no puede exceder 120 caracteres'),
  description: z
    .string()
    .trim()
    .min(10, 'La descripción debe tener al menos 10 caracteres'),
  demo_url: optionalUrlSchema.optional().default(''),
  cover_image_url: optionalUrlSchema.optional().default(''),
  stack: z.array(z.string().trim().min(1)).default([]),
  is_featured: z.boolean().default(false),
  sort_order: z.number().int().min(0).default(0),
  site_id: z.string().nullable().optional(),
});

export type ProjectFormValues = z.infer<typeof projectSchema>;
