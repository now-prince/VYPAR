import {
  ChevronRight,
  Download,
  ListOrdered,
  Package,
  Percent,
  Settings,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const MORE_ITEMS = [
  { to: '/more/records', label: 'Records', icon: ListOrdered },
  { to: '/more/products', label: 'Products', icon: Package },
  { to: '/more/export', label: 'Export', icon: Download },
  { to: '/more/brokerage', label: 'Brokerage', icon: Percent },
  { to: '/more/settings', label: 'Settings', icon: Settings },
] as const;

export function MorePage() {
  return (
    <div className="page-stack">
      <div className="page-header">
        <h1 className="page-title">More</h1>
      </div>

      <div className="trade-list" style={{ gap: '10px' }}>
        {MORE_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.to} to={item.to} className="more-row">
              <div className="row-inline" style={{ gap: '12px' }}>
                <span className="more-row-icon" aria-hidden="true">
                  <Icon size={19} strokeWidth={1.85} />
                </span>
                <strong style={{ fontSize: '0.9375rem' }}>{item.label}</strong>
              </div>
              <ChevronRight size={18} color="var(--color-brown-sand)" aria-hidden="true" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
