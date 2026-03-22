const PDFDocument = require("pdfkit");

function safeName(s) {
  return String(s || "document")
    .replace(/[^a-z0-9-_]+/gi, "_")
    .slice(0, 80);
}

function addHeader(doc, title, generatedAt) {
  // Branding header
  doc.fillColor('#2563EB').fontSize(24).font('Helvetica-Bold').text('SECUREVOTE', 48, 30);
  doc.fillColor('#000').fontSize(14).font('Helvetica').text(title, 48, 60, { width: 500, align: 'center' });
  doc.fontSize(10).fillColor('#666').text(`Generated: ${generatedAt}`, { align: 'right' });
  doc.moveDown(1.5);
}

function addFooter(doc, pageNumber, totalPages, state) {
  const myY = doc.y;
  doc.pageMargins = { top: 72, bottom: 72, left: 72, right: 72 };
  doc.fillColor('#2563EB').fontSize(12).font('Helvetica-Bold').text(`State: ${state}`, 48, doc.page.height - 40);
  doc.fillColor('#666').fontSize(10).text(`Page ${pageNumber} of ${totalPages} | SecureVote Election System`, 48, doc.page.height - 25, { width: 500 });
  doc.y = myY;
}

function streamElectionResults(res, filenameBase, { title, state, totalVotes, candidates, generatedAt }) {
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${safeName(filenameBase)}.pdf"`);

  const doc = new PDFDocument({ margin: 48 });
  doc.pipe(res);

  addHeader(doc, `Election Results - ${title}`, generatedAt);
  doc.fontSize(12).fillColor('#2563EB').text('Election: ' + title, { underline: true });
  doc.fillColor('#000').text(`State: ${state} | Total Votes: ${totalVotes.toLocaleString()}`, { continued: true });
  doc.moveDown(0.8);

  // Results table
  doc.fontSize(11).font('Helvetica-Bold').text('Candidate Results', { underline: true });
  doc.moveDown(0.3);
  const tableTop = doc.y;
  doc.fontSize(9).font('Helvetica-Bold')
    .text('Rank', 55, tableTop + 10)
    .text('Candidate', 85, tableTop + 10)
    .text('Party', 250, tableTop + 10)
    .text('Votes', 400, tableTop + 10)
    .text('% Share', 470, tableTop + 10);
  doc.rect(50, tableTop + 5, 510, 20).stroke('#ddd');

  candidates.slice(0, 20).forEach((c, i) => {
    const y = tableTop + 30 + (i * 18);
    const share = totalVotes > 0 ? ((c.voteCount / totalVotes) * 100).toFixed(1) : "0.0";
    doc.fontSize(9).font('Helvetica')
      .fillColor('#2563EB').text((i+1).toString(), 55, y)
      .fillColor('#000')
      .text(c.candidateName.slice(0,25), 85, y, { width: 160, height: 18 })
      .text(c.partyName.slice(0,25), 250, y, { width: 145, height: 18 })
      .text(c.voteCount.toLocaleString(), 400, y)
      .text(share + '%', 470, y);
    doc.rect(50, y - 3, 510, 20).stroke('#f0f0f0');
  });
  doc.moveDown(1);
  if (candidates.length > 20) doc.text(`... and ${candidates.length - 20} more`, { italics: true });

  doc.end();
}

function streamStateSummary(res, filenameBase, { sections, generatedAt }) {
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${safeName(filenameBase)}.pdf"`);
  const doc = new PDFDocument({ margin: 48 });
  doc.pipe(res);

  addHeader(doc, 'State Election Summary Report', generatedAt);

  sections.forEach((sec, secIdx) => {
    if (secIdx > 0) doc.addPage();
    doc.fontSize(16).fillColor('#2563EB').font('Helvetica-Bold').text(sec.state.toUpperCase(), { underline: true });
    doc.fillColor('#000').moveDown(0.5);

    sec.elections.forEach((e, eIdx) => {
      if (eIdx > 0) doc.moveDown(0.8);
      doc.fontSize(12).text(e.title, { underline: true });
      doc.fontSize(10).text(`Total votes: ${e.totalVotes.toLocaleString()}`);
      doc.moveDown(0.3);

      // Mini table for candidates
      const tableTop = doc.y;
      doc.fontSize(8).font('Helvetica-Bold')
        .text('Rank', 55, tableTop + 8)
        .text('Candidate', 85, tableTop + 8)
        .text('Party', 220, tableTop + 8)
        .text('Votes', 350, tableTop + 8)
        .text('%', 420, tableTop + 8);
      doc.rect(50, tableTop + 3, 460, 16).stroke('#ddd');

      e.candidates.slice(0, 12).forEach((c, i) => {
        const y = tableTop + 22 + (i * 14);
        const share = e.totalVotes > 0 ? ((c.voteCount / e.totalVotes) * 100).toFixed(1) : "0.0";
        doc.fontSize(8).font('Helvetica')
          .fillColor('#2563EB').text((i+1).toString(), 55, y)
          .fillColor('#000')
          .text(c.candidateName.slice(0,20), 85, y)
          .text(c.partyName.slice(0,18), 220, y)
          .text(c.voteCount.toLocaleString(), 350, y)
          .text(share + '%', 420, y);
        doc.rect(50, y - 2, 460, 15).stroke('#f5f5f5');
      });
      if (e.candidates.length > 12) doc.fontSize(9).text(`... +${e.candidates.length - 12}`, { italics: true });
    });
  });

  doc.end();
}

function streamVoteReceipt(res, filenameBase, payload) {
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${safeName(filenameBase)}.pdf"`);
  const doc = new PDFDocument({ margin: 48 });
  doc.pipe(res);

  addHeader(doc, 'Official Voting Receipt', new Date().toLocaleString());

  // Details table
  const tableTop = doc.y;
  doc.fontSize(10).font('Helvetica-Bold').text('Receipt Details', { underline: true });
  doc.moveDown(0.3);
  doc.fontSize(9).font('Helvetica-Bold')
    .text('Receipt ID', 60, doc.y + 8)
    .text(payload.receiptId, 180, doc.y + 8)
    .text('Election', 60, doc.y + 25)
    .text(payload.electionName, 180, doc.y + 25)
    .text('State', 60, doc.y + 42)
    .text(payload.state || '—', 180, doc.y + 42)
    .text('Voter ID', 60, doc.y + 59)
    .text(payload.voterId || '—', 180, doc.y + 59)
    .text('Candidate', 60, doc.y + 76)
    .text(payload.candidateName, 180, doc.y + 76)
    .text('Party', 60, doc.y + 93)
    .text(payload.partyName, 180, doc.y + 93)
    .text('Timestamp', 60, doc.y + 110)
    .text(payload.date, 180, doc.y + 110)
    .text('Status', 60, doc.y + 127)
    .text(payload.status, 180, doc.y + 127);
  doc.rect(55, doc.y + 3, 450, 135).stroke('#2563EB').lineWidth(1.5);
  doc.lineWidth(1).rect(175, doc.y + 3, 1, 135).stroke('#eee');

  doc.moveDown(2.5);
  doc.fontSize(9).fillColor("#666").text("This is your official, tamper-proof record of vote submission. Securely retain for verification.", { align: 'center', width: 500 });

  doc.end();
}

module.exports = { streamElectionResults, streamStateSummary, streamVoteReceipt, safeName };
