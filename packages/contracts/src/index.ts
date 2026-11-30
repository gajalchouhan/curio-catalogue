import { z } from 'zod';

export const productSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  description: z.string(),
  category: z.string().min(1),
  price: z.number().nonnegative(),
  currency: z.literal('USD'),
  imageUrl: z.string(),
  rating: z.number().min(0).max(5),
  reviewCount: z.number().int().nonnegative(),
});
export type Product = z.infer<typeof productSchema>;
export const catalogueResponseSchema = z.object({
  products: z.array(productSchema),
  source: z.enum(['live', 'stale', 'fixture']),
});
export const categoryResponseSchema = z.object({ categories: z.array(z.string()) });
export const enquirySchema = z.object({
  productId: z.number().int().positive(),
  name: z.string().trim().min(2, 'Enter at least 2 characters.').max(100),
  email: z.email('Enter a valid email address.').max(254),
  phone: z.string().trim().max(40).optional().default(''),
  message: z.string().trim().min(10, 'Tell us a little more (at least 10 characters).').max(3000),
  website: z.string().max(200).optional().default(''),
});
export type Enquiry = z.infer<typeof enquirySchema>;
