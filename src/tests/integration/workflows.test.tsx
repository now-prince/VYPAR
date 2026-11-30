import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useRoutes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { ServicesProvider } from '../../app/ServicesContext';
import { appRoutes } from '../../app/router';
import { WyparDatabase } from '../../data';
import { createAppServices, type AppServices } from '../../services';

function TestRoutes() {
  return useRoutes(appRoutes);
}

function renderApp(services: AppServices, initialEntries: string[] = ['/']) {
  return render(
    <ServicesProvider services={services}>
      <MemoryRouter initialEntries={initialEntries}>
        <TestRoutes />
      </MemoryRouter>
    </ServicesProvider>,
  );
}

describe('WYPAR Phase 3 UI Workflows', () => {
  const dbs: WyparDatabase[] = [];

  afterEach(async () => {
    for (const database of dbs) {
      database.close();
      await database.delete();
    }
    dbs.length = 0;
  });

  it('shows empty Home state, creates a trade with inline entities + Auto + Note, and deletes with confirmation', async () => {
    const database = new WyparDatabase(`wypar_ui_${String(Date.now())}`);
    dbs.push(database);
    const services = createAppServices(database);
    const user = userEvent.setup();

    renderApp(services, ['/']);

    expect(await screen.findByText('No trades recorded yet.')).toBeInTheDocument();

    // Navigate to Add Trade
    const [firstAddLink] = screen.getAllByRole('link', { name: /add trade/i });
    if (!firstAddLink) throw new Error('Expected Add Trade link');
    await user.click(firstAddLink);
    expect(await screen.findByRole('heading', { name: 'Add Trade' })).toBeInTheDocument();

    // Create Product inline
    const productInput = screen.getByLabelText('Product');
    await user.click(productInput);
    await user.type(productInput, 'Basmati Rice');
    await user.click(await screen.findByRole('button', { name: /create "Basmati Rice"/i }));

    // Create Seller inline
    const sellerInput = screen.getByLabelText('Seller');
    await user.click(sellerInput);
    await user.type(sellerInput, 'Ramesh Mills');
    await user.click(await screen.findByRole('button', { name: /create "Ramesh Mills"/i }));

    // Create Buyer inline
    const buyerInput = screen.getByLabelText('Buyer');
    await user.click(buyerInput);
    await user.type(buyerInput, 'Suresh Traders');
    await user.click(await screen.findByRole('button', { name: /create "Suresh Traders"/i }));

    // Non-numeric quantity disables Auto
    const qtyInput = screen.getByLabelText('Quantity');
    await user.type(qtyInput, '2x50');
    await user.type(screen.getByLabelText('Rate'), '100');
    expect(screen.getByRole('button', { name: /auto off/i })).toBeDisabled();

    // Numeric quantity enables Auto automatically
    await user.clear(qtyInput);
    await user.type(qtyInput, '10');
    await user.type(screen.getByLabelText('Unit'), 'bags');

    expect(screen.getByRole('button', { name: /auto on/i })).toBeInTheDocument();
    expect(screen.getByLabelText('Total bill')).toHaveValue(1000);

    // Add Note via Note sheet
    await user.click(screen.getByRole('button', { name: 'Note' }));
    await user.type(screen.getByRole('textbox', { name: 'Note' }), 'Delivered morning');

    // Save
    await user.click(screen.getByRole('button', { name: 'Save' }));

    // Trade Detail renders
    expect(
      await screen.findByRole('heading', { name: 'Basmati Rice' }, { timeout: 4000 }),
    ).toBeInTheDocument();
    expect(screen.getByText('Ramesh Mills')).toBeInTheDocument();
    expect(screen.getByText('Suresh Traders')).toBeInTheDocument();
    expect(screen.getByText('Delivered morning')).toBeInTheDocument();

    // Delete with confirmation
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirm Delete' }));

    await waitFor(() => {
      expect(screen.getByText('No trades recorded yet.')).toBeInTheDocument();
    });
  });

  it('displays Seller and Buyer roles in Party Ledger', async () => {
    const database = new WyparDatabase(`wypar_ledger_${String(Date.now())}`);
    dbs.push(database);
    const services = createAppServices(database);
    const user = userEvent.setup();

    const prod = await services.products.createProduct('Wheat');
    const p1 = await services.parties.createParty('Party One');
    const p2 = await services.parties.createParty('Party Two');

    await services.trades.createTrade({
      productId: prod.id,
      sellerPartyId: p1.id,
      buyerPartyId: p2.id,
      quantityValue: '5',
      quantityUnit: 'qt',
      rate: 200000,
      totalBill: 1000000,
      calculationMode: 'auto',
    });

    await services.trades.createTrade({
      productId: prod.id,
      sellerPartyId: p2.id,
      buyerPartyId: p1.id,
      quantityValue: '2',
      quantityUnit: 'qt',
      rate: 210000,
      totalBill: 420000,
      calculationMode: 'auto',
    });

    renderApp(services, ['/party-ledger']);

    const p1Option = await screen.findByRole('option', { name: 'Party One' });
    await user.click(p1Option);

    expect(await screen.findByText(/Wheat · Seller/)).toBeInTheDocument();
    expect(screen.getByText(/Wheat · Buyer/)).toBeInTheDocument();
  });
});
