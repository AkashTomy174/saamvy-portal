// Sales report as a PDF, made in the browser with jsPDF.
// The Django API can also return the same report from /api/admin/sales/report.pdf.
import { day, stamp } from './format.js'

const NAVY = [7, 26, 61]
const GOLD = [233, 173, 69]
const INK = [11, 29, 63]
const GREY = [96, 108, 128]

// jsPDF's built-in fonts have no ₹ sign, so amounts print as "Rs".
const rs = (n) => 'Rs ' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n || 0))
const kgs = (n) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n || 0))

export async function salesPdf({ title, scope, from, to, rows, totals, columns, sample, commissionLabel }) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: columns.length > 6 ? 'landscape' : 'portrait' })
  const W = doc.internal.pageSize.getWidth()

  doc.setFillColor(...NAVY)
  doc.rect(0, 0, W, 86, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('times', 'bold')
  doc.setFontSize(22)
  doc.text('SAAMVY', 40, 44)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.text('MARINE EXPORT INTERNATIONAL LLP', 40, 58)
  doc.setFontSize(9)
  doc.text('Ernakulam, Kerala, India', 40, 70)
  doc.setFontSize(13)
  doc.setFont('helvetica', 'bold')
  doc.text(title, W - 40, 44, { align: 'right' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(`${day(from)} to ${day(to)}`, W - 40, 60, { align: 'right' })
  doc.setDrawColor(...GOLD)
  doc.setLineWidth(2)
  doc.line(0, 86, W, 86)

  doc.setTextColor(...GREY)
  doc.setFontSize(9)
  doc.text(scope, 40, 110)
  doc.text(`Generated ${stamp(new Date().toISOString())}`, W - 40, 110, { align: 'right' })

  const tiles = [
    ['Sales value', rs(totals.amount)],
    ['Quantity', kgs(totals.qtyKg) + ' kg'],
    ['Entries', String(totals.count)],
    ['Average rate', rs(totals.avgRate) + ' / kg'],
  ]
  if (commissionLabel) tiles.push([commissionLabel, rs(totals.commission)])
  const tw = (W - 80 - (tiles.length - 1) * 12) / tiles.length
  tiles.forEach(([label, value], i) => {
    const x = 40 + i * (tw + 12)
    doc.setFillColor(240, 245, 249)
    doc.rect(x, 124, tw, 52, 'F')
    doc.setTextColor(...GREY)
    doc.setFontSize(8)
    doc.text(label.toUpperCase(), x + 10, 140)
    doc.setTextColor(...INK)
    doc.setFontSize(13)
    doc.setFont('helvetica', 'bold')
    doc.text(value, x + 10, 162)
    doc.setFont('helvetica', 'normal')
  })

  const fmt = { date: (r) => day(r.date), qty: (r) => kgs(r.qtyKg), rate: (r) => rs(r.ratePerKg), amount: (r) => rs(r.amount) }
  const cell = (c, r) => (fmt[c.key] ? fmt[c.key](r) : String(r[c.key] ?? ''))
  autoTable(doc, {
    startY: 194,
    head: [columns.map((c) => c.label)],
    body: rows.map((r) => columns.map((c) => cell(c, r))),
    foot: [columns.map((c, i) => (i === 0 ? 'Total' : c.key === 'qty' ? kgs(totals.qtyKg) : c.key === 'amount' ? rs(totals.amount) : ''))],
    styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 5, textColor: INK, lineColor: [222, 229, 238], lineWidth: 0.5 },
    headStyles: { fillColor: NAVY, textColor: 255, fontStyle: 'bold' },
    footStyles: { fillColor: [253, 240, 210], textColor: INK, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: Object.fromEntries(columns.map((c, i) => [i, c.num ? { halign: 'right' } : {}])),
    margin: { left: 40, right: 40, bottom: 48 },
    didDrawPage: () => {
      const H = doc.internal.pageSize.getHeight()
      doc.setFontSize(8)
      doc.setTextColor(...GREY)
      doc.text(sample ? 'Sample data for the demo, not real sales.' : 'Saamvy Marine Export International LLP', 40, H - 24)
      doc.text(`Page ${doc.internal.getNumberOfPages()}`, W - 40, H - 24, { align: 'right' })
    },
  })
  return doc.output('blob')
}
