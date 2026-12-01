
'use strict';

// WORKNELY V7.5 FOUNDATION
// Security mitigation V7.21.6.11.2 - CVE-2024-4367
// V7.21.6.12.6.1 - Secure Local Library Runtime Migration
// Career analysis, resume builder and PDF exports.
// Browser-based, rule-based processing.
// Success Celebration integration.

const $ = id => document.getElementById(id);

const dictionary = {
  'Excel': ['excel','microsoft excel','spreadsheets'],
  'Communication': ['communication','communicating','verbal communication','written communication'],
  'Customer Service': ['customer service','customer support','client support','customer inquiries'],
  'Data Analysis': ['data analysis','data analytics','analyzing data','analyse data'],
  'Teamwork': ['teamwork','team collaboration','collaborative work','working in a team'],
  'Problem Solving': ['problem solving','problem-solving','troubleshooting','resolve problems','solving problems'],
  'SQL': ['sql','structured query language'],
  'Python': ['python'],
  'JavaScript': ['javascript','js'],
  'HTML': ['html'],
  'CSS': ['css'],
  'Project Management': ['project management','managing projects'],
  'Leadership': ['leadership','team lead','leading teams'],
  'SEO': ['seo','search engine optimization'],
  'Marketing': ['marketing','digital marketing'],
  'Sales': ['sales','selling'],
  'Microsoft Word': ['microsoft word','ms word'],
  'Power BI': ['power bi','powerbi'],
  'Tableau': ['tableau'],
  'Git': ['git','github'],
  'CRM': ['crm','salesforce','hubspot'],
  'Administrative Support': ['administrative support','administrative tasks','office administration'],
  'Time Management': ['time management','prioritization','prioritisation'],
  'Attention to Detail': ['attention to detail','detail oriented','detail-oriented'],
  'Adaptability': ['adaptability','adaptable','flexibility'],
  'Research': ['research','market research'],
  'Writing': ['writing','copywriting','content writing'],
  'Design': ['graphic design','visual design','figma','canva'],
  'Healthcare': ['healthcare','patient care','nursing'],
  'Languages': ['multilingual','foreign languages','bilingual']
};

function celebrateWorknely(type) {
  document.dispatchEvent(
    new CustomEvent('worknely:success', {
      detail: { type }
    })
  );
}

function normalize(s) {
  return s.toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[‐‑–—]/g, '-');
}

function hasPhrase(text, phrase) {
  const escaped = normalize(phrase)
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  return new RegExp(
    '(^|[^a-z0-9])' + escaped + '(?=$|[^a-z0-9])',
    'i'
  ).test(text);
}

function findSkills(text) {
  const clean = normalize(text);

  return Object.entries(dictionary)
    .filter(([, terms]) =>
      terms.some(term => hasPhrase(clean, term))
    )
    .map(([name]) => name);
}

function countWords(s) {
  return s.trim() ? s.trim().split(/\s+/).length : 0;
}

function updateCounts() {
  $('resumeWords').textContent =
    countWords($('resume').value) + ' words';

  $('jobWords').textContent =
    countWords($('job').value) + ' words';
}

function renderChips(id, values, missing = false) {
  const node = $(id);
  node.replaceChildren();

  if (!values.length) {
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = missing
      ? 'No missing recognized skills.'
      : 'No recognized matching skills.';
    node.append(p);
    return;
  }

  values.forEach(value => {
    const chip = document.createElement('span');
    chip.className = 'chip' + (missing ? ' miss' : '');
    chip.textContent = value;
    node.append(chip);
  });
}

let report = '';
let lastResult = null;

const sectionPatterns = {
  'Professional summary':
    /^(?:professional\s+summary|summary|profile|about me|objective)\s*:?\s*$/im,

  'Experience':
    /^(?:work\s+experience|professional\s+experience|experience|employment|work history)\s*:?\s*$/im,

  'Education':
    /^(?:education|academic background|qualifications)\s*:?\s*$/im,

  'Skills':
    /^(?:skills|key skills|technical skills|core competencies|competencies)\s*:?\s*$/im
};

function reviewStructure(resume) {
  const area = $('structureFindings');
  area.replaceChildren();

  const findings = [];

  Object.entries(sectionPatterns).forEach(([label, pattern]) => {
    const found = pattern.test(resume);
    findings.push({ label, found });

    const item = document.createElement('div');
    item.className =
      'structure-item ' + (found ? 'found' : 'review');

    item.textContent =
      (found ? '✓ ' : '○ ') +
      label +
      (found
        ? ' — heading detected'
        : ' — heading not clearly identified');

    area.append(item);
  });

  return findings;
}

// Existing readiness formula, unchanged.
function updateATS(resume, keywordScore, findings) {
  const structure = Math.round(
    findings.filter(f => f.found).length /
    findings.length * 100
  );

  const evidence =
    /(?:\b\d+(?:[.,]\d+)?%|\b\d+\s+(?:clients|projects|customers|reports|cases|years)\b|increased|reduced|improved|delivered|managed)/i
      .test(resume) ? 100 : 30;

  const ats = Math.round(
    keywordScore * .55 +
    structure * .30 +
    evidence * .15
  );

  $('atsScore').textContent = ats + '/100';

  const box = $('atsFactors');
  box.replaceChildren();

  const factors = [
    ['Job skill coverage', keywordScore],
    ['Section headings', structure],
    ['Achievement evidence (rough signal)', evidence]
  ];

  factors.forEach(([label, value]) => {
    const div = document.createElement('div');
    div.className = 'structure-item';
    div.textContent = label + ': ' + value + '/100';
    box.append(div);
  });

  return ats;
}

// COMPATIBILITY ANALYSIS

function analyze() {
  const resume = $('resume').value.trim();
  const job = $('job').value.trim();

  if (!resume || !job) {
    $('message').textContent =
      'Please enter both your resume and the job description.';
    $('results').classList.add('hidden');
    return;
  }

  const jobSkills = findSkills(job);
  const resumeSkills = findSkills(resume);

  if (!jobSkills.length) {
    $('message').textContent =
      'No skills from our current dictionary were recognized in the job description. Try a more detailed job listing.';
    $('results').classList.add('hidden');
    return;
  }

  const matched = jobSkills.filter(
    skill => resumeSkills.includes(skill)
  );

  const missing = jobSkills.filter(
    skill => !resumeSkills.includes(skill)
  );

  const score = Math.round(
    matched.length / jobSkills.length * 100
  );

  const words = countWords(resume);

  $('message').textContent = '';
  $('exportMessage').textContent = '';

  $('score').textContent = score + '%';
  $('ring').style.setProperty('--score', score);

  $('matchedCount').textContent = matched.length;
  $('missingCount').textContent = missing.length;
  $('wordCount').textContent = words + ' words';

  renderChips('matched', matched);
  renderChips('missing', missing, true);

  const findings = reviewStructure(resume);
  const ats = updateATS(resume, score, findings);

  const rec = [];

  if (missing.length) {
    rec.push(
      'If you genuinely have these skills, add concrete evidence of where you used them: ' +
      missing.join(', ') + '.'
    );
  } else {
    rec.push(
      'All recognized job skills appear in your resume. Verify that your examples demonstrate your actual experience.'
    );
  }

  rec.push(
    'Support relevant skills with specific achievements, responsibilities, and measurable results when available.'
  );

  if (words < 150) {
    rec.push(
      'Your resume text is short. Consider adding relevant work examples, education, and outcomes.'
    );
  }

  rec.push(
    'Read the complete job description manually. Keyword matching cannot assess seniority, qualifications, proficiency, or overall fit.'
  );

  const list = $('recommendations');
  list.replaceChildren();

  rec.forEach(text => {
    const li = document.createElement('li');
    li.textContent = text;
    list.append(li);
  });

  lastResult = {
    score,
    words,
    matched,
    missing,
    findings,
    rec,
    ats
  };

  report = [
    'WORKNELY | COMPATIBILITY REPORT',
    'People Technology',
    'Build your career. Shape your future.',
    '',
    `Estimated keyword match: ${score}% (not ATS score)`,
    `Resume length: ${words} words`,
    `Estimated ATS readiness: ${ats}% (heuristic, not official)`,
    '',
    `Matched skills: ${matched.join(', ') || 'None'}`,
    `Skills not found in CV: ${missing.join(', ') || 'None'}`,
    '',
    'CV STRUCTURE REVIEW',
    ...findings.map(f =>
      `${f.label}: ${
        f.found
          ? 'Heading detected'
          : 'Heading not clearly identified'
      }`
    ),
    '',
    'RECOMMENDATIONS',
    ...rec.map((text, i) => `${i + 1}. ${text}`),
    '',
    'Rule-based browser analysis.',
    'Not an AI, ATS, or hiring prediction.',
    '',
    'WORKNELY | PEOPLE TECHNOLOGY'
  ].join('\n');

  $('results').classList.remove('hidden');
  $('results').scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  });
}

// PDF ENGINE
// Lightweight PDF generator retained from the existing app.
// Text is converted to ASCII for the built-in Helvetica font.

function pdfAscii(s) {
  return s.normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '-');
}

function pdfEscape(s) {
  return pdfAscii(s)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapLine(text, max = 91) {
  const words = pdfAscii(text).split(/\s+/);
  const out = [];
  let line = '';

  for (const word of words) {
    if ((line + ' ' + word).trim().length > max && line) {
      out.push(line);
      line = word;
    } else {
      line = (line + ' ' + word).trim();
    }
  }

  out.push(line);
  return out;
}

function createPdfDocument(lines) {
  const pages = [];
  let page = [];
  let y = 790;

  for (const [line, size] of lines) {
    const step = size >= 14 ? 25 : 17;

    if (y - step < 58) {
      pages.push(page);
      page = [];
      y = 790;
    }

    page.push({ line, size, y });
    y -= step;
  }

  if (page.length) pages.push(page);

  const objects = [null];

  const add = value => {
    objects.push(value);
    return objects.length - 1;
  };

  const catalog = add('');
  const pagesId = add('');
  const font = add(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  );

  const pageIds = [];

  for (const p of pages) {
    const stream = p.map(({ line, size, y }) =>
      `BT /F1 ${size} Tf 48 ${y} Td (${pdfEscape(line)}) Tj ET`
    ).join('\n');

    const content = add(
      `<< /Length ${new TextEncoder().encode(stream).length} >>\n` +
      `stream\n${stream}\nendstream`
    );

    pageIds.push(add(
      `<< /Type /Page /Parent ${pagesId} 0 R ` +
      `/MediaBox [0 0 595 842] ` +
      `/Resources << /Font << /F1 ${font} 0 R >> >> ` +
      `/Contents ${content} 0 R >>`
    ));
  }

  objects[catalog] =
    `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;

  objects[pagesId] =
    `<< /Type /Pages /Kids [` +
    pageIds.map(id => id + ' 0 R').join(' ') +
    `] /Count ${pageIds.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  const encoder = new TextEncoder();

  for (let i = 1; i < objects.length; i++) {
    offsets.push(encoder.encode(pdf).length);

    pdf +=
      `${i} 0 obj\n${objects[i]}\nendobj\n`;
  }

  const xref = encoder.encode(pdf).length;

  pdf +=
    `xref\n0 ${objects.length}\n` +
    `0000000000 65535 f \n`;

  for (let i = 1; i < objects.length; i++) {
    pdf +=
      `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }

  pdf +=
    `trailer\n` +
    `<< /Size ${objects.length} /Root ${catalog} 0 R >>\n` +
    `startxref\n${xref}\n%%EOF`;

  return new Blob(
    [encoder.encode(pdf)],
    { type: 'application/pdf' }
  );
}

function buildPdf(data) {
  const lines = [
    ['WORKNELY | Compatibility Report', 18],
    ['People Technology | Private browser analysis', 10],
    ['', 11],
    [`Estimated keyword match: ${data.score}%`, 14],
    [`Estimated ATS readiness: ${data.ats}% (heuristic, not official)`, 10],
    ['Not a verified ATS score or hiring prediction.', 10],
    [`Resume length: ${data.words} words`, 11],
    ['', 11],
    ['MATCHED SKILLS', 13],

    ...(data.matched.length ? data.matched : ['None'])
      .flatMap(s =>
        wrapLine('- ' + s).map(t => [t, 11])
      ),

    ['', 11],
    ['SKILLS TO REVIEW', 13],

    ...(data.missing.length ? data.missing : ['None'])
      .flatMap(s =>
        wrapLine('- ' + s).map(t => [t, 11])
      ),

    ['', 11],
    ['CV STRUCTURE REVIEW', 13],

    ...data.findings.flatMap(f =>
      wrapLine(
        '- ' + f.label + ': ' +
        (f.found
          ? 'Heading detected'
          : 'Heading not clearly identified')
      ).map(t => [t, 11])
    ),

    ['', 11],
    ['RECOMMENDATIONS', 13],

    ...data.rec.flatMap((s, i) =>
      wrapLine((i + 1) + '. ' + s)
        .map(t => [t, 11])
    ),

    ['', 11],
    ['Rule-based keyword comparison; verify all claims manually.', 10],
    ['WORKNELY | PEOPLE TECHNOLOGY', 10]
  ];

  return createPdfDocument(lines);
}

function buildPlainPdf(lines, title) {
  const all = [
    [title, 18],
    ['', 11],
    ...lines.flatMap(([s, size]) =>
      wrapLine(s, 82).map(t => [t, size])
    )
  ];

  return createPdfDocument(all);
}

// iOS SHARE + DOWNLOAD FALLBACK
// V7.5: returns the delivery outcome.

async function saveBlob(blob, name) {
  const file = new File([blob], name, {
    type: blob.type || 'application/pdf'
  });

  if (
    navigator.canShare &&
    navigator.share &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (error) {
      if (error.name === 'AbortError') {
        return 'cancelled';
      }

      console.warn('Share failed:', error);
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = name;

  document.body.appendChild(link);

  try {
    link.click();
    return 'downloaded';
  } finally {
    link.remove();

    setTimeout(
      () => URL.revokeObjectURL(url),
      60000
    );
  }
}

// ANALYSIS BUTTONS

$('analyze').addEventListener('click', analyze);

$('resume').addEventListener('input', updateCounts);
$('job').addEventListener('input', updateCounts);

$('clear').addEventListener('click', () => {
  $('resume').value = '';
  $('job').value = '';
  $('message').textContent = '';
  $('exportMessage').textContent = '';

  $('results').classList.add('hidden');

  report = '';
  lastResult = null;

  updateCounts();
  $('resume').focus();
});

$('sample').addEventListener('click', () => {
  $('resume').value =
    `Professional Summary\n` +
    `Customer service professional with two years of experience responding to customer inquiries and coordinating administrative tasks.\n\n` +
    `Experience\n` +
    `Customer Service Assistant: Supported customers, collaborated with colleagues, communicated clearly, and maintained Excel spreadsheets for reporting. Helped with data analysis and tracked service requests.\n\n` +
    `Education\n` +
    `Bachelor's Degree in Business Administration.\n\n` +
    `Skills\n` +
    `Microsoft Excel, Communication, Customer Service, Data Analysis, Teamwork, Project Management.`;

  $('job').value =
    `Customer Operations Analyst\n` +
    `We are seeking a candidate with strong customer service, communication, teamwork, Excel, data analysis, problem solving, and SQL skills. Responsibilities include supporting customers, preparing reports, investigating issues and collaborating across departments.`;

  $('results').classList.add('hidden');
  $('message').textContent =
    'Example loaded. Tap Analyze compatibility.';

  report = '';
  lastResult = null;

  updateCounts();
});

// REPORT EXPORTS
// Premium PDF module intercepts printPdf via capture.

$('printPdf').addEventListener('click', async () => {
  if (!lastResult) return;

  try {
    const blob = buildPdf(lastResult);

    const result = await saveBlob(
      blob,
      'worknely-compatibility-report.pdf'
    );

    if (result === 'cancelled') {
      $('exportMessage').textContent =
        'PDF sharing cancelled. You can try again.';
      return;
    }

    $('exportMessage').textContent =
      result === 'shared'
        ? 'PDF prepared. Save it from the share menu.'
        : 'PDF download started. Check browser downloads.';

    celebrateWorknely('pdf');

  } catch (error) {
    $('exportMessage').textContent =
      'PDF generation failed. Please retry in Safari.';
    console.error(error);
  }
});

$('download').addEventListener('click', async () => {
  if (!report) return;

  try {
    const blob = new Blob(
      [report],
      { type: 'text/plain;charset=utf-8' }
    );

    await saveBlob(
      blob,
      'worknely-compatibility-report.txt'
    );
  } catch (error) {
    console.error('TXT export failed:', error);
  }
});

// FILE IMPORT: PDF / DOCX

let worknelyMammothPromise = null;

function loadLocalMammoth() {
  if (!worknelyMammothPromise) {
    worknelyMammothPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');

      script.src = new URL(
        './assets/vendor/mammoth/1.13.0/mammoth.browser.min.js',
        document.baseURI
      ).href;

      script.onload = () => {
        if (
          window.mammoth &&
          typeof window.mammoth.extractRawText === 'function'
        ) {
          resolve(window.mammoth);
        } else {
          script.remove();
          reject(new Error('Local DOCX library API unavailable'));
        }
      };

      script.onerror = () => {
        script.remove();
        reject(new Error('Local DOCX library unavailable'));
      };

      document.head.append(script);
    }).catch(error => {
      worknelyMammothPromise = null;
      throw error;
    });
  }

  return worknelyMammothPromise;
}

$('resumeFile').addEventListener('change', async event => {
  const file = event.target.files?.[0];
  if (!file) return;

  const status = $('fileStatus');
  status.textContent = 'Reading ' + file.name + '...';

  try {
    let value = '';
    const lower = file.name.toLowerCase();

    if (lower.endsWith('.pdf')) {
      const pdfBase = new URL(
        './assets/vendor/pdfjs/6.5.438/',
        document.baseURI
      );

      const pdfjs = await import(
        new URL('pdf.mjs', pdfBase).href
      );

      if (
        pdfjs.version !== '6.5.438' ||
        typeof pdfjs.getDocument !== 'function'
      ) {
        throw new Error('Unexpected PDF library version');
      }

      pdfjs.GlobalWorkerOptions.workerSrc =
        new URL('pdf.worker.mjs', pdfBase).href;

      const loadingTask = pdfjs.getDocument({
        data: new Uint8Array(await file.arrayBuffer()),
        isEvalSupported: false,
        cMapUrl: new URL('cmaps/', pdfBase).href,
        cMapPacked: true,
        standardFontDataUrl:
          new URL('standard_fonts/', pdfBase).href,
        wasmUrl: new URL('wasm/', pdfBase).href,
        iccUrl: new URL('iccs/', pdfBase).href
      });

      try {
        const doc = await loadingTask.promise;

        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          const content = await page.getTextContent();

          value += content.items
            .map(item => item.str)
            .join(' ') + '\n';
        }
      } finally {
        await loadingTask.destroy();
      }

    } else if (lower.endsWith('.docx')) {
      const mammothLocal = await loadLocalMammoth();

      value = (
        await mammothLocal.extractRawText({
          arrayBuffer: await file.arrayBuffer()
        })
      ).value;

    } else {
      throw new Error(
        'Legacy DOC is not supported. Please convert it to DOCX.'
      );
    }

    if (!value.trim()) {
      throw new Error(
        'No selectable text found. Scanned PDFs require OCR.'
      );
    }

    $('resume').value = value;
    updateCounts();

    status.textContent =
      'Imported ' + file.name +
      ' locally. Review the extracted text before analyzing.';

  } catch (error) {
    status.textContent =
      'Import failed: ' + error.message +
      ' No data was uploaded to Worknely.';
  }

  event.target.value = '';
});

// RESUME BUILDER

function makeResume() {
  const get = id => $(id).value.trim();

  const name = get('bName');
  const title = get('bTitle');

  if (!name) {
    $('builderMessage').textContent =
      'Please enter a name to generate your resume.';
    return '';
  }

  const blocks = [
    name.toUpperCase(),
    title,
    get('bContact'),
    '',
    'PROFESSIONAL SUMMARY',
    get('bSummary'),
    '',
    'EXPERIENCE',
    get('bExperience'),
    '',
    'EDUCATION',
    get('bEducation'),
    '',
    'SKILLS',
    get('bSkills')
  ];

  const output = blocks.join('\n')
    .replace(/\n{3,}/g, '\n\n');

  $('builderPreview').textContent = output;
  $('resume').value = output;

  updateCounts();

  $('builderMessage').textContent =
    'Resume created. Review all information before exporting.';

  return output;
}

// V7.5: Celebrate only after successful generation.
$('buildResume').addEventListener('click', () => {
  const content = makeResume();

  if (content) {
    celebrateWorknely('generated');
  }
});

// V7.21.6.13.3.2.2.1.5.3: Unicode PDF Export Routing
$('exportResume').addEventListener('click', async () => {
  const button = $('exportResume');
  const message = $('builderMessage');

  if (button.disabled) return;

  const content = makeResume();
  if (!content) return;

  button.disabled = true;

  try {
    const engine = window.WorknelyPDFExport;

    if (typeof engine?.exportResume !== 'function') {
      throw new Error('Professional PDF engine unavailable.');
    }

    const pdf = await engine.exportResume({
      returnFile: true,
      filename: 'worknely-professional-resume'
    });

    if (!pdf?.ok || !pdf.blob) {
      throw new Error(pdf?.reason || 'PDF generation failed.');
    }

    const result = await saveBlob(
      pdf.blob,
      pdf.filename || 'worknely-professional-resume.pdf'
    );

    if (result === 'cancelled') {
      message.textContent =
        'PDF sharing cancelled. You can try again.';
      return;
    }

    message.textContent =
      result === 'shared'
        ? 'PDF prepared and shared successfully.'
        : 'PDF download started. Check your browser downloads.';

    celebrateWorknely('pdf');

  } catch (error) {
    message.textContent =
      'PDF export failed: ' + error.message;
  } finally {
    button.disabled = false;
  }
});

// EXISTING INTERFACE TRANSLATION FALLBACK
// Dedicated Worknely translation files remain in control.

const translations = {
  en: [
    'Make your resume work smarter.',
    'Compare your resume with a job description.',
    'Resume & job comparison',
    'Load example',
    'Analyze compatibility',
    'Clear all',
    'Create your ATS-friendly resume',
    'Enter verified information. AI is not connected in this version.',
    'Generate resume',
    'Export resume PDF',
    'Upload your resume (PDF or DOCX)',
    'Estimated ATS readiness'
  ],
  ro: [
    'Creează un CV mai eficient.',
    'Compară CV-ul cu descrierea unui post.',
    'Compară CV-ul cu jobul',
    'Încarcă exemplu',
    'Analizează compatibilitatea',
    'Șterge tot',
    'Creează un CV cu structură ATS',
    'Introdu informații reale. AI nu este conectat în această versiune.',
    'Generează CV-ul',
    'Exportă CV PDF',
    'Încarcă CV-ul (PDF sau DOCX)',
    'Pregătire ATS estimată'
  ],
  it: [
    'Crea un CV più efficace.',
    'Confronta il CV con un annuncio di lavoro.',
    'Confronto CV e lavoro',
    'Carica esempio',
    'Analizza compatibilità',
    'Cancella tutto',
    'Crea un CV adatto agli ATS',
    'Inserisci dati verificati. L’AI non è collegata in questa versione.',
    'Genera CV',
    'Esporta CV PDF',
    'Carica CV (PDF o DOCX)',
    'Preparazione ATS stimata'
  ],
  de: [
    'Erstelle einen überzeugenden Lebenslauf.',
    'Vergleiche deinen Lebenslauf mit einer Stellenanzeige.',
    'Lebenslauf und Stelle',
    'Beispiel laden',
    'Übereinstimmung prüfen',
    'Alles löschen',
    'ATS-freundlichen Lebenslauf erstellen',
    'Gib korrekte Angaben ein. KI ist hier noch nicht integriert.',
    'Lebenslauf erstellen',
    'PDF exportieren',
    'Lebenslauf hochladen (PDF oder DOCX)',
    'Geschätzte ATS-Eignung'
  ],
  fr: [
    'Créez un CV plus efficace.',
    'Comparez votre CV avec une offre d’emploi.',
    'Comparaison CV et emploi',
    'Charger un exemple',
    'Analyser la correspondance',
    'Tout effacer',
    'Créer un CV adapté aux ATS',
    'Saisissez des informations exactes. L’IA n’est pas encore connectée.',
    'Créer le CV',
    'Exporter en PDF',
    'Importer un CV (PDF ou DOCX)',
    'Préparation ATS estimée'
  ],
  es: [
    'Crea un currículum más eficaz.',
    'Compara tu currículum con una oferta de empleo.',
    'Comparación de CV y empleo',
    'Cargar ejemplo',
    'Analizar compatibilidad',
    'Borrar todo',
    'Crear un CV compatible con ATS',
    'Introduce datos reales. La IA aún no está conectada.',
    'Generar CV',
    'Exportar PDF',
    'Subir CV (PDF o DOCX)',
    'Preparación ATS estimada'
  ]
};

const translationKeys = [
  'heroTitle',
  'heroDescription',
  'workspaceTitle',
  'sample',
  'analyze',
  'clear',
  'builderTitle',
  'builderIntro',
  'buildResume',
  'exportResume',
  'uploadLabel',
  'atsHeading'
];

function setLanguage(code) {
  const arr = translations[code] || translations.en;

  translationKeys.forEach((key, i) => {
    const el = document.querySelector(
      '[data-i18n="' + key + '"]'
    );

    if (!el) return;

    if (key === 'analyze') {
      el.textContent = arr[i] + ' →';
    } else {
      el.textContent = arr[i];
    }
  });

  document.documentElement.lang = code;
}

$('language').addEventListener('change', event => {
  setLanguage(event.target.value);
});

setLanguage($('language').value || 'en');
updateCounts();
