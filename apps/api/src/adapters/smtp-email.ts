import nodemailer from 'nodemailer';
import type { Enquiry, Product } from '@curio/contracts';
import type { EmailSender } from '../domain/enquiries.js';

export function formatEnquiry(enquiry: Enquiry, product: Product): string {
  return [
    'New product enquiry',
    '',
    `Product: ${product.name} (ID ${product.id})`,
    `Price: ${product.currency} ${product.price.toFixed(2)}`,
    '',
    `Name: ${enquiry.name}`,
    `Email: ${enquiry.email}`,
    `Phone: ${enquiry.phone || 'Not supplied'}`,
    '',
    'Message:',
    enquiry.message,
  ].join('\n');
}

export class SmtpEmailSender implements EmailSender {
  private transport;
  constructor(
    private config: {
      host: string;
      port: number;
      secure: boolean;
      user?: string;
      pass?: string;
      from: string;
      to: string;
    },
  ) {
    this.transport = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: config.user ? { user: config.user, pass: config.pass } : undefined,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
    });
  }
  async send(enquiry: Enquiry, product: Product) {
    const result = await this.transport.sendMail({
      from: this.config.from,
      to: this.config.to,
      subject: `Product enquiry #${product.id}`,
      text: formatEnquiry(enquiry, product),
    });
    if (!result.accepted?.length) throw new Error('SMTP server did not accept any recipients');
  }
}
