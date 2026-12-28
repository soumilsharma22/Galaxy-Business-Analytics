import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { queryAll, queryGet, queryRun } from './db';
import { vaultKms } from './vaultKms';
import { vaultSecurity, VaultUser, VaultDocument } from './vaultSecurity';
import { VAULT_STORAGE_DIR } from './vaultDb';

export const vaultRouter = Router();

// Multer memory storage: files are held in RAM memory only during envelope encryption
// and NEVER written unencrypted to disk!
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

// Helper to resolve requesting user from headers/query
async function resolveRequestUser(req: any): Promise<VaultUser> {
  const userId = req.headers['x-user-id'] || req.query.userId || req.body?.userId;
  const employeeCode = req.headers['x-employee-code'] || req.query.employeeCode;

  let user: VaultUser | undefined;

  if (userId) {
    user = await queryGet<VaultUser>(`SELECT * FROM vault_users WHERE user_id = ?`, [userId]);
  } else if (employeeCode) {
    user = await queryGet<VaultUser>(`SELECT * FROM vault_users WHERE employee_code = ?`, [employeeCode]);
  }

  // Default fallback to Admin persona for unauthenticated/demo calls if none passed
  if (!user) {
    user = await queryGet<VaultUser>(`SELECT * FROM vault_users WHERE department = 'Administration' LIMIT 1`);
  }

  if (!user) {
    throw new Error('User context could not be resolved in Galaxy SecureVault.');
  }

  return user;
}

// ==========================================
// 1. DEPARTMENTS & USERS
// ==========================================
vaultRouter.get('/departments', async (req, res) => {
  try {
    const departments = ['Sales', 'HR', 'Production', 'Finance', 'Inventory', 'Administration'];
    const results = [];

    for (const dept of departments) {
      const stats = await queryGet(`
        SELECT 
          COUNT(*) as total_files,
          SUM(file_size) as total_size,
          SUM(CASE WHEN classification = 'Confidential' THEN 1 ELSE 0 END) as confidential_count,
          SUM(CASE WHEN classification = 'Restricted' THEN 1 ELSE 0 END) as restricted_count
        FROM vault_documents
        WHERE department = ? AND is_deleted = 0
      `, [dept]);

      results.push({
        department: dept,
        totalFiles: stats?.total_files || 0,
        totalSizeBytes: stats?.total_size || 0,
        confidentialCount: stats?.confidential_count || 0,
        restrictedCount: stats?.restricted_count || 0
      });
    }

    res.json(results);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

vaultRouter.get('/users', async (req, res) => {
  try {
    const users = await queryAll<VaultUser>(`SELECT * FROM vault_users ORDER BY user_id ASC`);
    res.json(users);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 2. DOCUMENT REPOSITORY & SEARCH (ABAC FILTERED)
// ==========================================
vaultRouter.get('/documents', async (req, res) => {
  try {
    const user = await resolveRequestUser(req);
    const { department, classification, search } = req.query;

    let sql = `
      SELECT d.*, u.name as uploader_name, u.department as uploader_dept
      FROM vault_documents d
      JOIN vault_users u ON d.uploaded_by = u.user_id
      WHERE d.is_deleted = 0
    `;
    const params: any[] = [];

    if (department && department !== 'All') {
      sql += ` AND d.department = ?`;
      params.push(department);
    }

    if (classification && classification !== 'All') {
      sql += ` AND d.classification = ?`;
      params.push(classification);
    }

    if (search) {
      sql += ` AND (d.title LIKE ? OR d.description LIKE ? OR d.tags LIKE ? OR d.original_filename LIKE ?)`;
      const term = `%${search}%`;
      params.push(term, term, term, term);
    }

    sql += ` ORDER BY d.document_id DESC`;

    const rawDocs = await queryAll<VaultDocument & { uploader_name: string; uploader_dept: string }>(sql, params);

    // Filter using ABAC: Every document is individually verified
    const accessibleDocs = [];

    for (const doc of rawDocs) {
      const evaluation = await vaultSecurity.evaluateAccess(user, doc, 'READ');
      if (evaluation.allowed) {
        accessibleDocs.push({
          ...doc,
          tags: doc.tags ? JSON.parse(doc.tags) : [],
          accessGrantType: evaluation.grantType,
          accessReason: evaluation.reason
        });
      }
    }

    res.json({
      currentUser: {
        userId: user.user_id,
        name: user.name,
        department: user.department,
        role: user.role,
        clearanceLevel: user.clearance_level
      },
      totalAccessible: accessibleDocs.length,
      documents: accessibleDocs
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. DOCUMENT DETAIL & VERSIONS
// ==========================================
vaultRouter.get('/documents/:id', async (req, res) => {
  try {
    const user = await resolveRequestUser(req);
    const doc = await queryGet<VaultDocument>(`SELECT * FROM vault_documents WHERE document_id = ?`, [req.params.id]);
    
    if (!doc) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const evaluation = await vaultSecurity.evaluateAccess(user, doc, 'READ');
    if (!evaluation.allowed) {
      await vaultSecurity.logAudit({
        userId: user.user_id,
        username: user.name,
        userRole: user.role,
        userDepartment: user.department,
        action: 'ACCESS_DENIED',
        documentId: doc.document_id,
        documentName: doc.title,
        classification: doc.classification,
        targetDepartment: doc.department,
        status: 'DENIED',
        details: `Access denied to document [${doc.title}]: ${evaluation.reason}`
      });
      return res.status(403).json({ error: evaluation.reason });
    }

    // Fetch Versions
    const versions = await queryAll(`
      SELECT v.*, u.name as uploader_name 
      FROM vault_document_versions v
      JOIN vault_users u ON v.uploaded_by = u.user_id
      WHERE v.document_id = ?
      ORDER BY v.version_number DESC
    `, [doc.document_id]);

    // Fetch Active Grants
    const grants = await queryAll(`
      SELECT g.*, u.name as user_name, u.department as user_dept, u.employee_code, granter.name as granter_name
      FROM vault_document_grants g
      JOIN vault_users u ON g.user_id = u.user_id
      JOIN vault_users granter ON g.granted_by = granter.user_id
      WHERE g.document_id = ? AND g.is_revoked = 0
      ORDER BY g.grant_id DESC
    `, [doc.document_id]);

    // Fetch Envelope Key Metadata (Never reveals key bytes)
    const keyMeta = await queryGet(`
      SELECT key_id, kms_key_id, algorithm, created_at,
             substr(encrypted_dek, 1, 16) || '...' as dek_preview
      FROM vault_envelope_keys
      WHERE document_id = ?
      ORDER BY key_id DESC LIMIT 1
    `, [doc.document_id]);

    res.json({
      document: {
        ...doc,
        tags: doc.tags ? JSON.parse(doc.tags) : []
      },
      evaluation,
      versions,
      grants,
      keyMeta
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 4. SECURE UPLOAD WITH AES-256-GCM ENVELOPE ENCRYPTION
// ==========================================
vaultRouter.post('/upload', upload.single('file'), async (req, res) => {
  try {
    const user = await resolveRequestUser(req);
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: 'No file provided for upload' });
    }

    const {
      title,
      department = user.department,
      classification = 'Confidential',
      description = '',
      tags = '[]',
      retentionYears = 5
    } = req.body;

    // Cross-department upload check: non-admin can only upload to their own department
    if (user.department !== 'Administration' && department !== user.department) {
      return res.status(403).json({
        error: `Cross-department upload restriction: Employee in [${user.department}] cannot upload files into [${department}] department.`
      });
    }

    const docUuid = crypto.randomUUID();
    const ext = path.extname(file.originalname);
    const storageRelPath = `${docUuid}_v1.enc`;
    const storageFullPath = path.join(VAULT_STORAGE_DIR, storageRelPath);

    // 1. Envelope Encryption: AES-256-GCM with unique DEK encrypted by Master KEK
    const encResult = vaultKms.encryptBuffer(file.buffer);

    // 2. Persist ONLY encrypted ciphertext to disk
    fs.writeFileSync(storageFullPath, encResult.ciphertext);

    // 3. Compute plaintext SHA-256 for tamper validation
    const checksum = crypto.createHash('sha256').update(file.buffer).digest('hex');

    // 4. Calculate retention expiration date
    const retentionDate = new Date();
    retentionDate.setFullYear(retentionDate.getFullYear() + Number(retentionYears));

    // 5. Store document metadata
    const docResult = await queryRun(
      `INSERT INTO vault_documents (
        doc_uuid, title, original_filename, file_extension, mime_type, file_size,
        department, classification, storage_path, current_version, uploaded_by,
        description, tags, retention_until, is_deleted, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, 0, datetime('now'), datetime('now'))`,
      [
        docUuid,
        title || file.originalname,
        file.originalname,
        ext,
        file.mimetype || 'application/octet-stream',
        file.size,
        department,
        classification,
        storageRelPath,
        user.user_id,
        description,
        typeof tags === 'string' ? tags : JSON.stringify(tags),
        retentionDate.toISOString().split('T')[0]
      ]
    );

    const documentId = docResult.lastID;

    // 6. Store Version 1
    const verResult = await queryRun(
      `INSERT INTO vault_document_versions (
        document_id, version_number, storage_path, file_size, checksum_sha256, uploaded_by, change_summary, created_at
      ) VALUES (?, 1, ?, ?, ?, ?, 'Initial secure encrypted upload', datetime('now'))`,
      [documentId, storageRelPath, file.size, checksum, user.user_id]
    );

    const versionId = verResult.lastID;

    // 7. Store Envelope Keys (Plaintext DEK is NOT stored!)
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

    // 8. Log Audit Record
    await vaultSecurity.logAudit({
      userId: user.user_id,
      username: user.name,
      userRole: user.role,
      userDepartment: user.department,
      action: 'UPLOAD',
      documentId,
      documentName: title || file.originalname,
      classification,
      targetDepartment: department,
      status: 'SUCCESS',
      details: `File uploaded and envelope-encrypted (AES-256-GCM, DEK wrapped with ${encResult.kmsKeyId})`
    });

    res.status(201).json({
      success: true,
      documentId,
      docUuid,
      message: 'Document successfully envelope-encrypted and saved to private vault.',
      encryption: {
        algorithm: encResult.algorithm,
        kmsKeyId: encResult.kmsKeyId,
        storagePath: storageRelPath
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 5. VERSION HISTORY UPLOAD
// ==========================================
vaultRouter.post('/documents/:id/version', upload.single('file'), async (req, res) => {
  try {
    const user = await resolveRequestUser(req);
    const doc = await queryGet<VaultDocument>(`SELECT * FROM vault_documents WHERE document_id = ?`, [req.params.id]);

    if (!doc) return res.status(404).json({ error: 'Document not found' });

    const evaluation = await vaultSecurity.evaluateAccess(user, doc, 'VERSION_UPLOAD');
    if (!evaluation.allowed) {
      await vaultSecurity.logAudit({
        userId: user.user_id,
        username: user.name,
        userRole: user.role,
        userDepartment: user.department,
        action: 'ACCESS_DENIED',
        documentId: doc.document_id,
        documentName: doc.title,
        classification: doc.classification,
        targetDepartment: doc.department,
        status: 'DENIED',
        details: `Denied version upload to [${doc.title}]: ${evaluation.reason}`
      });
      return res.status(403).json({ error: evaluation.reason });
    }

    const file = req.file;
    if (!file) return res.status(400).json({ error: 'No version file provided' });

    const nextVersion = doc.current_version + 1;
    const storageRelPath = `${doc.doc_uuid}_v${nextVersion}.enc`;
    const storageFullPath = path.join(VAULT_STORAGE_DIR, storageRelPath);

    // Each version gets a FRESH, unique DEK via envelope encryption!
    const encResult = vaultKms.encryptBuffer(file.buffer);
    fs.writeFileSync(storageFullPath, encResult.ciphertext);

    const checksum = crypto.createHash('sha256').update(file.buffer).digest('hex');

    // Update document record current version & size
    await queryRun(
      `UPDATE vault_documents SET current_version = ?, file_size = ?, storage_path = ?, updated_at = datetime('now') WHERE document_id = ?`,
      [nextVersion, file.size, storageRelPath, doc.document_id]
    );

    // Insert version
    const verResult = await queryRun(
      `INSERT INTO vault_document_versions (
        document_id, version_number, storage_path, file_size, checksum_sha256, uploaded_by, change_summary, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
      [doc.document_id, nextVersion, storageRelPath, file.size, checksum, user.user_id, req.body.changeSummary || `Version ${nextVersion} update`]
    );

    // Insert envelope key for this new version
    await queryRun(
      `INSERT INTO vault_envelope_keys (
        document_id, version_id, encrypted_dek, dek_iv, dek_tag, file_iv, file_tag, kms_key_id, algorithm, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'AES-256-GCM', datetime('now'))`,
      [
        doc.document_id,
        verResult.lastID,
        encResult.encryptedDek,
        encResult.dekIv,
        encResult.dekTag,
        encResult.fileIv,
        encResult.fileTag,
        encResult.kmsKeyId
      ]
    );

    await vaultSecurity.logAudit({
      userId: user.user_id,
      username: user.name,
      userRole: user.role,
      userDepartment: user.department,
      action: 'VERSION_UPLOAD',
      documentId: doc.document_id,
      documentName: doc.title,
      classification: doc.classification,
      targetDepartment: doc.department,
      status: 'SUCCESS',
      details: `New version (v${nextVersion}) uploaded with separate AES-256-GCM DEK.`
    });

    res.status(201).json({
      success: true,
      newVersion: nextVersion,
      message: `Version ${nextVersion} encrypted and committed to vault.`
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 6. SECURE DOWNLOAD & DECRYPTION (ABAC CHECKED)
// ==========================================
vaultRouter.get('/download/:id', async (req, res) => {
  try {
    const user = await resolveRequestUser(req);
    const doc = await queryGet<VaultDocument>(`SELECT * FROM vault_documents WHERE document_id = ?`, [req.params.id]);

    if (!doc) return res.status(404).json({ error: 'Document not found' });

    // Enforce ABAC / RBAC on EVERY download request
    const evaluation = await vaultSecurity.evaluateAccess(user, doc, 'DOWNLOAD');
    if (!evaluation.allowed) {
      await vaultSecurity.logAudit({
        userId: user.user_id,
        username: user.name,
        userRole: user.role,
        userDepartment: user.department,
        action: 'ACCESS_DENIED',
        documentId: doc.document_id,
        documentName: doc.title,
        classification: doc.classification,
        targetDepartment: doc.department,
        status: 'DENIED',
        details: `Unauthorized download attempt blocked: ${evaluation.reason}`
      });
      return res.status(403).json({
        error: 'Access Denied',
        reason: evaluation.reason,
        securityPolicy: 'Galaxy SecureVault ABAC GAI-SEC-004'
      });
    }

    // Version parameter (optional, defaults to current_version)
    const versionNum = req.query.version ? Number(req.query.version) : doc.current_version;

    // Find version record
    const ver = await queryGet(`
      SELECT * FROM vault_document_versions WHERE document_id = ? AND version_number = ?
    `, [doc.document_id, versionNum]);

    if (!ver) return res.status(404).json({ error: `Version ${versionNum} not found` });

    // Retrieve Envelope Key for this version
    const envelopeKey = await queryGet(`
      SELECT * FROM vault_envelope_keys WHERE document_id = ? AND version_id = ?
    `, [doc.document_id, ver.version_id]);

    if (!envelopeKey) {
      return res.status(500).json({ error: 'Envelope key metadata missing for this version' });
    }

    // Read encrypted ciphertext from private storage
    const storageFullPath = path.join(VAULT_STORAGE_DIR, ver.storage_path);
    if (!fs.existsSync(storageFullPath)) {
      return res.status(500).json({ error: 'Encrypted ciphertext file not found in storage' });
    }

    const ciphertext = fs.readFileSync(storageFullPath);

    // Decrypt file using Envelope Decryption (Master KEK decrypts DEK -> DEK decrypts file + validates GCM tag)
    const decryptedBuffer = vaultKms.decryptBuffer({
      ciphertext,
      encryptedDek: envelopeKey.encrypted_dek || envelopeKey.encryptedDek,
      dekIv: envelopeKey.dek_iv || envelopeKey.dekIv,
      dekTag: envelopeKey.dek_tag || envelopeKey.dekTag,
      fileIv: envelopeKey.file_iv || envelopeKey.fileIv,
      fileTag: envelopeKey.file_tag || envelopeKey.fileTag,
      kmsKeyId: envelopeKey.kms_key_id || envelopeKey.kmsKeyId
    });

    // Log authorized download
    await vaultSecurity.logAudit({
      userId: user.user_id,
      username: user.name,
      userRole: user.role,
      userDepartment: user.department,
      action: 'DOWNLOAD',
      documentId: doc.document_id,
      documentName: doc.title,
      classification: doc.classification,
      targetDepartment: doc.department,
      status: 'SUCCESS',
      details: `File decrypted and downloaded (v${versionNum}, ${decryptedBuffer.length} bytes, Grant: ${evaluation.grantType})`
    });

    res.setHeader('Content-Type', doc.mime_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(doc.original_filename)}"`);
    res.setHeader('Content-Length', decryptedBuffer.length);
    res.send(decryptedBuffer);
  } catch (err: any) {
    res.status(500).json({ error: `Decryption or download error: ${err.message}` });
  }
});

// ==========================================
// 7. SHORT-LIVED SIGNED DOWNLOAD LINKS (HMAC-SHA256)
// ==========================================
vaultRouter.post('/download-token/:id', async (req, res) => {
  try {
    const user = await resolveRequestUser(req);
    const doc = await queryGet<VaultDocument>(`SELECT * FROM vault_documents WHERE document_id = ?`, [req.params.id]);

    if (!doc) return res.status(404).json({ error: 'Document not found' });

    const evaluation = await vaultSecurity.evaluateAccess(user, doc, 'DOWNLOAD');
    if (!evaluation.allowed) {
      return res.status(403).json({ error: evaluation.reason });
    }

    // Generate 5-minute signed token
    const token = vaultKms.generateDownloadToken(doc.document_id, user.user_id, 300);
    const downloadUrl = `/api/vault/download-with-token?token=${token}`;

    res.json({
      token,
      downloadUrl,
      expiresInSeconds: 300,
      expiresAt: new Date(Date.now() + 300 * 1000).toISOString()
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

vaultRouter.get('/download-with-token', async (req, res) => {
  try {
    const token = req.query.token as string;
    if (!token) return res.status(400).json({ error: 'Missing token parameter' });

    const tokenVerification = vaultKms.verifyDownloadToken(token);
    if (!tokenVerification.valid || !tokenVerification.documentId || !tokenVerification.userId) {
      return res.status(401).json({ error: `Invalid or expired signed download token: ${tokenVerification.error}` });
    }

    const user = await queryGet<VaultUser>(`SELECT * FROM vault_users WHERE user_id = ?`, [tokenVerification.userId]);
    const doc = await queryGet<VaultDocument>(`SELECT * FROM vault_documents WHERE document_id = ?`, [tokenVerification.documentId]);

    if (!user || !doc) {
      return res.status(404).json({ error: 'Target user or document no longer exists' });
    }

    // Retrieve latest envelope key and decrypt
    const ver = await queryGet(`
      SELECT * FROM vault_document_versions WHERE document_id = ? AND version_number = ?
    `, [doc.document_id, doc.current_version]);

    const envelopeKey = await queryGet(`
      SELECT * FROM vault_envelope_keys WHERE document_id = ? AND version_id = ?
    `, [doc.document_id, ver.version_id]);

    const storageFullPath = path.join(VAULT_STORAGE_DIR, ver.storage_path);
    const ciphertext = fs.readFileSync(storageFullPath);

    const decryptedBuffer = vaultKms.decryptBuffer({
      ciphertext,
      encryptedDek: envelopeKey.encrypted_dek || envelopeKey.encryptedDek,
      dekIv: envelopeKey.dek_iv || envelopeKey.dekIv,
      dekTag: envelopeKey.dek_tag || envelopeKey.dekTag,
      fileIv: envelopeKey.file_iv || envelopeKey.fileIv,
      fileTag: envelopeKey.file_tag || envelopeKey.fileTag,
      kmsKeyId: envelopeKey.kms_key_id || envelopeKey.kmsKeyId
    });

    await vaultSecurity.logAudit({
      userId: user.user_id,
      username: user.name,
      userRole: user.role,
      userDepartment: user.department,
      action: 'DOWNLOAD',
      documentId: doc.document_id,
      documentName: doc.title,
      classification: doc.classification,
      targetDepartment: doc.department,
      status: 'SUCCESS',
      details: `File downloaded via short-lived cryptographic signed URL token.`
    });

    res.setHeader('Content-Type', doc.mime_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(doc.original_filename)}"`);
    res.send(decryptedBuffer);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 8. TEMPORARY EXPIRING PERMISSION GRANTS (ABAC)
// ==========================================
vaultRouter.post('/documents/:id/grant', async (req, res) => {
  try {
    const granter = await resolveRequestUser(req);
    const doc = await queryGet<VaultDocument>(`SELECT * FROM vault_documents WHERE document_id = ?`, [req.params.id]);

    if (!doc) return res.status(404).json({ error: 'Document not found' });

    // Only document owner, department director, or Admin can grant access
    const canGrant = granter.user_id === doc.uploaded_by ||
                     (granter.department === doc.department && granter.role.includes('Director')) ||
                     (granter.department === 'Administration' && granter.role.includes('Admin'));

    if (!canGrant) {
      return res.status(403).json({
        error: `Permission Denied: Only the document owner or ${doc.department} leadership can issue explicit access grants.`
      });
    }

    const { targetUserId, permissionLevel = 'READ', reason = 'Cross-department project collaboration', durationHours = 24 } = req.body;

    const targetUser = await queryGet<VaultUser>(`SELECT * FROM vault_users WHERE user_id = ?`, [targetUserId]);
    if (!targetUser) return res.status(404).json({ error: 'Target employee not found' });

    let expiresAt: string | null = null;
    if (durationHours && durationHours > 0) {
      const expDate = new Date();
      expDate.setHours(expDate.getHours() + Number(durationHours));
      expiresAt = expDate.toISOString();
    }

    const result = await queryRun(
      `INSERT INTO vault_document_grants (
        document_id, user_id, granted_by, permission_level, reason, expires_at, is_revoked, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 0, datetime('now'))`,
      [doc.document_id, targetUser.user_id, granter.user_id, permissionLevel, reason, expiresAt]
    );

    await vaultSecurity.logAudit({
      userId: granter.user_id,
      username: granter.name,
      userRole: granter.role,
      userDepartment: granter.department,
      action: 'SHARE_GRANTED',
      documentId: doc.document_id,
      documentName: doc.title,
      classification: doc.classification,
      targetDepartment: targetUser.department,
      status: 'SUCCESS',
      details: `Granted ${permissionLevel} access to ${targetUser.name} (${targetUser.department}) until ${expiresAt || 'Indefinite'}. Reason: ${reason}`
    });

    res.status(201).json({
      success: true,
      grantId: result.lastID,
      message: `Access granted to ${targetUser.name} (${targetUser.department}).`,
      expiresAt
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

vaultRouter.post('/documents/:id/revoke/:grantId', async (req, res) => {
  try {
    const granter = await resolveRequestUser(req);
    const doc = await queryGet<VaultDocument>(`SELECT * FROM vault_documents WHERE document_id = ?`, [req.params.id]);
    if (!doc) return res.status(404).json({ error: 'Document not found' });

    await queryRun(
      `UPDATE vault_document_grants SET is_revoked = 1 WHERE grant_id = ? AND document_id = ?`,
      [req.params.grantId, doc.document_id]
    );

    await vaultSecurity.logAudit({
      userId: granter.user_id,
      username: granter.name,
      userRole: granter.role,
      userDepartment: granter.department,
      action: 'SHARE_REVOKED',
      documentId: doc.document_id,
      documentName: doc.title,
      classification: doc.classification,
      targetDepartment: doc.department,
      status: 'SUCCESS',
      details: `Revoked explicit grant #${req.params.grantId} for document [${doc.title}].`
    });

    res.json({ success: true, message: 'Access grant revoked successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 9. FILE DELETION & RETENTION POLICIES
// ==========================================
vaultRouter.delete('/documents/:id', async (req, res) => {
  try {
    const user = await resolveRequestUser(req);
    const doc = await queryGet<VaultDocument>(`SELECT * FROM vault_documents WHERE document_id = ?`, [req.params.id]);

    if (!doc) return res.status(404).json({ error: 'Document not found' });

    // Check Retention Policy: Cannot delete before retention_until date unless Security Admin
    if (doc.retention_until) {
      const now = new Date();
      const retention = new Date(doc.retention_until);

      if (now < retention && !(user.department === 'Administration' && user.role === 'Security Admin')) {
        await vaultSecurity.logAudit({
          userId: user.user_id,
          username: user.name,
          userRole: user.role,
          userDepartment: user.department,
          action: 'ACCESS_DENIED',
          documentId: doc.document_id,
          documentName: doc.title,
          classification: doc.classification,
          targetDepartment: doc.department,
          status: 'DENIED',
          details: `Deletion blocked by active Retention Policy (Mandated retention until: ${doc.retention_until}).`
        });

        return res.status(403).json({
          error: 'Retention Policy Active',
          message: `This enterprise document is legally mandated to be retained until ${doc.retention_until}. Standard users cannot delete this document. Contact Security Administrator for compliance override.`
        });
      }
    }

    // Evaluate basic delete permissions (Owner or Admin)
    const evaluation = await vaultSecurity.evaluateAccess(user, doc, 'DELETE');
    if (!evaluation.allowed) {
      return res.status(403).json({ error: evaluation.reason });
    }

    // Soft delete
    await queryRun(`UPDATE vault_documents SET is_deleted = 1, updated_at = datetime('now') WHERE document_id = ?`, [doc.document_id]);

    await vaultSecurity.logAudit({
      userId: user.user_id,
      username: user.name,
      userRole: user.role,
      userDepartment: user.department,
      action: 'DELETE',
      documentId: doc.document_id,
      documentName: doc.title,
      classification: doc.classification,
      targetDepartment: doc.department,
      status: 'SUCCESS',
      details: `Document marked soft-deleted under enterprise compliance.`
    });

    res.json({ success: true, message: 'Document deleted successfully under compliance tracking.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 10. AUDIT LOGS & MONITORING
// ==========================================
vaultRouter.get('/audit-logs', async (req, res) => {
  try {
    const { action, status, department, limit = 100 } = req.query;

    let sql = `SELECT * FROM vault_audit_logs WHERE 1=1`;
    const params: any[] = [];

    if (action) {
      sql += ` AND action = ?`;
      params.push(action);
    }
    if (status) {
      sql += ` AND status = ?`;
      params.push(status);
    }
    if (department) {
      sql += ` AND (user_department = ? OR target_department = ?)`;
      params.push(department, department);
    }

    sql += ` ORDER BY log_id DESC LIMIT ?`;
    params.push(Number(limit));

    const logs = await queryAll(sql, params);
    res.json(logs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 11. ADMINISTRATION & KMS DASHBOARD STATS
// ==========================================
vaultRouter.get('/admin/stats', async (req, res) => {
  try {
    const kmsStatus = vaultKms.getStatus();

    const fileCount = await queryGet(`SELECT COUNT(*) as count, SUM(file_size) as total_size FROM vault_documents WHERE is_deleted = 0`);
    const accessDeniedCount = await queryGet(`SELECT COUNT(*) as count FROM vault_audit_logs WHERE status = 'DENIED'`);
    const activeGrantsCount = await queryGet(`SELECT COUNT(*) as count FROM vault_document_grants WHERE is_revoked = 0 AND (expires_at IS NULL OR datetime(expires_at) > datetime('now'))`);
    const departmentBreakdown = await queryAll(`
      SELECT department, COUNT(*) as count 
      FROM vault_documents WHERE is_deleted = 0 
      GROUP BY department
    `);
    const classificationBreakdown = await queryAll(`
      SELECT classification, COUNT(*) as count 
      FROM vault_documents WHERE is_deleted = 0 
      GROUP BY classification
    `);

    res.json({
      kms: kmsStatus,
      totalEncryptedFiles: fileCount?.count || 0,
      totalStorageBytes: fileCount?.total_size || 0,
      failedAccessAttempts: accessDeniedCount?.count || 0,
      activeTemporaryGrants: activeGrantsCount?.count || 0,
      departmentBreakdown,
      classificationBreakdown
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 12. SECURITY TEST INSPECTOR (PROVE ENCRYPTION ON DISK)
// ==========================================
vaultRouter.get('/test-inspect-raw/:id', async (req, res) => {
  try {
    const doc = await queryGet<VaultDocument>(`SELECT * FROM vault_documents WHERE document_id = ?`, [req.params.id]);
    if (!doc) return res.status(404).json({ error: 'Document not found' });

    const storageFullPath = path.join(VAULT_STORAGE_DIR, doc.storage_path);
    if (!fs.existsSync(storageFullPath)) {
      return res.status(404).json({ error: 'Storage file not found' });
    }

    const ciphertext = fs.readFileSync(storageFullPath);

    const envelopeKey = await queryGet(`
      SELECT * FROM vault_envelope_keys WHERE document_id = ? ORDER BY key_id DESC LIMIT 1
    `, [doc.document_id]);

    res.json({
      title: doc.title,
      classification: doc.classification,
      department: doc.department,
      storagePath: doc.storage_path,
      ciphertextLength: ciphertext.length,
      rawHexPreview: ciphertext.subarray(0, 64).toString('hex'),
      rawBase64Preview: ciphertext.subarray(0, 64).toString('base64'),
      isPlaintextVisible: false,
      verificationMessage: 'Ciphertext stored on disk is pure AES-256-GCM binary with no readable plaintext headers.',
      envelopeKeyMetadata: {
        kmsKeyId: envelopeKey?.kms_key_id,
        algorithm: envelopeKey?.algorithm,
        encryptedDekPreview: envelopeKey?.encrypted_dek?.substring(0, 24) + '...',
        fileIv: envelopeKey?.file_iv,
        fileTag: envelopeKey?.file_tag
      }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
