/*
 * WORKNELY V7.21.6.13.3.2.2.1.5.8
 * Premium Report Unicode Migration
 * Local jsPDF 4.2.1
 * Noto Sans Regular & Bold
 * Unicode PDF Export
 * Privacy-first local processing
 */

(() => {
  'use strict';

  const el = id => document.getElementById(id);
  const button = el('printPdf');

  if (!button) return;

  const C = {
    purple: [91, 37, 245],
    dark: [36, 24, 72],
    muted: [95, 91, 115],
    light: [246, 243, 255],
    white: [255, 255, 255],
    border: [224, 218, 242]
  };

  const VERSION = '4.2.1';

  const base = new URL(
    './assets/pdf-export/',
    document.baseURI
  );

  const plain = value =>
    String(value ?? '').normalize('NFC');

  const status = message => {
    if (el('exportMessage')) {
      el('exportMessage').textContent = message;
    }
  };

  let libraryPromise;
  let fontPromise;
  let busy = false;

  // LOCAL PDF LIBRARY

  function loadLibrary() {
    if (window.jspdf?.jsPDF) {
      return window.jspdf.jsPDF.version === VERSION
        ? Promise.resolve(window.jspdf.jsPDF)
        : Promise.reject(
            new Error('Unexpected jsPDF version')
          );
    }

    if (!libraryPromise) {
      libraryPromise = new Promise(
        (resolve, reject) => {
          const script =
            document.createElement('script');

          const finish = ok => {
            clearTimeout(timer);

            script.onload = null;
            script.onerror = null;

            if (
              ok &&
              window.jspdf?.jsPDF?.version === VERSION
            ) {
              resolve(window.jspdf.jsPDF);
            } else {
              script.remove();

              reject(
                new Error('PDF library unavailable')
              );
            }
          };

          const timer = setTimeout(
            () => finish(false),
            15000
          );

          script.src = new URL(
            'jspdf/4.2.1/jspdf.umd.min.js',
            base
          ).href;

          script.referrerPolicy = 'no-referrer';

          script.onload = () => finish(true);
          script.onerror = () => finish(false);

          document.head.appendChild(script);
        }
      ).catch(error => {
        libraryPromise = null;
        throw error;
      });
    }

    return libraryPromise;
  }

  // LOCAL UNICODE FONT LOADING

  async function fetchFont(name) {
    const controller = new AbortController();

    const timer = setTimeout(
      () => controller.abort(),
      15000
    );

    try {
      const response = await fetch(
        new URL(
          'fonts/noto-sans/' + name,
          base
        ),
        {
          mode: 'same-origin',
          credentials: 'omit',
          redirect: 'error',
          referrerPolicy: 'no-referrer',
          signal: controller.signal
        }
      );

      if (!response.ok) {
        throw new Error('Font unavailable');
      }

      const buffer = await response.arrayBuffer();

      if (
        buffer.byteLength < 1000 ||
        buffer.byteLength > 10485760 ||
        new DataView(buffer).getUint32(0) !==
          0x00010000
      ) {
        throw new Error('Invalid font');
      }

      const bytes = new Uint8Array(buffer);

      let binary = '';

      for (
        let i = 0;
        i < bytes.length;
        i += 8192
      ) {
        binary += String.fromCharCode(
          ...bytes.subarray(i, i + 8192)
        );
      }

      return btoa(binary);

    } finally {
      clearTimeout(timer);
    }
  }

  function loadFonts() {
    if (!fontPromise) {
      fontPromise = Promise.all(
        [
          'NotoSans-Regular.ttf',
          'NotoSans-Bold.ttf'
        ].map(fetchFont)
      ).catch(error => {
        fontPromise = null;
        throw error;
      });
    }

    return fontPromise;
  }

  // READ COMPATIBILITY ANALYSIS

  function readResult() {
    const results = el('results');

    if (
      !results ||
      results.classList.contains('hidden')
    ) {
      return null;
    }

    const score = parseInt(
      el('score')?.textContent || '',
      10
    );

    const ats = parseInt(
      el('atsScore')?.textContent || '',
      10
    );

    if (
      !Number.isFinite(score) ||
      !Number.isFinite(ats)
    ) {
      return null;
    }

    const chips = id => [
      ...(el(id)?.querySelectorAll('.chip') || [])
    ]
      .map(item => item.textContent.trim())
      .filter(Boolean);

    const findings = [
      ...(el('structureFindings')?.children || [])
    ].map(item => ({
      label: item.textContent
        .trim()
        .replace(/^[✓○+\-]\s*/, '')
        .split(/\s+[—-]\s+/)[0]
        .trim(),

      found: item.classList.contains('found')
    }));

    const rec = [
      ...(el('recommendations')
        ?.querySelectorAll('li') || [])
    ]
      .map(item => item.textContent.trim())
      .filter(Boolean);

    const words = parseInt(
      el('wordCount')?.textContent || '',
      10
    );

    return {
      score: Math.max(0, Math.min(100, score)),
      ats: Math.max(0, Math.min(100, ats)),
      words: Number.isFinite(words) ? words : 0,
      matched: chips('matched'),
      missing: chips('missing'),
      findings,
      rec
    };
  }

  // PROFESSIONAL UNICODE PDF ENGINE

  async function makePdf(data) {
    const [JsPDF, fonts] = await Promise.all([
      loadLibrary(),
      loadFonts()
    ]);

    const pdf = new JsPDF({
      orientation: 'portrait',
      unit: 'pt',
      format: 'a4',
      compress: true,
      putOnlyUsedFonts: true
    });

    // REGISTER NOTO SANS

    ['Regular', 'Bold'].forEach(
      (weight, i) => {
        const name =
          'NotoSans-' + weight + '.ttf';

        pdf.addFileToVFS(
          name,
          fonts[i]
        );

        pdf.addFont(
          name,
          'WorknelySans',
          i ? 'bold' : 'normal'
        );
      }
    );

    const registered =
      pdf.getFontList().WorknelySans;

    if (
      !registered?.includes('normal') ||
      !registered.includes('bold')
    ) {
      throw new Error(
        'Font registration failed'
      );
    }

    // DOCUMENT METADATA

    pdf.setProperties({
      title: 'Worknely Career Compatibility Report',
      author: 'Worknely',
      creator: 'Worknely',
      subject: 'Career compatibility analysis'
    });

    const W =
      pdf.internal.pageSize.getWidth();

    const H =
      pdf.internal.pageSize.getHeight();

    const left = 44;
    const right = W - 44;

    let y = 112;

    // DRAWING UTILITIES

    function text(
      x,
      baseline,
      value,
      size = 10,
      color = C.dark,
      bold = false
    ) {
      pdf.setFont(
        'WorknelySans',
        bold ? 'bold' : 'normal'
      );

      pdf.setFontSize(size);
      pdf.setTextColor(...color);

      pdf.text(
        plain(value),
        x,
        baseline
      );
    }

    function rect(
      x,
      top,
      width,
      height,
      color
    ) {
      pdf.setFillColor(...color);

      pdf.rect(
        x,
        top,
        width,
        height,
        'F'
      );
    }

    function line(x1, yy, x2) {
      pdf.setDrawColor(...C.border);
      pdf.setLineWidth(0.8);

      pdf.line(
        x1,
        yy,
        x2,
        yy
      );
    }

    // PREMIUM BRAND HEADER

    function header() {
      rect(
        0,
        0,
        W,
        30,
        C.purple
      );

      rect(
        left,
        41,
        32,
        32,
        C.purple
      );

      text(
        53,
        64,
        'W',
        17,
        C.white,
        true
      );

      text(
        88,
        57,
        'WORKNELY',
        17,
        C.dark,
        true
      );

      text(
        89,
        72,
        'PEOPLE TECHNOLOGY',
        8,
        C.muted
      );

      line(left, 87, right);
    }

    // AUTOMATIC PAGINATION

    function newPage() {
      pdf.addPage();

      y = 112;

      header();
    }

    function ensure(height) {
      if (y + height > H - 78) {
        newPage();
      }
    }

    // UNICODE TEXT WRAPPING

    function paragraph(
      value,
      indent = left,
      size = 10,
      color = C.dark
    ) {
      pdf.setFont(
        'WorknelySans',
        'normal'
      );

      pdf.setFontSize(size);

      const lines = pdf.splitTextToSize(
        plain(value),
        right - indent
      );

      for (const item of lines) {
        ensure(17);

        text(
          indent,
          y,
          item,
          size,
          color
        );

        y += 16;
      }

      y += 5;
    }

    function heading(value) {
      ensure(62);

      y += 17;

      text(
        left,
        y,
        value,
        12,
        C.purple,
        true
      );

      y += 11;

      line(left, y, right);

      y += 19;
    }

    // REPORT HEADER

    header();

    text(
      left,
      y,
      'CAREER COMPATIBILITY REPORT',
      19,
      C.dark,
      true
    );

    y += 21;

    text(
      left,
      y,
      'Private, rule-based browser analysis',
      10,
      C.muted
    );

    y += 30;

    // SCORE DASHBOARD

    ensure(120);

    rect(
      left,
      y - 8,
      right - left,
      104,
      C.light
    );

    text(
      61,
      y + 23,
      'RECOGNIZED SKILL COVERAGE',
      9,
      C.muted,
      true
    );

    text(
      61,
      y + 72,
      `${data.score}%`,
      34,
      C.purple,
      true
    );

    text(
      315,
      y + 23,
      'ESTIMATED READINESS',
      9,
      C.muted,
      true
    );

    text(
      315,
      y + 69,
      `${data.ats}/100`,
      27,
      C.dark,
      true
    );

    y += 122;

    paragraph(
      'Estimated readiness is a heuristic, not an official ATS score or hiring prediction.',
      left,
      9,
      C.muted
    );

    paragraph(
      `Resume length: ${data.words} words`,
      left,
      10,
      C.muted
    );

    // MATCHED SKILLS

    heading('MATCHED SKILLS');

    for (
      const skill of (
        data.matched.length
          ? data.matched
          : ['None identified']
      )
    ) {
      paragraph(
        `+  ${skill}`,
        55
      );
    }

    // MISSING SKILLS

    heading('SKILLS TO REVIEW');

    for (
      const skill of (
        data.missing.length
          ? data.missing
          : ['No missing recognized skills']
      )
    ) {
      paragraph(
        `-  ${skill}`,
        55
      );
    }

    // CV STRUCTURE REVIEW

    heading('CV STRUCTURE REVIEW');

    for (const item of data.findings) {
      paragraph(
        `${item.found ? '+' : '-'}  ` +
        `${item.label}: ` +
        `${
          item.found
            ? 'Heading detected'
            : 'Heading not clearly identified'
        }`,
        55
      );
    }

    // PERSONALIZED RECOMMENDATIONS

    heading(
      'PERSONALIZED RECOMMENDATIONS'
    );

    data.rec.forEach(
      (recommendation, i) => {
        paragraph(
          `${i + 1}. ${recommendation}`,
          55
        );
      }
    );

    // REPORT DISCLAIMER

    ensure(65);

    y += 8;

    line(left, y, right);

    y += 22;

    paragraph(
      'This report uses a limited skills dictionary. It cannot assess actual proficiency, suitability or recruitment outcomes. Verify every claim manually.',
      left,
      9,
      C.muted
    );

    // PROFESSIONAL PAGE FOOTERS

    const total = pdf.getNumberOfPages();

    for (
      let i = 1;
      i <= total;
      i++
    ) {
      pdf.setPage(i);

      line(
        left,
        H - 53,
        right
      );

      text(
        left,
        H - 35,
        'WORKNELY  |  PEOPLE TECHNOLOGY',
        8,
        C.muted
      );

      text(
        W - 128,
        H - 35,
        `PAGE ${i} / ${total}`,
        8,
        C.muted
      );
    }

    // PDF OUTPUT VALIDATION

    const blob = pdf.output('blob');

    if (
      !blob ||
      blob.size < 100 ||
      await blob.slice(0, 5).text() !== '%PDF-'
    ) {
      throw new Error(
        'Invalid PDF output'
      );
    }

    return blob;
  }

  // IOS SHARE AND DOWNLOAD

  async function deliver(
    blob,
    filename
  ) {
    const file = new File(
      [blob],
      filename,
      {
        type: 'application/pdf'
      }
    );

    if (
      navigator.share &&
      navigator.canShare?.({
        files: [file]
      })
    ) {
      try {
        await navigator.share({
          files: [file]
        });

        return 'shared';

      } catch (error) {
        if (error.name === 'AbortError') {
          return 'cancelled';
        }
      }
    }

    const url = URL.createObjectURL(blob);

    const anchor =
      document.createElement('a');

    anchor.href = url;
    anchor.download = filename;

    document.body.appendChild(anchor);

    try {
      anchor.click();

    } finally {
      anchor.remove();

      setTimeout(
        () => URL.revokeObjectURL(url),
        60000
      );
    }

    return 'downloaded';
  }

  // PREMIUM PDF EXPORT ROUTING

  button.addEventListener(
    'click',
    async event => {
      event.stopImmediatePropagation();
      event.preventDefault();

      if (busy) return;

      const data = readResult();

      if (!data) {
        status(
          'Run a compatibility analysis before exporting the premium PDF.'
        );

        return;
      }

      busy = true;
      button.disabled = true;

      status('Preparing premium PDF...');

      try {
        const blob = await makePdf(data);

        const result = await deliver(
          blob,
          'worknely-premium-compatibility-report.pdf'
        );

        status(
          result === 'shared'
            ? 'Premium PDF prepared. Save it from the iPhone share menu.'
            : result === 'downloaded'
              ? 'Premium PDF download started. Check your browser downloads.'
              : 'PDF sharing cancelled. You can try again.'
        );

        // SUCCESS CELEBRATION EVENT

        if (
          result === 'shared' ||
          result === 'downloaded'
        ) {
          document.dispatchEvent(
            new CustomEvent(
              'worknely:success',
              {
                detail: {
                  type: 'pdf'
                }
              }
            )
          );
        }

      } catch (error) {
        console.error(
          'Worknely premium PDF error:',
          error?.name || 'Error'
        );

        status(
          'Premium PDF export failed. Please retry in Safari.'
        );

      } finally {
        busy = false;
        button.disabled = false;
      }
    },
    true
  );

})();
