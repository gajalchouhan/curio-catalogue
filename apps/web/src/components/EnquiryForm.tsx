import { useRef, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { enquirySchema, type Enquiry, type Product } from '@curio/contracts';
import { api } from '../api';

type Fields = 'name' | 'email' | 'phone' | 'message';
export function EnquiryForm({ product }: { product: Product }) {
  const [errors, setErrors] = useState<Partial<Record<Fields, string>>>({});
  const formRef = useRef<HTMLFormElement>(null);
  const mutation = useMutation({ mutationFn: (data: Enquiry) => api.enquire(data) });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const result = enquirySchema.safeParse({ ...values, productId: product.id });
    if (!result.success) {
      const next: Partial<Record<Fields, string>> = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0] as Fields;
        if (!next[field]) next[field] = issue.message;
      }
      setErrors(next);
      const field = formRef.current?.elements.namedItem(Object.keys(next)[0]);
      if (field instanceof HTMLElement) field.focus();
      return;
    }
    setErrors({});
    mutation.mutate(result.data);
  }
  if (mutation.isSuccess)
    return (
      <div className="enquiry-success" role="status">
        <span aria-hidden="true">✓</span>
        <h2>Thank you for your enquiry.</h2>
        <p>
          Your enquiry about <strong>{product.name}</strong> has been sent to our sales team. We’ll
          be in touch using the email you provided.
        </p>
        <button className="button secondary" onClick={() => mutation.reset()}>
          Send another enquiry
        </button>
      </div>
    );
  const field = (name: Fields, label: string, type = 'text', optional = false) => (
    <div className="form-field">
      <label htmlFor={name}>
        {label}
        {optional ? <span> (optional)</span> : ' *'}
      </label>
      {name === 'message' ? (
        <textarea
          id={name}
          name={name}
          rows={4}
          maxLength={3000}
          required
          aria-invalid={!!errors[name]}
          aria-describedby={errors[name] ? `${name}-error` : undefined}
          placeholder="What would you like to know about this product?"
        />
      ) : (
        <input
          id={name}
          name={name}
          type={type}
          autoComplete={name === 'name' ? 'name' : name === 'email' ? 'email' : 'tel'}
          maxLength={name === 'name' ? 100 : name === 'email' ? 254 : 40}
          required={!optional}
          aria-invalid={!!errors[name]}
          aria-describedby={errors[name] ? `${name}-error` : undefined}
        />
      )}
      {errors[name] && (
        <p className="field-error" id={`${name}-error`}>
          {errors[name]}
        </p>
      )}
    </div>
  );
  return (
    <form ref={formRef} noValidate onSubmit={submit} className="enquiry-form">
      <p className="eyebrow">LET’S TALK</p>
      <h2>A little curious?</h2>
      <p>
        Ask about availability, details or anything else.
        <br />
        Our team is happy to help.
      </p>
      <p className="form-note">* Required fields</p>
      <fieldset disabled={mutation.isPending}>
        <legend className="sr-only">Your enquiry about {product.name}</legend>
        <div className="form-row">
          {field('name', 'Your name')}
          {field('email', 'Email address', 'email')}
        </div>
        {field('phone', 'Phone number', 'tel', true)}
        {field('message', 'Your message')}
        <div className="honeypot" aria-hidden="true">
          <label htmlFor="website">Website</label>
          <input id="website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
        <button className="button primary" type="submit">
          {mutation.isPending ? 'Sending your enquiry…' : 'Send enquiry'}
        </button>
      </fieldset>
      {mutation.isError && (
        <p role="alert" className="field-error">
          {mutation.error.message}
        </p>
      )}
      <p className="privacy-note">We’ll only use your details to respond to this enquiry.</p>
    </form>
  );
}
