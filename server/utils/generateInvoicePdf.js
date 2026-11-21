const PDFDocument = require('pdfkit');

const BLACK = '#111111';
const YELLOW = '#FFB800';
const MUTED = '#666666';
const PAGE_MARGIN = 42;
const FOOTER_SPACE = 76;

function formatPKR(value) {
  return `Rs. ${Number(value || 0).toLocaleString('en-PK')}`;
}

function drawHeader(doc, continued = false) {
  const { width } = doc.page;
  doc.save();
  doc.rect(0, 0, width, 106).fill(BLACK);
  doc.rect(0, 100, width, 6).fill(YELLOW);
  doc.fillColor(YELLOW).font('Helvetica-Bold').fontSize(21)
    .text('DOOMMOTORS.PK', PAGE_MARGIN, 30, { characterSpacing: 0.6 });
  doc.fillColor('#FFFFFF').font('Helvetica').fontSize(9)
    .text('DOOM MOTORS', PAGE_MARGIN, 61);
  doc.fillColor('#E6E6E6').fontSize(9)
    .text('Sales@doommotors.pk  |  03111-222357', PAGE_MARGIN, 78);
  if (continued) {
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(11)
      .text('INVOICE — CONTINUED', width - 190, 43, { width: 148, align: 'right' });
  }
  doc.restore();
  doc.y = 128;
}

function drawSectionLabel(doc, text, x, y) {
  doc.fillColor(MUTED).font('Helvetica-Bold').fontSize(8)
    .text(text.toUpperCase(), x, y, { characterSpacing: 0.7 });
}

function drawInvoiceDetails(doc, order) {
  const { width } = doc.page;
  const rightX = width / 2 + 15;
  drawSectionLabel(doc, 'Invoice details', PAGE_MARGIN, doc.y);
  drawSectionLabel(doc, 'Customer / shipping address', rightX, doc.y);
  const blockY = doc.y + 14;
  doc.fillColor(BLACK).font('Helvetica-Bold').fontSize(10)
    .text(order.orderNumber || '—', PAGE_MARGIN, blockY, { width: width / 2 - PAGE_MARGIN - 20 });
  doc.font('Helvetica').fontSize(9).fillColor(MUTED)
    .text(`Date: ${new Date(order.createdAt || Date.now()).toLocaleDateString('en-PK', { year: 'numeric', month: 'long', day: 'numeric' })}`, PAGE_MARGIN, blockY + 16)
    .text(`Payment: ${(order.paymentMethod || 'COD').replace('_', ' ')}`, PAGE_MARGIN, blockY + 30)
    .text(`Status: ${order.status || 'Pending'}`, PAGE_MARGIN, blockY + 44);
  doc.fillColor(BLACK).font('Helvetica-Bold').fontSize(10)
    .text(order.customer?.name || 'Customer', rightX, blockY, { width: width / 2 - PAGE_MARGIN - 15 });
  doc.font('Helvetica').fontSize(9).fillColor(MUTED)
    .text(order.customer?.email || '', rightX, blockY + 16, { width: width / 2 - PAGE_MARGIN - 15 })
    .text(order.customer?.phone || '', rightX, blockY + 30, { width: width / 2 - PAGE_MARGIN - 15 })
    .text(`${order.customer?.address || ''}${order.customer?.city ? `, ${order.customer.city}` : ''}`, rightX, blockY + 44, {
      width: width / 2 - PAGE_MARGIN - 15,
    });
  doc.y = blockY + 68;
}

function drawTableHeader(doc) {
  const x = PAGE_MARGIN;
  const width = doc.page.width - PAGE_MARGIN * 2;
  const columns = {
    item: x,
    qty: x + width * 0.57,
    unit: x + width * 0.68,
    total: x + width * 0.84,
  };
  const headerY = doc.y;
  doc.rect(x, headerY, width, 24).fill(BLACK);
  doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8)
    .text('ITEM', columns.item + 8, headerY + 8, { width: width * 0.55 - 8 })
    .text('QTY', columns.qty, headerY + 8, { width: width * 0.1, align: 'center' })
    .text('UNIT PRICE', columns.unit, headerY + 8, { width: width * 0.16, align: 'right' })
    .text('LINE TOTAL', columns.total, headerY + 8, { width: width * 0.16, align: 'right' });
  doc.y = headerY + 24;
  return { columns, width };
}

function drawItems(doc, items) {
  let { columns, width } = drawTableHeader(doc);
  const footerTop = doc.page.height - PAGE_MARGIN - FOOTER_SPACE;
  for (const item of items) {
    const name = String(item.title || 'Product').replace(/\s+/g, ' ').trim();
    const itemText = name.length > 150 ? `${name.slice(0, 147)}...` : name;
    doc.font('Helvetica').fontSize(9);
    const textHeight = doc.heightOfString(itemText, { width: width * 0.55 - 14 });
    const rowHeight = Math.max(29, textHeight + 14);
    if (doc.y + rowHeight > footerTop) {
      doc.addPage();
      drawHeader(doc, true);
      ({ columns, width } = drawTableHeader(doc));
    }

    const rowY = doc.y;
    doc.fillColor(BLACK).font('Helvetica').fontSize(9)
      .text(itemText, columns.item + 8, rowY + 8, { width: width * 0.55 - 14 });
    doc.fillColor(MUTED).fontSize(9)
      .text(String(item.quantity || 0), columns.qty, rowY + 8, { width: width * 0.1, align: 'center' })
      .text(formatPKR(item.price), columns.unit, rowY + 8, { width: width * 0.16, align: 'right' });
    doc.fillColor(BLACK).font('Helvetica-Bold').fontSize(9)
      .text(formatPKR(Number(item.price || 0) * Number(item.quantity || 0)), columns.total, rowY + 8, {
        width: width * 0.16,
        align: 'right',
      });
    doc.moveTo(PAGE_MARGIN, rowY + rowHeight).lineTo(PAGE_MARGIN + width, rowY + rowHeight)
      .lineWidth(0.5).strokeColor('#E5E5E5').stroke();
    doc.y = rowY + rowHeight;
  }
}

function drawTotals(doc, order) {
  const width = doc.page.width - PAGE_MARGIN * 2;
  const totalsHeight = 91;
  const footerTop = doc.page.height - PAGE_MARGIN - FOOTER_SPACE;
  if (doc.y + totalsHeight > footerTop) {
    doc.addPage();
    drawHeader(doc, true);
  }

  const x = PAGE_MARGIN + width * 0.48;
  const valueX = PAGE_MARGIN + width * 0.71;
  let y = doc.y + 13;
  doc.font('Helvetica').fontSize(9).fillColor(MUTED)
    .text('Subtotal', x, y, { width: width * 0.22 })
    .text(formatPKR(order.subtotal), valueX, y, { width: width * 0.29, align: 'right' });
  y += 18;
  doc.text('Shipping fee', x, y, { width: width * 0.22 })
    .text(formatPKR(order.shippingFee), valueX, y, { width: width * 0.29, align: 'right' });
  y += 13;
  doc.moveTo(x, y).lineTo(PAGE_MARGIN + width, y).lineWidth(1).strokeColor('#CCCCCC').stroke();
  y += 10;
  doc.fillColor(BLACK).font('Helvetica-Bold').fontSize(11)
    .text('Grand Total (PKR)', x, y, { width: width * 0.4 })
    .text(formatPKR(order.totalAmount), valueX, y, { width: width * 0.29, align: 'right' });
  doc.y = y + 25;
}

function drawFooter(doc) {
  const { width, height } = doc.page;
  const y = height - 52;
  doc.moveTo(PAGE_MARGIN, y - 10).lineTo(width - PAGE_MARGIN, y - 10)
    .lineWidth(0.5).strokeColor('#E1E1E1').stroke();
  doc.fillColor(MUTED).font('Helvetica').fontSize(8)
    .text('Thank you for choosing DOOM MOTORS.', PAGE_MARGIN, y, { width: width - PAGE_MARGIN * 2, align: 'center' })
    .text('Items may be returned within 7 days, subject to our return policy.', PAGE_MARGIN, y + 13, {
      width: width - PAGE_MARGIN * 2,
      align: 'center',
    });
}

function generateInvoicePdf(order) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margins: { top: PAGE_MARGIN, right: PAGE_MARGIN, bottom: PAGE_MARGIN, left: PAGE_MARGIN } });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.once('error', reject);
    doc.once('end', () => resolve(Buffer.concat(chunks)));

    drawHeader(doc);
    doc.fillColor(BLACK).font('Helvetica-Bold').fontSize(18).text('TAX INVOICE', PAGE_MARGIN, doc.y);
    doc.y += 14;
    drawInvoiceDetails(doc, order);
    drawItems(doc, order.items || []);
    drawTotals(doc, order);
    drawFooter(doc);
    doc.end();
  });
}

module.exports = generateInvoicePdf;
