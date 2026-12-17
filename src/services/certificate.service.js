const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');

const { query, withTransaction } = require('../config/database');
const env = require('../config/environment');
const HttpError = require('../utils/http-error');
const { createOpaqueToken } = require('../utils/security');
const pagination = require('../utils/pagination');
const uploadService = require('./upload.service');

// ======================================================
// RENDER CERTIFICATE PDF
// ======================================================

async function renderCertificate({
  code,
  learnerName,
  courseTitle,
  issuedAt
}) {
  const verificationUrl = (
    process.env.CERTIFICATE_PUBLIC_BASE_URL ||
    `http://localhost:${env.port}`
  ).replace(/\/$/, '') +
    `/api/certificates/verify/${encodeURIComponent(code)}`;

  const qrData = await QRCode.toDataURL(verificationUrl, {
    margin: 1,
    width: 180
  });

  const qr = Buffer.from(
    qrData.split(',')[1],
    'base64'
  );

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margin: 55
    });

    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));

    doc.on('end', () => {
      resolve(Buffer.concat(chunks));
    });

    doc.on('error', reject);

    try {
      doc.rect(25, 25, 790, 545)
        .lineWidth(2)
        .stroke('#1e3a8a');

      doc.fontSize(15)
        .fillColor('#334155')
        .text('INTERACTIVE E-LEARNING PLATFORM', {
          align: 'center'
        });

      doc.moveDown(1.5);

      doc.fontSize(34)
        .fillColor('#0f172a')
        .text('CERTIFICATE OF COMPLETION', {
          align: 'center'
        });

      doc.moveDown(1.5);

      doc.fontSize(17)
        .fillColor('#475569')
        .text('This certificate is proudly presented to', {
          align: 'center'
        });

      doc.moveDown(0.8);

      doc.fontSize(30)
        .fillColor('#1d4ed8')
        .text(learnerName, {
          align: 'center'
        });

      doc.moveDown(0.8);

      doc.fontSize(17)
        .fillColor('#475569')
        .text('for successfully completing the course', {
          align: 'center'
        });

      doc.moveDown(0.5);

      doc.fontSize(24)
        .fillColor('#0f172a')
        .text(courseTitle, {
          align: 'center'
        });

      doc.moveDown(1.1);

      doc.fontSize(12)
        .fillColor('#64748b')
        .text(
          `Issued: ${new Date(issuedAt).toLocaleDateString(
            'en-US',
            { timeZone: 'UTC' }
          )}`,
          { align: 'center' }
        );

      doc.fontSize(10)
        .text(`Certificate ID: ${code}`, {
          align: 'center'
        });

      doc.image(qr, 700, 420, {
        width: 75,
        height: 75
      });

      doc.fontSize(8)
        .text('Scan to verify', 690, 500, {
          width: 95,
          align: 'center'
        });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

// ======================================================
// UPLOAD CERTIFICATE PDF
// ======================================================

async function uploadCertificatePdf(pdfBuffer, code) {
  return uploadService.uploadToCloudinary(
    {
      buffer: pdfBuffer,
      originalname: `certificate-${code}.pdf`,
      mimetype: 'application/pdf'
    },
    {
      folder: 'edulearn/certificates',
      resourceType: 'raw',
      deliveryType: 'authenticated'
    }
  );
}

// ======================================================
// LIST ALL CERTIFICATES (ADMINISTRATOR)
// ======================================================

async function listAll(filters = {}, user) {
  if (!user || user.role_key !== 'administrator') {
    throw new HttpError(
      403,
      'Only administrators can list all platform certificates.'
    );
  }

  const { limit, offset } = pagination(filters);
  const where = [];
  const params = [];

  if (filters.status === 'valid') {
    where.push('ce.revoked_at IS NULL');
  } else if (filters.status === 'revoked') {
    where.push('ce.revoked_at IS NOT NULL');
  }

  if (filters.q && String(filters.q).trim()) {
    const search = `%${String(filters.q).trim()}%`;
    where.push(
      '(ce.verification_code LIKE ? OR c.title LIKE ? OR u.email LIKE ? OR u.first_name LIKE ? OR u.last_name LIKE ? OR u.display_name LIKE ?)'
    );
    params.push(search, search, search, search, search, search);
  }

  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const items = await query(
    `SELECT
       ce.certificate_id,
       ce.enrollment_id,
       ce.student_id,
       ce.course_id,
       ce.verification_code,
       ce.file_url,
       ce.issued_at,
       ce.revoked_at,
       ce.revoked_reason,
       c.title AS course_title,
       u.email AS learner_email,
       COALESCE(
         u.display_name,
         CONCAT(u.first_name, ' ', u.last_name)
       ) AS learner_name
     FROM certificates ce
     JOIN courses c ON c.course_id = ce.course_id
     JOIN users u ON u.user_id = ce.student_id
     ${clause}
     ORDER BY ce.issued_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const [count] = await query(
    `SELECT COUNT(*) AS total
     FROM certificates ce
     JOIN courses c ON c.course_id = ce.course_id
     JOIN users u ON u.user_id = ce.student_id
     ${clause}`,
    params
  );

  return {
    items,
    pagination: {
      limit,
      offset,
      total: Number(count?.total || 0)
    }
  };
}

// ======================================================
// ISSUE CERTIFICATE
// ======================================================

async function issue(enrollmentId, user) {
  if (!['student', 'administrator'].includes(user.role_key)) {
    throw new HttpError(
      403,
      'Only students or administrators can request certificates.'
    );
  }

  const normalizedEnrollmentId = Number(enrollmentId);

  if (
    !Number.isSafeInteger(normalizedEnrollmentId) ||
    normalizedEnrollmentId <= 0
  ) {
    throw new HttpError(
      400,
      'Invalid enrollment ID.'
    );
  }

  const issuance = await withTransaction(async (connection) => {
    const [enrollmentRows] = await connection.execute(
      `SELECT
         e.enrollment_id,
         e.student_id,
         e.course_id,
         e.status,
         e.progress_percent,
         u.first_name,
         u.last_name,
         u.display_name,
         c.title AS course_title
       FROM enrollments e
       JOIN users u ON u.user_id = e.student_id
       JOIN courses c ON c.course_id = e.course_id
       WHERE e.enrollment_id = ?
         AND e.student_id = ?
       LIMIT 1
       FOR UPDATE`,
      [
        normalizedEnrollmentId,
        user.user_id
      ]
    );

    if (!enrollmentRows.length) {
      throw new HttpError(
        404,
        'Enrollment not found.'
      );
    }

    const enrollment = enrollmentRows[0];

    const [existingRows] = await connection.execute(
      `SELECT *
       FROM certificates
       WHERE enrollment_id = ?
       LIMIT 1`,
      [normalizedEnrollmentId]
    );

    if (existingRows.length) {
      return {
        enrollment,
        certificate: existingRows[0]
      };
    }

    const [settingRows] = await connection.execute(
      `SELECT setting_value
       FROM platform_settings
       WHERE setting_key = ?
       LIMIT 1`,
      ['certificate.min_course_progress_percent']
    );

    const rawRequiredProgress =
      settingRows[0]?.setting_value;

    const requiredProgress =
      rawRequiredProgress == null ||
      String(rawRequiredProgress).trim() === ''
        ? 100
        : Number(rawRequiredProgress);

    if (
      !Number.isFinite(requiredProgress) ||
      requiredProgress < 0 ||
      requiredProgress > 100
    ) {
      throw new HttpError(
        500,
        'Certificate progress configuration is invalid.'
      );
    }

    if (
      enrollment.status !== 'completed' ||
      Number(enrollment.progress_percent) < requiredProgress
    ) {
      throw new HttpError(
        409,
        'Complete the course before requesting a certificate.'
      );
    }

    const [finalQuizzes] = await connection.execute(
      `SELECT quiz_id
       FROM quizzes
       WHERE course_id = ?
         AND is_final_assessment = 1
         AND status = 'published'`,
      [enrollment.course_id]
    );

    if (finalQuizzes.length) {
      const [passedRows] = await connection.execute(
        `SELECT COUNT(DISTINCT qa.quiz_id) AS passed_count
         FROM quiz_attempts qa
         JOIN quizzes q ON q.quiz_id = qa.quiz_id
         WHERE qa.student_id = ?
           AND qa.enrollment_id = ?
           AND qa.status = 'graded'
           AND qa.passed = 1
           AND q.course_id = ?
           AND q.is_final_assessment = 1
           AND q.status = 'published'`,
        [
          user.user_id,
          normalizedEnrollmentId,
          enrollment.course_id
        ]
      );

      if (
        Number(passedRows[0]?.passed_count || 0) <
        finalQuizzes.length
      ) {
        throw new HttpError(
          409,
          'Pass all published final assessments for this course before requesting a certificate.'
        );
      }
    }

    const code = createOpaqueToken(24);

    const [insertResult] = await connection.execute(
      `INSERT INTO certificates
       (
         enrollment_id,
         student_id,
         course_id,
         verification_code
       )
       VALUES (?, ?, ?, ?)`,
      [
        normalizedEnrollmentId,
        user.user_id,
        enrollment.course_id,
        code
      ]
    );

    const [certificateRows] = await connection.execute(
      `SELECT *
       FROM certificates
       WHERE certificate_id = ?
       LIMIT 1`,
      [insertResult.insertId]
    );

    if (!certificateRows.length) {
      throw new HttpError(
        500,
        'Certificate record could not be created.'
      );
    }

    return {
      enrollment,
      certificate: certificateRows[0]
    };
  });

  const { enrollment } = issuance;
  let certificate = issuance.certificate;

  if (certificate.revoked_at) {
    throw new HttpError(
      409,
      'This certificate has been revoked.'
    );
  }

  if (!certificate.cloudinary_public_id) {
    let uploadedFile = null;

    try {
      const pdfBuffer = await renderCertificate({
        code: certificate.verification_code,
        learnerName:
          enrollment.display_name ||
          `${enrollment.first_name} ${enrollment.last_name}`,
        courseTitle: enrollment.course_title,
        issuedAt: certificate.issued_at
      });

      uploadedFile = await uploadCertificatePdf(
        pdfBuffer,
        certificate.verification_code
      );

      const updateResult = await query(
        `UPDATE certificates
         SET file_url = ?,
             cloudinary_public_id = ?,
             cloudinary_resource_type = ?,
             cloudinary_delivery_type = ?
         WHERE certificate_id = ?
           AND revoked_at IS NULL
           AND cloudinary_public_id IS NULL`,
        [
          uploadedFile.secureUrl,
          uploadedFile.publicId,
          uploadedFile.resourceType,
          uploadedFile.deliveryType,
          certificate.certificate_id
        ]
      );

      if (updateResult.affectedRows === 1) {
        certificate.file_url = uploadedFile.secureUrl;
        certificate.cloudinary_public_id = uploadedFile.publicId;
        certificate.cloudinary_resource_type = uploadedFile.resourceType;
        certificate.cloudinary_delivery_type = uploadedFile.deliveryType;
        uploadedFile = null;
      } else {
        await uploadService.deleteFromCloudinary(
          uploadedFile.publicId,
          uploadedFile.resourceType,
          uploadedFile.deliveryType
        );

        uploadedFile = null;

        const latestRows = await query(
          `SELECT *
           FROM certificates
           WHERE certificate_id = ?
           LIMIT 1`,
          [certificate.certificate_id]
        );

        if (!latestRows.length) {
          throw new HttpError(
            404,
            'Certificate not found.'
          );
        }

        certificate = latestRows[0];

        if (certificate.revoked_at) {
          throw new HttpError(
            409,
            'This certificate has been revoked.'
          );
        }

        if (!certificate.cloudinary_public_id) {
          certificate.pdf_generation_warning =
            'Certificate record exists, but PDF storage could not be completed. Retry the request.';
        }
      }
    } catch (error) {
      if (uploadedFile?.publicId) {
        try {
          await uploadService.deleteFromCloudinary(
            uploadedFile.publicId,
            uploadedFile.resourceType,
            uploadedFile.deliveryType
          );
        } catch (cleanupError) {
          console.error(
            'Certificate Cloudinary cleanup failed:',
            cleanupError.message
          );
        }
      }

      if (error instanceof HttpError && error.statusCode === 409) {
        throw error;
      }

      console.error(
        'Certificate PDF generation/upload failed:',
        error.message
      );

      certificate.pdf_generation_warning =
        'Certificate record exists, but PDF generation or upload failed. Retry the request after checking the server configuration.';
    }
  }

  return certificate;
}

// ======================================================
// GET MY CERTIFICATES
// ======================================================

async function mine(user) {
  if (!['student', 'administrator'].includes(user.role_key)) {
    throw new HttpError(
      403,
      'Only students or administrators can view their own certificates.'
    );
  }

  return query(
    `SELECT
       ce.certificate_id,
       ce.course_id,
       ce.enrollment_id,
       ce.verification_code,
       ce.file_url,
       ce.issued_at,
       ce.revoked_at,
       c.title AS course_title
     FROM certificates ce
     JOIN courses c ON c.course_id = ce.course_id
     WHERE ce.student_id = ?
     ORDER BY ce.issued_at DESC`,
    [user.user_id]
  );
}

// ======================================================
// VERIFY CERTIFICATE
// ======================================================

async function verify(code) {
  if (
    typeof code !== 'string' ||
    code.length < 32 ||
    code.length > 64
  ) {
    throw new HttpError(
      400,
      'Invalid certificate verification code.'
    );
  }

  const rows = await query(
    `SELECT
       ce.verification_code,
       ce.issued_at,
       ce.revoked_at,
       c.title AS course_title,
       COALESCE(
         u.display_name,
         CONCAT(u.first_name, ' ', u.last_name)
       ) AS learner_name
     FROM certificates ce
     JOIN courses c ON c.course_id = ce.course_id
     JOIN users u ON u.user_id = ce.student_id
     WHERE ce.verification_code = ?
     LIMIT 1`,
    [code]
  );

  if (!rows.length) {
    return {
      valid: false,
      status: 'not_found'
    };
  }

  const row = rows[0];

  return {
    valid: !row.revoked_at,
    status: row.revoked_at ? 'revoked' : 'valid',
    certificate: {
      learner_name: row.learner_name,
      course_title: row.course_title,
      issued_at: row.issued_at,
      verification_code: row.verification_code
    }
  };
}

// ======================================================
// REVOKE CERTIFICATE
// ======================================================

async function revoke(certificateId, reason, user) {
  if (user.role_key !== 'administrator') {
    throw new HttpError(
      403,
      'Only administrators can revoke certificates.'
    );
  }

  const normalizedCertificateId = Number(certificateId);

  if (
    !Number.isSafeInteger(normalizedCertificateId) ||
    normalizedCertificateId <= 0
  ) {
    throw new HttpError(
      400,
      'Invalid certificate ID.'
    );
  }

  if (
    reason != null &&
    (
      typeof reason !== 'string' ||
      reason.length > 500
    )
  ) {
    throw new HttpError(
      400,
      'Invalid certificate revocation reason.'
    );
  }

  const normalizedReason =
    reason && reason.trim()
      ? reason.trim()
      : 'Revoked by administrator.';

  const result = await query(
    `UPDATE certificates
     SET revoked_at = UTC_TIMESTAMP(),
         revoked_reason = ?
     WHERE certificate_id = ?
       AND revoked_at IS NULL`,
    [
      normalizedReason,
      normalizedCertificateId
    ]
  );

  if (!result.affectedRows) {
    throw new HttpError(
      404,
      'Certificate not found or already revoked.'
    );
  }

  return {
    revoked: true
  };
}

// ======================================================
// DOWNLOAD CERTIFICATE PDF
// ======================================================

async function download(certificateId, user) {
  if (!['student', 'administrator'].includes(user.role_key)) {
    throw new HttpError(
      403,
      'Only students or administrators can download certificates.'
    );
  }

  const normalizedCertificateId = Number(certificateId);

  if (
    !Number.isSafeInteger(normalizedCertificateId) ||
    normalizedCertificateId <= 0
  ) {
    throw new HttpError(
      400,
      'Invalid certificate ID.'
    );
  }

  const rows =
    user.role_key === 'administrator'
      ? await query(
          `SELECT
             certificate_id,
             student_id,
             verification_code,
             cloudinary_public_id,
             cloudinary_resource_type,
             cloudinary_delivery_type,
             revoked_at
           FROM certificates
           WHERE certificate_id = ?
           LIMIT 1`,
          [normalizedCertificateId]
        )
      : await query(
          `SELECT
             certificate_id,
             student_id,
             verification_code,
             cloudinary_public_id,
             cloudinary_resource_type,
             cloudinary_delivery_type,
             revoked_at
           FROM certificates
           WHERE certificate_id = ?
             AND student_id = ?
           LIMIT 1`,
          [normalizedCertificateId, user.user_id]
        );

  if (!rows.length) {
    throw new HttpError(
      404,
      'Certificate not found.'
    );
  }

  const certificate = rows[0];

  if (certificate.revoked_at) {
    throw new HttpError(
      409,
      'This certificate has been revoked.'
    );
  }

  if (
    !certificate.cloudinary_public_id ||
    certificate.cloudinary_resource_type !== 'raw' ||
    certificate.cloudinary_delivery_type !== 'authenticated'
  ) {
    throw new HttpError(
      404,
      'Certificate PDF is not available.'
    );
  }

  const downloadUrl = uploadService.createPrivateDownloadUrl(
    certificate.cloudinary_public_id,
    'pdf',
    'raw'
  );

  return {
    certificate_id: certificate.certificate_id,
    filename: `certificate-${certificate.verification_code}.pdf`,
    download_url: downloadUrl,
    expires_in: 300
  };
}

// ======================================================
// EXPORTS
// ======================================================

module.exports = {
  listAll,
  issue,
  mine,
  verify,
  revoke,
  download
};