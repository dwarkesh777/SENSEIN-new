'use client';

import React, { useEffect, useRef, useState } from 'react';
import JsBarcode from 'jsbarcode';
import { Printer, X, FileText, Package, Check } from 'lucide-react';

interface OrderInvoiceModalProps {
  order: any | null;
  onClose: () => void;
}

function BarcodeSvg({
  value,
  height = 42,
  barWidth = 1.6,
  fontSize = 11,
}: {
  value: string;
  height?: number;
  barWidth?: number;
  fontSize?: number;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current || !value) return;
    try {
      JsBarcode(svgRef.current, value, {
        format: 'CODE128',
        width: barWidth,
        height,
        displayValue: true,
        fontOptions: 'bold',
        font: 'monospace',
        fontSize,
        textMargin: 3,
        margin: 4,
        background: '#ffffff',
        lineColor: '#000000',
      });
    } catch {
      // Fallback: ignore invalid barcode character gracefully
    }
  }, [value, height, barWidth, fontSize]);

  if (!value) return null;

  return (
    <svg
      ref={svgRef}
      className="max-w-full h-auto block mx-auto"
      aria-label={`Barcode for ${value}`}
    />
  );
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function twoDigitsToWords(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`;
}

function threeDigitsToWords(n: number): string {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const hPart = hundreds ? `${ONES[hundreds]} Hundred` : '';
  const rPart = twoDigitsToWords(rest);
  if (hPart && rPart) return `${hPart} ${rPart}`;
  return hPart || rPart;
}

function amountInIndianWords(amount: number): string {
  const whole = Math.round(Math.max(0, Number(amount) || 0));
  if (whole === 0) return 'Zero Rupees Only';

  const crore = Math.floor(whole / 10000000);
  const lakh = Math.floor((whole % 10000000) / 100000);
  const thousand = Math.floor((whole % 100000) / 1000);
  const remainder = whole % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${twoDigitsToWords(crore)} Crore`);
  if (lakh) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (remainder) parts.push(threeDigitsToWords(remainder));

  return `Rupees ${parts.join(' ')} Only`;
}

export function OrderInvoiceModal({ order, onClose }: OrderInvoiceModalProps) {
  const [format, setFormat] = useState<'a4' | 'label'>('a4');
  const [showPricesOnLabel, setShowPricesOnLabel] = useState(true);

  if (!order) return null;

  const orderNumber = order.orderNumber || order.id || 'ORD-RECENT';
  const invoiceNumber = `INV-${orderNumber}`;
  const rawCust =
    order.rawCustomer && typeof order.rawCustomer === 'object'
      ? order.rawCustomer
      : typeof order.customer === 'object'
        ? order.customer
        : {};

  const customerName =
    rawCust?.name || (typeof order.customer === 'string' ? order.customer : 'Valued Patron');
  const customerPhone = rawCust?.phone || order.phone || '—';
  const customerEmail = rawCust?.email || order.email || '';
  const customerAddress = rawCust?.address || order.address || 'Address on file';
  const customerLandmark = rawCust?.landmark || order.landmark || '';
  const customerCity = rawCust?.city || (order.city ? String(order.city).split(',')[0].trim() : '');
  const customerState = rawCust?.state || order.state || '';
  const customerPincode = rawCust?.pincode || order.pincode || '';

  const hasLiveAwb =
    Boolean(order.awbNumber) &&
    order.awbNumber !== 'BD-PENDING' &&
    !String(order.awbNumber).startsWith('PENDING');
  const trackingCode = hasLiveAwb ? String(order.awbNumber).trim() : String(orderNumber);

  const isCod = (order.paymentMethod || '').toLowerCase().includes('cod');
  const items: Array<{ name: string; qty: number; price: number; size?: string }> = Array.isArray(
    order.items,
  )
    ? order.items.map((it: any) => ({
        name: it.name || 'Botanical Formulation',
        qty: Number(it.qty || it.quantity || 1),
        price: Number(it.price || 0),
        size: it.size || it.netVolume || '',
      }))
    : [];

  const totalUnits = items.reduce((sum, it) => sum + it.qty, 0);
  const computedItemsSubtotal = items.reduce((sum, it) => sum + it.price * it.qty, 0);
  const subtotal = Number(order.subtotal ?? computedItemsSubtotal);
  const discount = Number(order.discount || 0);
  const shippingFee = Number(order.shippingFee || 0);
  const grandTotal = Number(order.total ?? Math.max(0, subtotal - discount + shippingFee));
  const freeGifts: string[] = Array.isArray(order.freeGifts) ? order.freeGifts : [];

  const formattedOrderDate = order.createdAt
    ? new Date(order.createdAt).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : order.date || new Date().toLocaleDateString('en-IN');

  const paymentRef = order.cashfreePaymentId || order.cashfreeOrderId || order.razorpayPaymentId || '';

  const handlePrint = () => {
    const previousTitle = document.title;
    document.title = `${format === 'label' ? 'Label' : 'Invoice'}-${orderNumber}`;
    window.print();
    setTimeout(() => {
      document.title = previousTitle;
    }, 300);
  };

  return (
    <>
      {/* Scoped @page size matching the chosen print format (length dimensions omit 'portrait' keyword per CSS spec) */}
      <style>{`
        @media print {
          @page {
            size: ${format === 'label' ? '4in 6in' : 'A4 portrait'};
            margin: ${format === 'label' ? '3mm' : '8mm'};
          }
        }
      `}</style>

      <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:block print:overflow-visible">
        <div className="bg-white border border-border rounded-2xl max-w-4xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[94vh] print:max-h-none print:max-w-none print:border-0 print:rounded-none print:shadow-none print:overflow-visible">
          {/* Interactive Modal Toolbar (Hidden when printing) */}
          <div className="px-4 sm:px-6 py-3.5 border-b border-border bg-[#FAF7F5] flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-plum/10 text-plum flex items-center justify-center">
                <Printer className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-charcoal tracking-tight">
                  Printable E-Commerce Invoice &amp; Box Slip
                </h3>
                <p className="text-[11px] text-charcoal-muted font-mono">
                  {orderNumber}
                  {hasLiveAwb ? ` • AWB: ${trackingCode}` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Format Selector */}
              <div className="inline-flex rounded-lg border border-border bg-white p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setFormat('a4')}
                  className={`px-2.5 py-1.5 rounded-md flex items-center gap-1.5 transition-colors cursor-pointer ${
                    format === 'a4'
                      ? 'bg-plum text-white shadow-2xs'
                      : 'text-charcoal-muted hover:text-charcoal'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>A4 Box Invoice</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFormat('label')}
                  className={`px-2.5 py-1.5 rounded-md flex items-center gap-1.5 transition-colors cursor-pointer ${
                    format === 'label'
                      ? 'bg-plum text-white shadow-2xs'
                      : 'text-charcoal-muted hover:text-charcoal'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>4×6 Box Label</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowPricesOnLabel((v) => !v)}
                className="px-2.5 py-1.5 rounded-lg border border-border bg-white hover:bg-[#FAF7F5] text-[11px] font-semibold text-charcoal inline-flex items-center gap-1.5 cursor-pointer"
                title="Toggle price display (helpful if packing a gift)"
              >
                <span
                  className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                    showPricesOnLabel
                      ? 'bg-plum border-plum text-white'
                      : 'border-neutral-400 bg-white'
                  }`}
                >
                  {showPricesOnLabel && <Check className="w-2.5 h-2.5" />}
                </span>
                <span>Show Prices</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="px-4 py-2 bg-plum hover:bg-plum-hover text-white text-xs font-bold uppercase tracking-wider rounded-lg inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-2 text-charcoal-muted hover:text-charcoal rounded-lg hover:bg-neutral-200/60 transition-colors cursor-pointer"
                aria-label="Close invoice preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Preview Sheet */}
          <div className="p-4 sm:p-8 overflow-y-auto bg-neutral-100/80 flex-1 print:p-0 print:bg-white print:overflow-visible">
            <div
              id="ecommerce-invoice-print-area"
              className={`bg-white text-black mx-auto ${
                format === 'label'
                  ? 'w-[384px] max-w-full border-2 border-black p-3.5 print:w-[3.72in] print:max-w-[3.72in] print:mx-auto print:break-inside-avoid'
                  : 'max-w-[794px] border-2 border-black p-5 sm:p-6 shadow-sm print:shadow-none print:max-w-[794px] print:w-full print:mx-auto'
              }`}
            >
              {format === 'a4' ? (
                /* ===================== FORMAT 1: A4 E-COMMERCE BOX INVOICE & DISPATCH SLIP ===================== */
                <div className="space-y-4 text-xs leading-snug">
                  {/* Top Bar: Seller & Payment Badge */}
                  <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b-2 border-black pb-3.5">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-extrabold tracking-tight uppercase">
                          SENSEIN PROFESSIONAL
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest border border-black">
                          RETAIL INVOICE
                        </span>
                      </div>
                      <p className="text-[11px] font-semibold">
                        Sold &amp; Dispatched By: Olive Enterprises / Sitaram Cosmetics
                      </p>
                      <p className="text-[10px] text-neutral-700">
                        Warehouse: OLIVE ENTERPRISE B2C, Mota Varachha, Surat, Gujarat – 394101
                      </p>
                      <p className="text-[10px] text-neutral-700">
                        Web: www.sensein.in • Care: senseinindia2024@gmail.com • Ph: 1800 891 0710
                      </p>
                    </div>

                    <div className="w-full sm:w-auto sm:text-right flex flex-col sm:items-end gap-1.5">
                      <div
                        className={`px-3 py-1.5 font-extrabold uppercase tracking-wider text-xs border-2 border-black ${
                          isCod ? 'bg-white text-black' : 'bg-black text-white'
                        }`}
                      >
                        {isCod
                          ? `COD — COLLECT ₹${grandTotal.toLocaleString('en-IN')}`
                          : 'PREPAID — DO NOT COLLECT CASH'}
                      </div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide">
                        Courier: {order.carrier || 'Delhivery Express Priority'}
                      </p>
                    </div>
                  </div>

                  {/* Shipping Box Label Section: Address + Scannable Barcode */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 border border-black">
                    {/* Deliver To (Left 7 cols) */}
                    <div className="sm:col-span-7 p-3.5 border-b sm:border-b-0 sm:border-r border-black space-y-1.5">
                      <p className="text-[10px] font-extrabold uppercase tracking-widest border-b border-neutral-300 pb-1">
                        DELIVER TO (SHIPPING &amp; BILLING ADDRESS)
                      </p>
                      <p className="text-base font-extrabold uppercase tracking-tight pt-0.5">
                        {customerName}
                      </p>
                      <p className="text-xs font-medium text-neutral-900 leading-relaxed">
                        {customerAddress}
                        {customerLandmark ? `, ${customerLandmark}` : ''}
                      </p>
                      <p className="text-xs font-semibold">
                        {[customerCity, customerState].filter(Boolean).join(', ')}
                        {customerPincode ? ` — PIN: ${customerPincode}` : ''}
                      </p>
                      <div className="pt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] font-semibold">
                        <span>Phone: {customerPhone}</span>
                        {customerEmail && (
                          <span className="font-normal text-neutral-700">Email: {customerEmail}</span>
                        )}
                      </div>
                    </div>

                    {/* Barcode & Order Meta (Right 5 cols) */}
                    <div className="sm:col-span-5 p-3.5 flex flex-col justify-between gap-2 bg-neutral-50/60 print:bg-white">
                      <div className="text-center border border-neutral-300 bg-white p-1.5">
                        <p className="text-[9px] font-bold uppercase tracking-widest text-neutral-600 mb-0.5">
                          {hasLiveAwb ? 'AIRWAY BILL (AWB)' : 'ORDER BARCODE'}
                        </p>
                        <BarcodeSvg value={trackingCode} height={38} barWidth={1.5} fontSize={10} />
                      </div>

                      <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] pt-1">
                        <span className="text-neutral-600 font-medium">Order No.:</span>
                        <span className="font-mono font-bold text-right">{orderNumber}</span>

                        <span className="text-neutral-600 font-medium">Invoice No.:</span>
                        <span className="font-mono font-semibold text-right">{invoiceNumber}</span>

                        <span className="text-neutral-600 font-medium">Order Date:</span>
                        <span className="font-semibold text-right">{formattedOrderDate}</span>

                        <span className="text-neutral-600 font-medium">Payment:</span>
                        <span className="font-bold uppercase text-right">
                          {order.paymentStatus || 'PAID'} ({isCod ? 'COD' : 'Online'})
                        </span>

                        {paymentRef && (
                          <>
                            <span className="text-neutral-600 font-medium">Payment Ref:</span>
                            <span className="font-mono text-right truncate" title={paymentRef}>
                              {paymentRef}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Itemized Formulations / Packing Table */}
                  <div className="border border-black overflow-hidden">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b-2 border-black bg-neutral-100 text-[10px] uppercase tracking-wider font-extrabold print:bg-neutral-200">
                          <th className="py-2 px-2.5 border-r border-black w-8 text-center">#</th>
                          <th className="py-2 px-3 border-r border-black">
                            Product / Formulation Description
                          </th>
                          <th className="py-2 px-2.5 border-r border-black w-24 text-center">
                            Variant
                          </th>
                          <th className="py-2 px-2.5 border-r border-black w-14 text-center">
                            Qty
                          </th>
                          {showPricesOnLabel && (
                            <>
                              <th className="py-2 px-2.5 border-r border-black w-24 text-right">
                                Unit Price
                              </th>
                              <th className="py-2 px-3 w-28 text-right">Amount (INR)</th>
                            </>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-300">
                        {items.map((item, idx) => (
                          <tr key={idx}>
                            <td className="py-2 px-2.5 border-r border-black text-center font-mono">
                              {idx + 1}
                            </td>
                            <td className="py-2 px-3 border-r border-black font-semibold">
                              {item.name}
                            </td>
                            <td className="py-2 px-2.5 border-r border-black text-center text-[11px]">
                              {item.size || 'Standard'}
                            </td>
                            <td className="py-2 px-2.5 border-r border-black text-center font-bold">
                              {item.qty}
                            </td>
                            {showPricesOnLabel && (
                              <>
                                <td className="py-2 px-2.5 border-r border-black text-right font-mono">
                                  ₹{item.price.toLocaleString('en-IN')}
                                </td>
                                <td className="py-2 px-3 text-right font-mono font-bold">
                                  ₹{(item.price * item.qty).toLocaleString('en-IN')}
                                </td>
                              </>
                            )}
                          </tr>
                        ))}

                        {freeGifts.length > 0 && (
                          <tr className="bg-neutral-50 print:bg-white">
                            <td className="py-2 px-2.5 border-r border-black text-center font-mono">
                              ★
                            </td>
                            <td className="py-2 px-3 border-r border-black" colSpan={2}>
                              <span className="font-bold">Complimentary Privilege Gift: </span>
                              <span>{freeGifts.join(' • ')}</span>
                            </td>
                            <td className="py-2 px-2.5 border-r border-black text-center font-bold">
                              {freeGifts.length}
                            </td>
                            {showPricesOnLabel && (
                              <>
                                <td className="py-2 px-2.5 border-r border-black text-right font-mono">
                                  ₹0
                                </td>
                                <td className="py-2 px-3 text-right font-mono font-bold">FREE</td>
                              </>
                            )}
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Summary Totals & Packing Count */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 border border-black">
                    <div className="sm:col-span-7 p-3.5 border-b sm:border-b-0 sm:border-r border-black flex flex-col justify-between gap-2">
                      <div className="space-y-1 text-[11px]">
                        <p className="font-bold">
                          Total Line Items: {items.length} • Total Packed Units: {totalUnits}
                        </p>
                        {showPricesOnLabel && (
                          <p className="text-neutral-800">
                            <span className="font-semibold">Amount in Words: </span>
                            {amountInIndianWords(grandTotal)}
                          </p>
                        )}
                        <p className="text-[10px] text-neutral-600 pt-1">
                          All prices are inclusive of applicable taxes.
                        </p>
                      </div>

                      <div className="pt-2 border-t border-dashed border-neutral-400 text-[10px] space-y-0.5">
                        <p className="font-bold uppercase tracking-wide">
                          If Undelivered, Please Return To:
                        </p>
                        <p>
                          Olive Enterprises / Sitaram Cosmetics (SENSEIN PROFESSIONAL), Mota
                          Varachha, Surat, Gujarat – 394101
                        </p>
                      </div>
                    </div>

                    <div className="sm:col-span-5 p-3.5 space-y-1.5 text-xs">
                      {showPricesOnLabel ? (
                        <>
                          <div className="flex justify-between">
                            <span className="text-neutral-700">Subtotal</span>
                            <span className="font-mono font-semibold">
                              ₹{subtotal.toLocaleString('en-IN')}
                            </span>
                          </div>
                          {discount > 0 && (
                            <div className="flex justify-between">
                              <span className="text-neutral-700">
                                Discount{order.couponCode ? ` (${order.couponCode})` : ''}
                              </span>
                              <span className="font-mono font-semibold">
                                -₹{discount.toLocaleString('en-IN')}
                              </span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span className="text-neutral-700">Shipping &amp; Handling</span>
                            <span className="font-mono font-semibold">
                              {shippingFee === 0
                                ? 'FREE'
                                : `₹${shippingFee.toLocaleString('en-IN')}`}
                            </span>
                          </div>
                          <div className="pt-2 mt-1.5 border-t-2 border-black flex justify-between items-baseline text-sm font-extrabold">
                            <span>GRAND TOTAL</span>
                            <span className="font-mono text-base">
                              ₹{grandTotal.toLocaleString('en-IN')}
                            </span>
                          </div>
                        </>
                      ) : (
                        <div className="h-full flex flex-col justify-center items-center text-center py-3">
                          <p className="font-extrabold uppercase tracking-wider text-xs border border-black px-3 py-1">
                            GIFT PACKING SLIP
                          </p>
                          <p className="text-[10px] text-neutral-600 mt-2">
                            Prices hidden as requested ({totalUnits} units packed)
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Declaration Footer */}
                  <div className="flex flex-col sm:flex-row justify-between items-center gap-2 pt-1 text-[10px] text-neutral-700">
                    <span>
                      Customer Support: senseinindia2024@gmail.com • 1800 891 0710 (Mon–Sat, 10 AM – 7 PM IST)
                    </span>
                    <span className="font-semibold">
                      Computer-generated invoice • No signature required
                    </span>
                  </div>
                </div>
              ) : (
                /* ===================== FORMAT 2: COMPACT 4x6 SHIPPING BOX STICKER ===================== */
                <div className="space-y-2.5 text-[11px] leading-tight">
                  {/* Top Header Strip */}
                  <div className="flex items-center justify-between border-b-2 border-black pb-2">
                    <div>
                      <p className="text-sm font-extrabold uppercase tracking-tight">
                        SENSEIN PROFESSIONAL
                      </p>
                      <p className="text-[9px] text-neutral-700">www.sensein.in</p>
                    </div>
                    <div className="text-right">
                      <span className="inline-block px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider bg-black text-white">
                        {isCod ? `COD ₹${grandTotal}` : 'PREPAID'}
                      </span>
                      <p className="text-[9px] font-bold uppercase mt-0.5">
                        {order.carrier || 'Delhivery Priority'}
                      </p>
                    </div>
                  </div>

                  {/* Waybill / Order Barcode */}
                  <div className="border border-black p-1.5 text-center">
                    <p className="text-[9px] font-bold uppercase tracking-widest">
                      {hasLiveAwb ? 'DELHIVERY AWB' : 'ORDER REFERENCE'}
                    </p>
                    <BarcodeSvg value={trackingCode} height={42} barWidth={1.45} fontSize={11} />
                  </div>

                  {/* Big Deliver To Box */}
                  <div className="border-2 border-black p-2.5 space-y-1">
                    <div className="flex items-center justify-between border-b border-neutral-300 pb-1">
                      <span className="text-[9px] font-extrabold uppercase tracking-widest">
                        SHIP TO:
                      </span>
                      {customerPincode && (
                        <span className="text-xs font-extrabold font-mono bg-neutral-100 px-1.5 py-0.5 border border-black print:bg-white">
                          PIN: {customerPincode}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-extrabold uppercase pt-0.5">{customerName}</p>
                    <p className="text-[11px] font-medium">
                      {customerAddress}
                      {customerLandmark ? `, ${customerLandmark}` : ''}
                    </p>
                    <p className="text-[11px] font-semibold">
                      {[customerCity, customerState].filter(Boolean).join(', ')}
                    </p>
                    <p className="text-[11px] font-bold">Mobile: {customerPhone}</p>
                  </div>

                  {/* Order Meta */}
                  <div className="flex justify-between text-[10px] border-b border-black pb-1.5 font-mono">
                    <span>Order: {orderNumber}</span>
                    <span>Date: {order.date || '—'}</span>
                  </div>

                  {/* Compact Packing Contents */}
                  <div className="border border-black">
                    <table className="w-full text-left text-[10px] border-collapse">
                      <thead>
                        <tr className="border-b border-black bg-neutral-100 font-bold uppercase print:bg-neutral-200">
                          <th className="py-1 px-1.5 border-r border-black w-8 text-center">Qty</th>
                          <th className="py-1 px-2 border-r border-black">Packed Item(s)</th>
                          {showPricesOnLabel && <th className="py-1 px-1.5 text-right w-16">Amt</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-300">
                        {items.map((item, idx) => (
                          <tr key={idx}>
                            <td className="py-1 px-1.5 border-r border-black text-center font-bold">
                              {item.qty}
                            </td>
                            <td className="py-1 px-2 border-r border-black font-medium">
                              {item.name}
                              {item.size ? ` (${item.size})` : ''}
                            </td>
                            {showPricesOnLabel && (
                              <td className="py-1 px-1.5 text-right font-mono font-semibold">
                                ₹{(item.price * item.qty).toLocaleString('en-IN')}
                              </td>
                            )}
                          </tr>
                        ))}
                        {freeGifts.length > 0 && (
                          <tr>
                            <td className="py-1 px-1.5 border-r border-black text-center font-bold">
                              {freeGifts.length}
                            </td>
                            <td className="py-1 px-2 border-r border-black">
                              Gift: {freeGifts.join(', ')}
                            </td>
                            {showPricesOnLabel && (
                              <td className="py-1 px-1.5 text-right font-mono font-bold">FREE</td>
                            )}
                          </tr>
                        )}
                      </tbody>
                    </table>
                    <div className="border-t border-black px-2 py-1 flex justify-between items-center font-bold text-[10px] bg-neutral-50 print:bg-white">
                      <span>Total Units: {totalUnits}</span>
                      {showPricesOnLabel && (
                        <span className="font-mono">
                          Total Paid: ₹{grandTotal.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Shipper / Return Address */}
                  <div className="pt-1 text-[9px] text-neutral-700 leading-snug">
                    <p className="font-bold text-black uppercase">
                      Return Address / Shipped By:
                    </p>
                    <p>
                      Olive Enterprises / Sitaram Cosmetics, Mota Varachha, Surat, Gujarat – 394101
                      • Ph: 1800 891 0710
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
