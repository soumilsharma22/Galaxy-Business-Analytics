import { queryGet, queryRun } from './db';

export interface VaultUser {
  user_id: number;
  employee_code: string;
  name: string;
  email: string;
  department: 'Sales' | 'HR' | 'Production' | 'Finance' | 'Inventory' | 'Administration';
  role: string;
  clearance_level: 'Public' | 'Internal' | 'Confidential' | 'Restricted';
  status: 'Active' | 'Suspended';
}

export interface VaultDocument {
  document_id: number;
  doc_uuid: string;
  title: string;
  original_filename: string;
  file_extension: string;
  mime_type: string;
  file_size: number;
  department: 'Sales' | 'HR' | 'Production' | 'Finance' | 'Inventory' | 'Administration';
  classification: 'Public' | 'Internal' | 'Confidential' | 'Restricted';
  storage_path: string;
  current_version: number;
  uploaded_by: number;
  description?: string;
  tags?: string;
  retention_until?: string;
  is_deleted: number;
  created_at: string;
  updated_at: string;
}

export interface AccessEvaluationResult {
  allowed: boolean;
  reason: string;
  grantType?: 'PUBLIC' | 'DEPARTMENT_MATCH' | 'EXPLICIT_GRANT' | 'OWNER' | 'ADMIN_OVERRIDE';
}

const CLERANCE_HIERARCHY: Record<string, number> = {
  'Public': 1,
  'Internal': 2,
  'Confidential': 3,
  'Restricted': 4
};

export class VaultSecurityEngine {
  /**
   * Evaluates RBAC + ABAC Access Policy for a user requesting action on a document.
   * Actions: 'READ' | 'DOWNLOAD' | 'VERSION_UPLOAD' | 'DELETE' | 'SHARE'
   */
  public async evaluateAccess(
    user: VaultUser,
    doc: VaultDocument,
    action: 'READ' | 'DOWNLOAD' | 'VERSION_UPLOAD' | 'DELETE' | 'SHARE' = 'READ'
  ): Promise<AccessEvaluationResult> {
    // 1. Account status validation
    if (user.status !== 'Active') {
      return { allowed: false, reason: `Account [${user.employee_code}] is suspended or inactive.` };
    }

    // 2. Soft-deleted document check
    if (doc.is_deleted === 1) {
      if (user.department === 'Administration' && user.role.includes('Admin')) {
        return { allowed: true, reason: 'Admin audit access to deleted document.', grantType: 'ADMIN_OVERRIDE' };
      }
      return { allowed: false, reason: 'Document has been deleted under retention policy.' };
    }

    // 3. Document Owner Exception (The employee who uploaded the file)
    if (Number(doc.uploaded_by) === Number(user.user_id)) {
      return { allowed: true, reason: 'Access granted as document owner/creator.', grantType: 'OWNER' };
    }

    // 4. Public Documents: Open to all active authenticated enterprise employees
    if (doc.classification === 'Public') {
      if (action === 'DELETE' || action === 'VERSION_UPLOAD') {
        // Only owner or admin can modify/delete public documents
        if (user.department === 'Administration' && user.role.includes('Admin')) {
          return { allowed: true, reason: 'Admin management of public document.', grantType: 'ADMIN_OVERRIDE' };
        }
        return { allowed: false, reason: 'Modification of public document requires Admin or Owner privileges.' };
      }
      return { allowed: true, reason: 'Document is classified as Public enterprise material.', grantType: 'PUBLIC' };
    }

    // 5. Check Explicit Employee-Level Grants (ABAC temporary share permissions)
    const activeGrant = await queryGet(`
      SELECT * FROM vault_document_grants
      WHERE document_id = ? AND user_id = ? AND is_revoked = 0
        AND (expires_at IS NULL OR datetime(expires_at) > datetime('now'))
      ORDER BY grant_id DESC LIMIT 1
    `, [doc.document_id, user.user_id]);

    if (activeGrant) {
      if (action === 'DELETE') {
        return { allowed: false, reason: 'Temporary explicit grant does not permit document deletion.' };
      }
      return { 
        allowed: true, 
        reason: `Explicit employee grant active (Reason: ${activeGrant.reason || 'Authorized cross-department collaboration'}, Expires: ${activeGrant.expires_at || 'Indefinite'}).`,
        grantType: 'EXPLICIT_GRANT'
      };
    }

    // 6. Clearance Level Check
    const userClearanceScore = CLERANCE_HIERARCHY[user.clearance_level] || 1;
    const docClassificationScore = CLERANCE_HIERARCHY[doc.classification] || 1;

    if (userClearanceScore < docClassificationScore) {
      return {
        allowed: false,
        reason: `Insufficient security clearance. User level [${user.clearance_level}] is lower than document classification [${doc.classification}].`
      };
    }

    // 7. Restricted Documents Policy (Maximum Security)
    // Even if user is in the same department, Restricted files REQUIRE explicit grant, ownership, or Department Director clearance
    if (doc.classification === 'Restricted') {
      if (user.department === 'Administration' && user.role === 'Security Admin') {
        // Security admin metadata view, but explicitly logged
        return {
          allowed: true,
          reason: 'Security Admin authorized emergency compliance access.',
          grantType: 'ADMIN_OVERRIDE'
        };
      }
      if (user.department === doc.department && (user.role.includes('Director') || user.role.includes('CFO') || user.role.includes('Head') || user.role.includes('Admin'))) {
        return {
          allowed: true,
          reason: `${user.department} Department Leadership clearance granted.`,
          grantType: 'DEPARTMENT_MATCH'
        };
      }
      return {
        allowed: false,
        reason: `Restricted Classification Policy: Document requires explicit individual employee authorization. Cross-check with ${doc.department} Director.`
      };
    }

    // 8. Department-Level Isolation (Sales vs HR vs Finance vs Production vs Inventory)
    const isSameDepartment = user.department === doc.department;

    if (!isSameDepartment) {
      // Cross-department check: Administration has read oversight, others are strictly blocked
      if (user.department === 'Administration' && user.role.includes('Admin')) {
        return {
          allowed: true,
          reason: 'Administration governance oversight access.',
          grantType: 'ADMIN_OVERRIDE'
        };
      }
      return {
        allowed: false,
        reason: `Cross-Department Isolation (ABAC): Employee from [${user.department}] cannot access [${doc.department}] department repository.`
      };
    }

    // 9. Within Same Department:
    // Internal & Confidential files are accessible to authorized department employees with matching clearance
    return {
      allowed: true,
      reason: `Authorized within ${user.department} department with ${user.clearance_level} clearance.`,
      grantType: 'DEPARTMENT_MATCH'
    };
  }

  /**
   * Log an audit event to the tamper-evident audit table
   */
  public async logAudit(params: {
    userId?: number;
    username: string;
    userRole: string;
    userDepartment: string;
    action: 'UPLOAD' | 'VIEW' | 'DOWNLOAD' | 'VERSION_UPLOAD' | 'DELETE' | 'SHARE_GRANTED' | 'SHARE_REVOKED' | 'ACCESS_DENIED' | 'PERMISSION_CHANGE';
    documentId?: number;
    documentName?: string;
    classification?: string;
    targetDepartment?: string;
    ipAddress?: string;
    status: 'SUCCESS' | 'DENIED';
    details: string;
  }) {
    try {
      await queryRun(`
        INSERT INTO vault_audit_logs (
          timestamp, user_id, username, user_role, user_department, action,
          document_id, document_name, classification, target_department, ip_address, status, details
        ) VALUES (datetime('now'), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        params.userId || null,
        params.username,
        params.userRole,
        params.userDepartment,
        params.action,
        params.documentId || null,
        params.documentName || null,
        params.classification || null,
        params.targetDepartment || null,
        params.ipAddress || '127.0.0.1',
        params.status,
        params.details
      ]);
    } catch (e: any) {
      console.error('[VaultSecurityEngine] Failed to write audit log:', e);
    }
  }
}

export const vaultSecurity = new VaultSecurityEngine();
