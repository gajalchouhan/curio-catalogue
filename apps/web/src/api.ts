import { z } from 'zod';
import {
  catalogueResponseSchema,
  categoryResponseSchema,
  productSchema,
  type Enquiry,
} from '@curio/contracts';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
async function request<T>(path: string, schema: z.ZodType<T>, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, options);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new ApiError(
      typeof body.message === 'string' ? body.message : 'Unable to load. Please try again.',
      response.status,
    );
  }
  return schema.parse(await response.json());
}
export const api = {
  products: (params: Record<string, string> = {}, signal?: AbortSignal) =>
    request(`/products?${new URLSearchParams(params)}`, catalogueResponseSchema, { signal }),
  product: (id: string, signal?: AbortSignal) =>
    request(`/products/${encodeURIComponent(id)}`, productSchema, { signal }),
  categories: (signal?: AbortSignal) => request('/categories', categoryResponseSchema, { signal }),
  enquire: (data: Enquiry) =>
    request('/enquiries', z.object({ message: z.string() }), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
};
