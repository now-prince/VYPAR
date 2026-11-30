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

describe('WYPAR Phase 5 Full Screen Audit', () => {
  const dbs: WyparDatabase[] = [];

  afterEach(async () => {
    for (const database of dbs) {
      database.close();
      await database.delete();
    }
    dbs.length = 0;
  });

  it('verifies Calendar navigation, Records search, Products & Product Detail', async () => {
    const database = new WyparDatabase(`wypar_audit1_${String(Date.now())}`);
    dbs.push(database);
    const services = createAppServices(database);
    const user = userEvent.setup();

    const prod = await services.products.createProduct('Mustard Seed');
    const seller = await services.parties.createParty('Mahesh Traders');
    const buyer = await services.parties.createParty('Kisan Agro');

    await services.trades.createTrade({
      productId: prod.id,
      sellerPartyId: seller.id,
      buyerPartyId: buyer.id,
      quantityValue: '20',
      quantityUnit: 'Qtl',
      rate: 500000,
      totalBill: 10000000,
      calculationMode: 'auto',
    });

    // Calendar
    const calView = renderApp(services, ['/calendar']);
    expect(await screen.findByText('Mustard Seed')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(await screen.findByText('No trades on this date.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Today' }));
    expect(await screen.findByText('Mustard Seed')).toBeInTheDocument();
    calView.unmount();

    // Records
    const recView = renderApp(services, ['/more/records']);
    expect(await screen.findByText('Mustard Seed')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Search product or party'), 'NonExistent');
    expect(screen.getByText('No matching trades.')).toBeInTheDocument();
    recView.unmount();

    // Products & Product Detail
    const prodView = renderApp(services, ['/more/products']);
    expect(await screen.findByText('Mustard Seed')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Mustard Seed' }));
    expect(await screen.findByRole('heading', { name: 'Mustard Seed' })).toBeInTheDocument();
    expect(await screen.findByText(/Mahesh Traders → Kisan Agro/)).toBeInTheDocument();
    prodView.unmount();
  });

  it('verifies More menu, Price Pinboard add/edit/delete, Brokerage summaries, and Settings clear confirmation', async () => {
    const database = new WyparDatabase(`wypar_audit2_${String(Date.now())}`);
    dbs.push(database);
    const services = createAppServices(database);
    const user = userEvent.setup();

    const prod = await services.products.createProduct('Chana');
    const seller = await services.parties.createParty('Seller X');
    const buyer = await services.parties.createParty('Buyer Y');
    await services.trades.createTrade({
      productId: prod.id,
      sellerPartyId: seller.id,
      buyerPartyId: buyer.id,
      quantityValue: '10',
      quantityUnit: 'kg',
      rate: 10000,
      totalBill: 100000,
      calculationMode: 'auto',
    });

    // More menu has 5 destinations (Pinboard is on Dashboard header, not More)
    const moreView = renderApp(services, ['/more']);
    expect(screen.getByRole('link', { name: 'Records' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Products' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Export' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Price Pinboard' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Brokerage' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Settings' })).toBeInTheDocument();
    moreView.unmount();

    // Dashboard header has Pinboard and Settings icons + Trading Progress graph
    const dashView = renderApp(services, ['/']);
    expect(await screen.findByRole('link', { name: 'Pinboard' })).toHaveAttribute(
      'href',
      '/more/pinboard',
    );
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'href',
      '/more/settings',
    );
    expect(await screen.findByRole('heading', { name: 'Trading Progress' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Month' }));
    expect(screen.getByRole('button', { name: 'Month' })).toHaveClass('chart-toggle-btn--active');
    dashView.unmount();

    // Price Pinboard add, edit, remove
    const pinView = renderApp(services, ['/more/pinboard']);
    await user.click(await screen.findByRole('button', { name: 'Add price' }));
    await user.type(screen.getByLabelText('Price (₹)'), '5500');
    await user.click(screen.getByRole('button', { name: 'Save Price' }));
    expect(await screen.findByText(/5,500\.00/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove Chana price' }));
    await waitFor(() => {
      expect(screen.getByText('No pinned prices yet.')).toBeInTheDocument();
    });
    pinView.unmount();

    // Brokerage daily, weekly, monthly, yearly, total summaries + automatic snapshot & rate override
    const brokView = renderApp(services, ['/more/brokerage']);
    expect(await screen.findByText('Today total')).toBeInTheDocument();
    expect(screen.getByText('This week total')).toBeInTheDocument();
    expect(screen.getByText('This month total')).toBeInTheDocument();
    expect(screen.getByText('This year total')).toBeInTheDocument();
    expect(screen.getByText('Total brokerage')).toBeInTheDocument();
    expect(await screen.findAllByText(/7\.50/)).not.toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Edit brokerage rate for Chana' }));
    const overrideInput = screen.getByLabelText('Trade brokerage percentage');
    await user.clear(overrideInput);
    await user.type(overrideInput, '1.5');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(await screen.findAllByText(/15\.00/)).not.toHaveLength(0);
    brokView.unmount();

    // Settings theme toggle, default brokerage rate, version 1.2, and CLEAR confirmation
    const setView = renderApp(services, ['/more/settings']);
    expect(screen.getByText('VYPAR 1.2')).toBeInTheDocument();
    expect(screen.getByLabelText('Default brokerage (%)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Share Backup' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Restore Backup' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Dark' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    await user.click(screen.getByRole('button', { name: 'Light' }));
    expect(document.documentElement.dataset.theme).toBe('light');

    await user.click(screen.getByRole('button', { name: 'Clear all data' }));
    const confirmBtn = screen.getByRole('button', { name: 'Confirm Clear' });
    expect(confirmBtn).toBeDisabled();
    await user.type(screen.getByLabelText(/Type CLEAR/i), 'CLEAR');
    expect(confirmBtn).toBeEnabled();
    await user.click(confirmBtn);
    expect(await screen.findByText('All local data cleared.')).toBeInTheDocument();
    setView.unmount();
  });
});
