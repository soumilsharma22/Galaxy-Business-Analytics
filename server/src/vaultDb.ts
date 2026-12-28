import { db, queryAll, queryGet, queryRun } from './db';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { vaultKms } from './vaultKms';

export const VAULT_STORAGE_DIR = path.join(__dirname, '../vault_storage');

// Ensure encrypted private storage directory exists
if (!fs.existsSync(VAULT_STORAGE_DIR)) {
  fs.mkdirSync(VAULT_STORAGE_DIR, { recursive: true });
}

export async function initVaultTables() {
  console.log('[Galaxy SecureVault] Initializing database schema...');

  // 1. Vault Users / Employees
  await queryRun(`
    CREATE TABLE IF NOT EXISTS vault_users (
      user_id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      department TEXT NOT NULL,
      role TEXT NOT NULL,
      clearance_level TEXT NOT NULL,
      status TEXT DEFAULT 'Active',
      created_at TEXT NOT NULL
    )
  `);

  // 2. Vault Documents
  await queryRun(`
    CREATE TABLE IF NOT EXISTS vault_documents (
      document_id INTEGER PRIMARY KEY AUTOINCREMENT,
      doc_uuid TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      original_filename TEXT NOT NULL,
      file_extension TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      department TEXT NOT NULL,
      classification TEXT NOT NULL,
      storage_path TEXT NOT NULL,
      current_version INTEGER DEFAULT 1,
      uploaded_by INTEGER NOT NULL,
      description TEXT,
      tags TEXT,
      retention_until TEXT,
      is_deleted INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (uploaded_by) REFERENCES vault_users(user_id)
    )
  `);

  // 3. Vault Document Versions
  await queryRun(`
    CREATE TABLE IF NOT EXISTS vault_document_versions (
      version_id INTEGER PRIMARY KEY AUTOINCREMENT,
      document_id INTEGER NOT NULL,
      version_number INTEGER NOT NULL,
      storage_path TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      checksum_sha256 TEXT NOT NULL,
      uploaded_by INTEGER NOT NULL,
      change_summary TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (document_id) REFERENCES vault_documents(document_id),
      FOREIGN KEY (uploaded_by) REFERENCES vault_users(user_id)
    )
  `);

  // 4. Vault Envelope Keys (KMS Layer)
  await queryRun(`
    CREATE TABLE IF NOT EXISTS vault_envelope_keys (
      key_id INTEGER PRIMARY KEY AUTOINCREMENT,
      document_id INTEGER NOT NULL,
      version_id INTEGER NOT NULL,
      encrypted_dek TEXT NOT NULL,
      dek_iv TEXT NOT NULL,
      dek_tag TEXT NOT NULL,
      file_iv TEXT NOT NULL,
      file_tag TEXT NOT NULL,
      kms_key_id TEXT NOT NULL,
      algorithm TEXT DEFAULT 'AES-256-GCM',
      created_at TEXT NOT NULL,
      FOREIGN KEY (document_id) REFERENCES vault_documents(document_id),
      FOREIGN KEY (version_id) REFERENCES vault_document_versions(version_id)
    )
  `);

  // 5. Vault Document Grants (ABAC temporary/explicit permissions)
  await queryRun(`
    CREATE TABLE IF NOT EXISTS vault_document_grants (
      grant_id INTEGER PRIMARY KEY AUTOINCREMENT,
      document_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      granted_by INTEGER NOT NULL,
      permission_level TEXT DEFAULT 'READ',
      reason TEXT,
      expires_at TEXT,
      is_revoked INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (document_id) REFERENCES vault_documents(document_id),
      FOREIGN KEY (user_id) REFERENCES vault_users(user_id),
      FOREIGN KEY (granted_by) REFERENCES vault_users(user_id)
    )
  `);

  // 6. Vault Audit Logs (GAI-SEC-VAULT)
  await queryRun(`
    CREATE TABLE IF NOT EXISTS vault_audit_logs (
      log_id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp TEXT NOT NULL,
      user_id INTEGER,
      username TEXT NOT NULL,
      user_role TEXT NOT NULL,
      user_department TEXT NOT NULL,
      action TEXT NOT NULL,
      document_id INTEGER,
      document_name TEXT,
      classification TEXT,
      target_department TEXT,
      ip_address TEXT,
      status TEXT NOT NULL,
      details TEXT NOT NULL
    )
  `);

  // Check if initial users exist, if not seed default personas & initial documents
  const userCount = await queryGet(`SELECT COUNT(*) as count FROM vault_users`);
  if (!userCount || userCount.count === 0) {
    await seedInitialVaultData();
  }
}

async function seedInitialVaultData() {
  console.log('[Galaxy SecureVault] Seeding enterprise personas and confidential documents...');

  // Seed default department personas
  const personas = [
    { code: 'EMP-ADM-01', name: 'Alexander Hayes', email: 'a.hayes@galaxycorp.com', dept: 'Administration', role: 'Security Admin', clearance: 'Restricted' },
    { code: 'EMP-SAL-02', name: 'Sarah Chen', email: 's.chen@galaxycorp.com', dept: 'Sales', role: 'Sales Lead', clearance: 'Confidential' },
    { code: 'EMP-HR-03', name: 'David Miller', email: 'd.miller@galaxycorp.com', dept: 'HR', role: 'HR Director', clearance: 'Restricted' },
    { code: 'EMP-FIN-04', name: 'Elena Rostova', email: 'e.rostova@galaxycorp.com', dept: 'Finance', role: 'Chief Financial Officer', clearance: 'Restricted' },
    { code: 'EMP-PRD-05', name: 'Marcus Vance', email: 'm.vance@galaxycorp.com', dept: 'Production', role: 'Plant Operations Head', clearance: 'Confidential' },
    { code: 'EMP-INV-06', name: 'Rajesh Patel', email: 'r.patel@galaxycorp.com', dept: 'Inventory', role: 'Supply Chain Manager', clearance: 'Internal' }
  ];

  for (const p of personas) {
    await queryRun(
      `INSERT INTO vault_users (employee_code, name, email, department, role, clearance_level, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'Active', datetime('now'))`,
      [p.code, p.name, p.email, p.dept, p.role, p.clearance]
    );
  }

  // Initial Seed Documents across departments
  const sampleDocs = [
    // HR Documents (Confidential & Restricted)
    {
      title: 'Q3 Executive Compensation & Bonus Structuring',
      filename: 'Q3_Executive_Compensation_Plan.pdf',
      dept: 'HR',
      classification: 'Restricted',
      userCode: 'EMP-HR-03',
      description: 'C-suite and Director annual bonus allocation, salary review tables and equity options.',
      tags: ['compensation', 'c-suite', 'bonus', 'confidential-hr'],
      content: 'CONFIDENTIAL DOCUMENT: Executive bonus matrices for FY2026. CEO: $450,000, CFO: $320,000, COO: $310,000. All metrics tied to Q4 EBITDA milestones.'
    },
    {
      title: 'Global Employee Performance & Promotion Review',
      filename: 'Employee_Appraisal_Cycle_2026.docx',
      dept: 'HR',
      classification: 'Confidential',
      userCode: 'EMP-HR-03',
      description: 'Aggregated mid-year performance ratings and talent flight risk assessments.',
      tags: ['appraisals', 'performance', 'ratings'],
      content: 'Galaxy V3 HR Performance Evaluation: 120 senior associates evaluated. 14 flagged for high retention risk in Manufacturing division.'
    },
    // Finance Documents (Confidential & Restricted)
    {
      title: 'Annual Statutory Tax Audit & Revenue Filing 2026',
      filename: 'Statutory_Tax_Filing_FY26.xlsx',
      dept: 'Finance',
      classification: 'Confidential',
      userCode: 'EMP-FIN-04',
      description: 'Consolidated corporate tax returns, cross-border transfer pricing, and VAT reconciliations.',
      tags: ['tax', 'audit', 'irs', 'reconciliation'],
      content: 'FINANCIAL CONFIDENTIAL: FY26 tax liability calculated at $4,120,500. Depreciation schedule on plant robotics accounts for $1.8M tax credits.'
    },
    {
      title: 'M&A Acquisition Target Valuation Memo',
      filename: 'Project_Titan_Target_Valuation.pdf',
      dept: 'Finance',
      classification: 'Restricted',
      userCode: 'EMP-FIN-04',
      description: 'Strictly confidential bid analysis for prospective precision robotics supplier acquisition.',
      tags: ['m&a', 'acquisition', 'valuation', 'strictly-confidential'],
      content: 'RESTRICTED - DO NOT DISTRIBUTE: Target enterprise value pegged at $28M-$32M. Projected synergy with Galaxy V3 IoT assembly line estimated at $4.5M/yr.'
    },
    // Sales Documents
    {
      title: 'Enterprise Key Account Pricing & Rebate Master',
      filename: 'Global_Accounts_Rebate_Schedule.xlsx',
      dept: 'Sales',
      classification: 'Confidential',
      userCode: 'EMP-SAL-02',
      description: 'Tier-1 customer negotiated volume discounts, wholesale rebates, and credit terms.',
      tags: ['pricing', 'rebates', 'contracts', 'tier-1'],
      content: 'SALES CONFIDENTIAL: Acme Corp receives 14% tier-3 discount on bulk orders exceeding $500K. Apex Global gets 90-day extended credit.'
    },
    {
      title: 'Public Product Catalog & Standard Price Guide',
      filename: 'Galaxy_Products_Catalog_2026.pdf',
      dept: 'Sales',
      classification: 'Public',
      userCode: 'EMP-SAL-02',
      description: 'Standard publication catalog of industrial manufacturing components and list pricing.',
      tags: ['catalog', 'pricing', 'brochure', 'public'],
      content: 'Galaxy Industrial Products Catalog 2026. Industrial CNC components, pneumatic actuators, high-voltage servo motors.'
    },
    // Production Documents
    {
      title: 'Proprietary Smart Factory Automation Blueprint',
      filename: 'Line_4_Autonomous_Robotics_Schematic.cad',
      dept: 'Production',
      classification: 'Confidential',
      userCode: 'EMP-PRD-05',
      description: 'Engineering schematics for automated assembly cell Line 4 with high-speed robot positioning.',
      tags: ['schematic', 'robotics', 'line-4', 'engineering'],
      content: 'PRODUCTION CONFIDENTIAL: Programmable Logic Controller (PLC) sequence for Fanuc 6-axis arms. Safety interlock cycle 42ms.'
    },
    // Inventory Documents
    {
      title: 'Strategic Rare Metals & Alloy Reserve Manifest',
      filename: 'Q2_Rare_Earth_Alloy_Inventory.xlsx',
      dept: 'Inventory',
      classification: 'Internal',
      userCode: 'EMP-INV-06',
      description: 'Warehouse location maps and reserve stock metrics for imported titanium and cobalt ingots.',
      tags: ['inventory', 'titanium', 'reserves', 'warehouse'],
      content: 'Warehouse Bay 9: 4.8 metric tons Titanium Ti-6Al-4V, 2.1 metric tons Inconel 718. Reorder threshold 1.5 tons.'
    },
    // Administration / Security
    {
      title: 'Enterprise Cyber Defense & Disaster Recovery Playbook',
      filename: 'Galaxy_Cyber_Incident_Playbook_v4.pdf',
      dept: 'Administration',
      classification: 'Restricted',
      userCode: 'EMP-ADM-01',
      description: 'Emergency response protocol for ransomware, KMS key compromise, and air-gapped backups.',
      tags: ['security', 'disaster-recovery', 'playbook', 'kms'],
      content: 'SECURITY RESTRICTED: Cold storage backup keys located in secondary datacenter vault. Key rotation interval 90 days.'
    }
  ];

  for (const doc of sampleDocs) {
    const user = await queryGet(`SELECT user_id, name, department, role FROM vault_users WHERE employee_code = ?`, [doc.userCode]);
    if (!user) continue;

    const docUuid = crypto.randomUUID();
    const ext = path.extname(doc.filename);
    const storageRelPath = `${docUuid}_v1.enc`;
    const storageFullPath = path.join(VAULT_STORAGE_DIR, storageRelPath);

    // 1. Perform Envelope Encryption on the file contents
    const rawBuffer = Buffer.from(doc.content, 'utf-8');
    const encResult = vaultKms.encryptBuffer(rawBuffer);

    // 2. Save pure ciphertext to encrypted private storage
    fs.writeFileSync(storageFullPath, encResult.ciphertext);

    // 3. Compute checksum
    const checksum = crypto.createHash('sha256').update(rawBuffer).digest('hex');

    // 4. Insert Document
    const retentionDate = new Date();
    retentionDate.setFullYear(retentionDate.getFullYear() + 5);

    const docResult = await queryRun(
      `INSERT INTO vault_documents (
        doc_uuid, title, original_filename, file_extension, mime_type, file_size,
        department, classification, storage_path, current_version, uploaded_by,
        description, tags, retention_until, is_deleted, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, 0, datetime('now'), datetime('now'))`,
      [
        docUuid,
        doc.title,
        doc.filename,
        ext,
        'application/octet-stream',
        rawBuffer.length,
        doc.dept,
        doc.classification,
        storageRelPath,
        user.user_id,
        doc.description,
        JSON.stringify(doc.tags),
        retentionDate.toISOString().split('T')[0]
      ]
    );

    const documentId = docResult.lastID;

    // 5. Insert Version 1
    const verResult = await queryRun(
      `INSERT INTO vault_document_versions (
        document_id, version_number, storage_path, file_size, checksum_sha256, uploaded_by, change_summary, created_at
      ) VALUES (?, 1, ?, ?, ?, ?, 'Initial secure encrypted upload', datetime('now'))`,
      [documentId, storageRelPath, rawBuffer.length, checksum, user.user_id]
    );

    const versionId = verResult.lastID;

    // 6. Insert Envelope Key metadata (Plaintext DEK is NEVER stored!)
    await queryRun(
      `INSERT INTO vault_envelope_keys (
        document_id, version_id, encrypted_dek, dek_iv, dek_tag, file_iv, file_tag, kms_key_id, algorithm, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'AES-256-GCM', datetime('now'))`,
      [
        documentId,
        versionId,
        encResult.encryptedDek,
        encResult.dekIv,
        encResult.dekTag,
        encResult.fileIv,
        encResult.fileTag,
        encResult.kmsKeyId
      ]
    );

    // 7. Insert Audit Record
    await queryRun(
      `INSERT INTO vault_audit_logs (
        timestamp, user_id, username, user_role, user_department, action,
        document_id, document_name, classification, target_department, ip_address, status, details
      ) VALUES (datetime('now'), ?, ?, ?, ?, 'UPLOAD', ?, ?, ?, ?, '127.0.0.1', 'SUCCESS', ?)`,
      [
        user.user_id,
        user.name,
        user.role,
        user.department,
        documentId,
        doc.title,
        doc.classification,
        doc.dept,
        `Document encrypted with AES-256-GCM using envelope encryption (KMS: ${encResult.kmsKeyId})`
      ]
    );
  }

  console.log('[Galaxy SecureVault] Sample documents encrypted and seeded successfully.');
}
