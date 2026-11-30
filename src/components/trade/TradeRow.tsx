import { Link } from 'react-router-dom';
import type { Trade } from '../../domain/models';
import { formatShortDate } from '../../utils/dates/dateUtils';
import { formatRupees } from '../../utils/money/money';

interface TradeRowProps {
  trade: Trade;
  productName?: string | null;
  sellerName?: string | null;
  buyerName?: string | null;
}

export function TradeRow({ trade, productName, sellerName, buyerName }: TradeRowProps) {
  const title =
    productName ??
    (trade.billNumber ? `Bill #${trade.billNumber}` : null) ??
    sellerName ??
    buyerName ??
    trade.quantityDisplay ??
    trade.note ??
    'Trade';

  let subtitle: string | null = null;
  if (sellerName && buyerName) {
    subtitle = `${sellerName} → ${buyerName}`;
  } else if (sellerName) {
    subtitle = `From ${sellerName}`;
  } else if (buyerName) {
    subtitle = `To ${buyerName}`;
  } else if (trade.billNumber && productName) {
    subtitle = `Bill #${trade.billNumber}`;
  } else if (trade.quantityDisplay && productName) {
    subtitle = trade.quantityDisplay;
  }

  const amountLabel =
    trade.totalBill !== null
      ? formatRupees(trade.totalBill)
      : trade.rate !== null
        ? formatRupees(trade.rate)
        : '';

  return (
    <Link to={`/trades/${trade.id}`} className="trade-row">
      <div className="trade-row-main">
        <div className="trade-row-product">
          <span className="trade-row-dot" aria-hidden="true" />
          <span>{title}</span>
        </div>
        {subtitle && <div className="trade-row-parties">{subtitle}</div>}
      </div>
      <div className="trade-row-meta">
        {amountLabel && <div className="trade-row-amount">{amountLabel}</div>}
        <div className="trade-row-date">{formatShortDate(trade.createdAt)}</div>
      </div>
    </Link>
  );
}
