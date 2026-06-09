import crypto from 'crypto';
import type { Response, NextFunction } from 'express';
import type { DatabaseInterface } from '../config/DatabaseConfig.js';

export function normalizeRole(role?: string | null): string {
  if (!role) return '';
  if (['branch_admin', 'registrar', 'accountant'].includes(role)) return 'admin';
  return role;
}

export function normalizeUser(user: any) {
  return user ? ({ ...user, role: normalizeRole(user.role) }) : user;
}

export function createAuthorizeMiddleware(roles: string[]) {
  return function authorize(req: any, res: Response, next: NextFunction) {
    if (!req.user) return res.status(401).json({ error: "Unauthorized" });
    const allowedRoles = roles.map((role) => normalizeRole(role));
    if (!allowedRoles.includes(normalizeRole(req.user.role))) {
      return res.status(403).json({ error: "Forbidden: Insufficient permissions" });
    }
    next();
  };
}

export function createStudentCredentialGenerator(db: DatabaseInterface) {
  return (branchId: number | string | null | undefined) => {
    const branch = db.prepare("SELECT name FROM branches WHERE id = ?").get(branchId) as any;
    const branchCode = branch ? String(branch.name).substring(0, 2).toUpperCase() : 'XX';
    const year = new Date().getFullYear();
    const prefix = `${branchCode}-${year}-`;
    const latest = db.prepare(`
      SELECT student_id_code
      FROM students
      WHERE student_id_code LIKE ?
      ORDER BY student_id_code DESC
      LIMIT 1
    `).get(`${prefix}%`) as any;

    let sequence = 0;
    if (latest?.student_id_code) {
      const parsed = parseInt(String(latest.student_id_code).split('-').pop() || '0', 10);
      sequence = Number.isFinite(parsed) ? parsed : 0;
    }

    while (true) {
      sequence += 1;
      const student_id_code = `${prefix}${String(sequence).padStart(4, '0')}`;
      let username = '';
      do {
        username = `stu-${year}-${crypto.randomBytes(3).toString('hex')}`;
      } while (db.prepare("SELECT 1 FROM users WHERE username = ? LIMIT 1").get(username));

      const studentIdTaken = db.prepare("SELECT 1 FROM students WHERE student_id_code = ? LIMIT 1").get(student_id_code);
      if (!studentIdTaken) {
        return { student_id_code, username };
      }
    }
  };
}

export async function executeTransaction<T>(db: DatabaseInterface, callback: (tx: any) => T): Promise<T> {
  const transaction = db.transaction(callback as any);
  if (typeof transaction === 'function') {
    return transaction() as T;
  }
  return await transaction as T;
}
