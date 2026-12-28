import PDFDocument from 'pdfkit';
import type { EnrollmentWelcomePayload } from './whatsapp.service.js';

export async function generatePaymentReceiptPdf(
  enrollment: EnrollmentWelcomePayload,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const receiptNo = `CI-${enrollment.id.slice(-6).toUpperCase()}`;
    const courseTitle =
      enrollment.course?.title || 'College Info Counseling Program';
    const amountText =
      typeof enrollment.amountPaidInr === 'number' &&
      enrollment.amountPaidInr > 0
        ? `INR ${enrollment.amountPaidInr.toLocaleString('en-IN')}.00`
        : 'Verified';
    const paymentRef = enrollment.utrNumber || enrollment.id;
    const paidDate = (
      enrollment.createdAt ? new Date(enrollment.createdAt) : new Date()
    ).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    // Header Banner
    doc.rect(0, 0, doc.page.width, 118).fill('#0f172a');
    doc
      .fillColor('#38bdf8')
      .font('Helvetica-Bold')
      .fontSize(22)
      .text('COLLEGE INFO', 48, 34);
    doc
      .fillColor('#cbd5e1')
      .font('Helvetica')
      .fontSize(10.5)
      .text('Engineering Admissions & 9-Board Rank Counseling', 48, 62);
    doc
      .fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(14)
      .text('OFFICIAL PAYMENT RECEIPT', 330, 42, { align: 'right', width: 217 });
    doc
      .fillColor('#34d399')
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .text('STATUS: VERIFIED', 330, 64, { align: 'right', width: 217 });

    // Meta row
    let y = 148;
    doc
      .fillColor('#64748b')
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text('RECEIPT NUMBER', 48, y)
      .text('DATE & TIME (IST)', 320, y);

    y += 16;
    doc
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(receiptNo, 48, y)
      .font('Helvetica')
      .text(paidDate, 320, y);

    y += 32;
    doc
      .moveTo(48, y)
      .lineTo(doc.page.width - 48, y)
      .strokeColor('#e2e8f0')
      .lineWidth(1)
      .stroke();

    // Student Details
    y += 22;
    doc
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .fontSize(12.5)
      .text('Student Details', 48, y);

    y += 22;
    const rows: Array<[string, string]> = [
      ['Student Name', enrollment.studentName],
      ['Phone Number', enrollment.phone],
      ['Email Address', enrollment.email || 'Provided at checkout'],
      [
        'Exam Rank / Category',
        enrollment.examRank
          ? `${enrollment.examRank}${enrollment.category ? ` (${enrollment.category})` : ''}`
          : enrollment.category || 'General',
      ],
    ];

    for (const [label, value] of rows) {
      doc
        .fillColor('#64748b')
        .font('Helvetica')
        .fontSize(10.5)
        .text(label, 48, y, { width: 160 });
      doc
        .fillColor('#0f172a')
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .text(value, 220, y, { width: 320 });
      y += 22;
    }

    // Program & Payment Box
    y += 14;
    doc
      .roundedRect(48, y, doc.page.width - 96, 128, 8)
      .fillAndStroke('#f8fafc', '#cbd5e1');

    let boxY = y + 18;
    doc
      .fillColor('#475569')
      .font('Helvetica-Bold')
      .fontSize(10)
      .text('ENROLLED PROGRAM', 68, boxY);
    doc
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .fontSize(13)
      .text(courseTitle, 68, boxY + 16, { width: 460 });

    boxY += 50;
    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(10)
      .text('Payment Reference ID:', 68, boxY)
      .font('Helvetica-Bold')
      .fillColor('#0f172a')
      .text(paymentRef, 200, boxY);

    boxY += 24;
    doc
      .fillColor('#475569')
      .font('Helvetica-Bold')
      .fontSize(11)
      .text('Total Amount Paid:', 68, boxY)
      .fillColor('#059669')
      .font('Helvetica-Bold')
      .fontSize(14)
      .text(amountText, 200, boxY - 2);

    // Next steps
    y += 160;
    doc
      .fillColor('#0f172a')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text('What Happens Next?', 48, y);

    y += 20;
    doc
      .fillColor('#334155')
      .font('Helvetica')
      .fontSize(10.5)
      .text(
        '1. Our senior counseling team will connect with you shortly to plan your choice filling and admission strategy.',
        48,
        y,
        { width: doc.page.width - 96 },
      );
    y += 28;
    doc.text(
      '2. Your 24/7 WhatsApp AI Counseling Mentor is active on this number — reply anytime with your Rank, Category & Home State for instant 9-board cutoff predictions.',
      48,
      y,
      { width: doc.page.width - 96 },
    );

    // Footer
    const footerY = doc.page.height - 76;
    doc
      .moveTo(48, footerY)
      .lineTo(doc.page.width - 48, footerY)
      .strokeColor('#e2e8f0')
      .stroke();
    doc
      .fillColor('#64748b')
      .font('Helvetica')
      .fontSize(9)
      .text(
        'College Info • https://collegeinfo.dpdns.org • This is a computer-generated official receipt and does not require a physical signature.',
        48,
        footerY + 14,
        { align: 'center', width: doc.page.width - 96 },
      );

    doc.end();
  });
}
