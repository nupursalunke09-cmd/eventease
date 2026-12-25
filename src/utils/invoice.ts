import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Booking, PackageTier, PaymentRecord, Venue, Vendor } from '../types';
import { formatDate, formatINR } from './format';

interface InvoiceContext {
  booking: Booking;
  payment?: PaymentRecord | null;
  venue?: Venue | null;
  pkg?: PackageTier | null;
  vendors?: Vendor[];
}

export function downloadBookingInvoice({ booking, payment, venue, pkg, vendors = [] }: InvoiceContext): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band (Navy)
  doc.setFillColor(11, 27, 52);
  doc.rect(0, 0, pageWidth, 128, 'F');

  // Gold accent bar
  doc.setFillColor(201, 164, 92);
  doc.rect(0, 128, pageWidth, 4, 'F');

  // Brand title
  doc.setTextColor(238, 221, 184);
  doc.setFont('times', 'bold');
  doc.setFontSize(30);
  doc.text('EventEase', 44, 58);

  doc.setTextColor(201, 164, 92);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('LUXURY EVENT MANAGEMENT & BESPOKE BOOKING', 44, 78);

  doc.setTextColor(247, 243, 236);
  doc.setFontSize(9);
  doc.text('Marine Drive Atelier, Nariman Point, Mumbai 400021', 44, 102);
  doc.text('concierge@eventease.in  |  +91 22 6800 4500', 44, 115);

  // Invoice Meta on right
  const invoiceNo = payment?.invoice_number || `INV-${booking.booking_code}`;
  doc.setTextColor(238, 221, 184);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('TAX INVOICE', pageWidth - 44, 52, { align: 'right' });

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Invoice #: ${invoiceNo}`, pageWidth - 44, 72, { align: 'right' });
  doc.text(`Booking #: ${booking.booking_code}`, pageWidth - 44, 88, { align: 'right' });
  doc.text(`Issued: ${formatDate(payment?.verified_at || booking.created_at)}`, pageWidth - 44, 104, {
    align: 'right',
  });

  // Customer & Event Details
  doc.setTextColor(11, 27, 52);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('BILLED TO', 44, 168);
  doc.text('EVENT DETAILS', 310, 168);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(40, 52, 75);
  doc.text(booking.customer_name, 44, 186);
  doc.text(booking.customer_email, 44, 202);
  doc.text(booking.customer_phone, 44, 218);

  doc.text(booking.event_title || 'Bespoke Celebration', 310, 186);
  doc.text(`Date: ${formatDate(booking.event_date)}`, 310, 202);
  doc.text(`Guests: ${booking.guests} guests`, 310, 218);
  if (venue) {
    doc.text(`Venue: ${venue.name}, ${venue.city}`, 310, 234);
  }

  // Status Pill
  const isPaid = booking.payment_status === 'paid';
  doc.setFillColor(isPaid ? 236 : 254, isPaid ? 253 : 243, isPaid ? 245 : 199);
  doc.roundedRect(44, 234, 130, 22, 10, 10, 'F');
  doc.setTextColor(isPaid ? 4 : 146, isPaid ? 120 : 64, isPaid ? 87 : 14);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(`PAYMENT: ${booking.payment_status.toUpperCase()}`, 109, 248, { align: 'center' });

  // Line items table
  const rows: [string, string, string][] = [];
  if (venue) {
    rows.push([`Venue — ${venue.name}`, '1 Day Charter', formatINR(venue.price_per_day)]);
  }
  if (pkg) {
    rows.push([`${pkg.name} Event Package`, `Up to ${pkg.guest_limit} guests`, formatINR(pkg.price)]);
  }
  vendors.forEach((v) => {
    const qtyLabel = v.price_unit.toLowerCase().includes('guest')
      ? `${booking.guests} guests × ${formatINR(v.price)}`
      : '1 Event';
    const amount = v.price_unit.toLowerCase().includes('guest') ? v.price * booking.guests : v.price;
    rows.push([`Vendor — ${v.name}`, qtyLabel, formatINR(amount)]);
  });

  if (rows.length === 0) {
    rows.push([booking.event_title || 'Event Curation Services', `${booking.guests} guests`, formatINR(booking.subtotal)]);
  }

  autoTable(doc, {
    startY: 278,
    head: [['Description', 'Quantity / Basis', 'Amount (INR)']],
    body: rows,
    theme: 'grid',
    headStyles: {
      fillColor: [11, 27, 52],
      textColor: [238, 221, 184],
      fontStyle: 'bold',
      fontSize: 9.5,
      halign: 'left',
    },
    styles: {
      fontSize: 9.5,
      cellPadding: 9,
      textColor: [20, 33, 61],
      lineColor: [226, 214, 194],
      lineWidth: 0.6,
    },
    columnStyles: {
      2: { halign: 'right', fontStyle: 'bold' },
    },
    margin: { left: 44, right: 44 },
  });

  // Summary block
  const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 420;
  const summaryX = pageWidth - 250;
  let y = finalY + 28;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(60, 72, 92);
  doc.text('Subtotal', summaryX, y);
  doc.text(formatINR(booking.subtotal), pageWidth - 44, y, { align: 'right' });

  if (booking.discount_amount > 0) {
    y += 20;
    doc.setTextColor(4, 120, 87);
    doc.text(`Coupon Discount${booking.coupon_code ? ` (${booking.coupon_code})` : ''}`, summaryX, y);
    doc.text(`- ${formatINR(booking.discount_amount)}`, pageWidth - 44, y, { align: 'right' });
  }

  y += 20;
  doc.setTextColor(60, 72, 92);
  doc.text('GST (18%)', summaryX, y);
  doc.text(formatINR(booking.tax_amount), pageWidth - 44, y, { align: 'right' });

  y += 12;
  doc.setDrawColor(201, 164, 92);
  doc.setLineWidth(1.2);
  doc.line(summaryX, y, pageWidth - 44, y);

  y += 22;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(11, 27, 52);
  doc.text('Grand Total', summaryX, y);
  doc.text(formatINR(booking.total_amount), pageWidth - 44, y, { align: 'right' });

  // Payment reference
  if (payment?.razorpay_payment_id) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(92, 103, 125);
    doc.text(`Razorpay Order ID: ${payment.razorpay_order_id}`, 44, finalY + 34);
    doc.text(`Razorpay Payment ID: ${payment.razorpay_payment_id}`, 44, finalY + 50);
    doc.text('Verified securely via HMAC-SHA256 signature.', 44, finalY + 66);
  }

  // Footer note
  doc.setFillColor(247, 243, 236);
  doc.rect(0, 750, pageWidth, 92, 'F');
  doc.setDrawColor(201, 164, 92);
  doc.line(44, 750, pageWidth - 44, 750);
  doc.setFont('times', 'italic');
  doc.setFontSize(11);
  doc.setTextColor(11, 27, 52);
  doc.text('Thank you for trusting EventEase with your milestone celebration.', pageWidth / 2, 782, {
    align: 'center',
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(92, 103, 125);
  doc.text('This is a computer-generated invoice issued by EventEase Hospitality Pvt. Ltd. | GSTIN: 27AABCE4921M1Z5', pageWidth / 2, 804, {
    align: 'center',
  });

  doc.save(`${invoiceNo}.pdf`);
}
