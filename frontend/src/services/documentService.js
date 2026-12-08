const DOCS_STORAGE_KEY = 'ayutrack_etmf_documents_v1';

const DEFAULT_DOCUMENTS = [
  {
    id: 'DOC-001',
    title: 'Clinical Study Protocol — AYU-SYNTH Trial',
    trialCode: 'TRIAL_0001',
    category: 'Protocol',
    version: 'v2.0',
    uploadedBy: 'Dr. Sharma',
    date: '2026-07-19',
    sizeKb: 2293,
    status: 'Current',
    notes: 'Updated dosing schedule and safety stopping criteria.',
    history: [
      { version: 'v2.0', date: '2026-07-19', author: 'Dr. Sharma', note: 'Added interim safety review gate' },
      { version: 'v1.0', date: '2026-03-10', author: 'Dr. Sharma', note: 'Initial IRB submission protocol' },
    ],
  },
  {
    id: 'DOC-002',
    title: 'IEC Ethics Approval Letter — Multi-Site',
    trialCode: 'TRIAL_0001',
    category: 'Ethics Approval',
    version: 'v1.2',
    uploadedBy: 'Ethics Committee',
    date: '2026-08-11',
    sizeKb: 416,
    status: 'Current',
    notes: 'Institutional Ethics Committee clearance for active sites.',
    history: [
      { version: 'v1.2', date: '2026-08-11', author: 'Ethics Committee', note: 'Amendment 1 approved' },
      { version: 'v1.0', date: '2026-02-14', author: 'Ethics Committee', note: 'Primary site approval' },
    ],
  },
  {
    id: 'DOC-003',
    title: 'Informed Consent Form (Bilingual EN/HI)',
    trialCode: 'TRIAL_0002',
    category: 'Consent',
    version: 'v1.4',
    uploadedBy: 'Research Coordinator',
    date: '2026-06-20',
    sizeKb: 1170,
    status: 'Current',
    notes: 'Approved participant information sheet and consent template.',
    history: [
      { version: 'v1.4', date: '2026-06-20', author: 'Research Coordinator', note: 'Updated adverse reaction disclosures' },
    ],
  },
  {
    id: 'DOC-004',
    title: 'Site Initiation Monitoring Report',
    trialCode: 'TRIAL_0001',
    category: 'Monitoring',
    version: 'v1.0',
    uploadedBy: 'Clinical Monitor',
    date: '2026-05-28',
    sizeKb: 892,
    status: 'Current',
    notes: 'On-site readiness verification and pharmacy drug accountability.',
    history: [
      { version: 'v1.0', date: '2026-05-28', author: 'Clinical Monitor', note: 'Initial SIV sign-off' },
    ],
  },
  {
    id: 'DOC-005',
    title: 'Periodic Safety Update Report (PSUR)',
    trialCode: 'TRIAL_0001',
    category: 'Safety',
    version: 'v2.1',
    uploadedBy: 'Pharmacovigilance Lead',
    date: '2026-08-15',
    sizeKb: 4204,
    status: 'Pending signature',
    notes: 'Quarterly SAE aggregation and causality summary awaiting PI sign-off.',
    history: [
      { version: 'v2.1', date: '2026-08-15', author: 'Pharmacovigilance Lead', note: 'Q3 safety line listings compiled' },
      { version: 'v2.0', date: '2026-05-15', author: 'Pharmacovigilance Lead', note: 'Q2 PSUR signed' },
    ],
  },
  {
    id: 'DOC-006',
    title: 'NDCT Rules 2019 Compliance Declaration',
    trialCode: 'TRIAL_0003',
    category: 'Regulatory',
    version: 'v1.0',
    uploadedBy: 'Regulatory Affairs',
    date: '2026-04-10',
    sizeKb: 632,
    status: 'Draft',
    notes: 'Pre-submission regulatory checklist for Ayurveda formulation.',
    history: [
      { version: 'v1.0', date: '2026-04-10', author: 'Regulatory Affairs', note: 'Draft prepared' },
    ],
  },
  {
    id: 'DOC-007',
    title: 'CTRI Registration Acknowledgement',
    trialCode: 'TRIAL_0002',
    category: 'CTRI',
    version: 'v1.1',
    uploadedBy: 'Administrator',
    date: '2026-07-05',
    sizeKb: 318,
    status: 'Current',
    notes: 'Clinical Trials Registry - India registration confirmation.',
    history: [
      { version: 'v1.1', date: '2026-07-05', author: 'Administrator', note: 'Updated site roster' },
    ],
  },
  {
    id: 'DOC-008',
    title: 'Interim Data & Safety Analysis Report',
    trialCode: 'TRIAL_0001',
    category: 'Study Reports',
    version: 'v1.0',
    uploadedBy: 'Biostatistics',
    date: '2026-08-22',
    sizeKb: 1580,
    status: 'Pending signature',
    notes: 'DSMB interim review package.',
    history: [
      { version: 'v1.0', date: '2026-08-22', author: 'Biostatistics', note: 'Submitted for DSMB sign-off' },
    ],
  },
];

function loadDocs() {
  try {
    const raw = localStorage.getItem(DOCS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback to defaults
  }
  return DEFAULT_DOCUMENTS;
}

function saveDocs(docs) {
  try {
    localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(docs));
  } catch {
    // ignore storage quota errors
  }
}

export const documentService = {
  async list({ search = '', category = '', status = '' } = {}) {
    let items = loadDocs();
    if (search) {
      const q = search.toLowerCase();
      items = items.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.trialCode.toLowerCase().includes(q) ||
          d.uploadedBy.toLowerCase().includes(q)
      );
    }
    if (category) {
      items = items.filter((d) => d.category === category);
    }
    if (status) {
      items = items.filter((d) => d.status === status);
    }
    return items;
  },

  async upload(docInput) {
    const docs = loadDocs();
    const newDoc = {
      id: `DOC-${String(docs.length + 1).padStart(3, '0')}`,
      title: docInput.title,
      trialCode: docInput.trialCode || 'GENERAL',
      category: docInput.category || 'Protocol',
      version: docInput.version || 'v1.0',
      uploadedBy: docInput.uploadedBy || 'Current User',
      date: new Date().toISOString().slice(0, 10),
      sizeKb: docInput.sizeKb || 420,
      status: docInput.status || 'Current',
      notes: docInput.notes || '',
      history: [
        {
          version: docInput.version || 'v1.0',
          date: new Date().toISOString().slice(0, 10),
          author: docInput.uploadedBy || 'Current User',
          note: docInput.notes || 'Uploaded to Trial Master File',
        },
      ],
    };
    const next = [newDoc, ...docs];
    saveDocs(next);
    return newDoc;
  },

  async addVersion(docId, { version, author, note, status }) {
    const docs = loadDocs();
    const next = docs.map((d) => {
      if (d.id !== docId) return d;
      const entry = {
        version,
        date: new Date().toISOString().slice(0, 10),
        author: author || 'Current User',
        note: note || 'New controlled version uploaded',
      };
      return {
        ...d,
        version,
        status: status || d.status,
        date: entry.date,
        history: [entry, ...(d.history || [])],
      };
    });
    saveDocs(next);
    return next.find((d) => d.id === docId);
  },
};
