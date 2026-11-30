import { useEffect, useState } from 'react';
import { useServices } from '../app/ServicesContext';
import type { Party, Product } from '../domain/models';

export interface LookupMaps {
  productsById: Map<string, Product>;
  partiesById: Map<string, Party>;
  loading: boolean;
  reload: () => Promise<void>;
}

export function useLookupMaps(): LookupMaps {
  const services = useServices();
  const [productsById, setProductsById] = useState<Map<string, Product>>(() => new Map());
  const [partiesById, setPartiesById] = useState<Map<string, Party>>(() => new Map());
  const [loading, setLoading] = useState(true);

  const reload = async () => {
    setLoading(true);
    try {
      const [products, parties] = await Promise.all([
        services.products.listProducts(true),
        services.parties.listParties(true),
      ]);
      setProductsById(new Map(products.map((p) => [p.id, p])));
      setPartiesById(new Map(parties.map((p) => [p.id, p])));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [services]);

  return { productsById, partiesById, loading, reload };
}
