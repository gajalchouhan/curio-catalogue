import type { Enquiry, Product } from '@curio/contracts';

export interface EmailSender {
  send(enquiry: Enquiry, product: Product): Promise<void>;
}
export class EmailUnavailableError extends Error {}
