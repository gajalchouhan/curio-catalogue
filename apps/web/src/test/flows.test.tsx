import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { Product } from '@curio/contracts';
import { api } from '../api';
import { Home } from '../pages/Home';
import { Browse } from '../pages/Browse';
import { EnquiryForm } from '../components/EnquiryForm';
const products: Product[] = Array.from({ length: 5 }, (_, i) => ({
  id: i + 1,
  name: `Considered find ${i + 1}`,
  description: 'A considered everyday essential.',
  category: 'electronics',
  price: 25,
  currency: 'USD',
  imageUrl: '/api/images/example.png',
  rating: 4.8,
  reviewCount: 20,
}));
function mount(node: ReactNode, path = '/') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>{node}</MemoryRouter>
    </QueryClientProvider>,
  );
}
async function fillForm() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/^Your name/), 'Gajal Vasita');
  await user.type(screen.getByLabelText(/^Email address/), 'gajal@example.test');
  await user.type(screen.getByLabelText(/^Your message/), 'Can you confirm availability?');
  return user;
}
describe('critical customer flows', () => {
  it('shows five linked featured products on the home page', async () => {
    vi.spyOn(api, 'products').mockResolvedValue({ products, source: 'fixture' });
    vi.spyOn(api, 'categories').mockResolvedValue({ categories: ['electronics'] });
    mount(<Home />);
    expect(await screen.findByRole('heading', { name: products[0].name })).toBeVisible();
    expect(
      screen
        .getAllByRole('heading', { level: 3 })
        .filter((h) => h.textContent?.startsWith('Considered find')),
    ).toHaveLength(5);
    expect(screen.getByRole('link', { name: /Explore Considered find 1/ })).toHaveAttribute(
      'href',
      '/products/1',
    );
  });
  it('sends the URL search term to the API and renders only returned matches', async () => {
    const spy = vi
      .spyOn(api, 'products')
      .mockResolvedValue({ products: [products[0]], source: 'live' });
    mount(
      <Routes>
        <Route path="/search" element={<Browse search />} />
      </Routes>,
      '/search?q=cotton',
    );
    expect(await screen.findByRole('heading', { name: products[0].name })).toBeVisible();
    expect(spy).toHaveBeenCalledWith({ q: 'cotton' }, expect.any(AbortSignal));
    expect(screen.queryByText(products[1].name)).not.toBeInTheDocument();
  });
  it('splits category leaders and additional products without duplicating cards', async () => {
    vi.spyOn(api, 'products').mockResolvedValue({ products, source: 'live' });
    mount(
      <Routes>
        <Route path="/category/:category" element={<Browse />} />
      </Routes>,
      '/category/electronics',
    );
    expect(await screen.findByText('More to discover')).toBeVisible();
    for (const product of products)
      expect(screen.getAllByRole('heading', { name: product.name })).toHaveLength(1);
  });
  it('shows an empty state for a search without matches', async () => {
    vi.spyOn(api, 'products').mockResolvedValue({ products: [], source: 'live' });
    mount(<Browse search />, '/search?q=nothing');
    expect(await screen.findByText('No finds this time.')).toBeVisible();
  });
  it('focuses the first invalid field without sending', async () => {
    const send = vi.spyOn(api, 'enquire');
    mount(<EnquiryForm product={products[0]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Send enquiry' }));
    expect(screen.getByLabelText(/^Your name/)).toHaveFocus();
    expect(send).not.toHaveBeenCalled();
  });
  it('confirms only after the enquiry is accepted and includes the selected product', async () => {
    const send = vi.spyOn(api, 'enquire').mockResolvedValue({ message: 'Thank you' });
    mount(<EnquiryForm product={products[0]} />);
    const user = await fillForm();
    await user.click(screen.getByRole('button', { name: 'Send enquiry' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Thank you');
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ productId: 1, name: 'Gajal Vasita', email: 'gajal@example.test' }),
    );
  });
  it('retains entered values after email failure and supports retry', async () => {
    const send = vi
      .spyOn(api, 'enquire')
      .mockRejectedValueOnce(new Error('Email temporarily unavailable.'))
      .mockResolvedValueOnce({ message: 'Thank you' });
    mount(<EnquiryForm product={products[0]} />);
    const user = await fillForm();
    await user.click(screen.getByRole('button', { name: 'Send enquiry' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email temporarily unavailable.');
    expect(screen.getByLabelText(/^Your name/)).toHaveValue('Gajal Vasita');
    await user.click(screen.getByRole('button', { name: 'Send enquiry' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Thank you'));
    expect(send).toHaveBeenCalledTimes(2);
  });
});
