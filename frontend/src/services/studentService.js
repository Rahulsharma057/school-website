import api from "./api";

// ======================================================
// CREATE STUDENT
// ======================================================

export const createStudent = (data) => {
  return api.post("/students", data);
};

// ======================================================
// ADMIN - UPDATE STUDENT CREDENTIALS
// ======================================================

export const updateStudentCredentials = (studentId, data) => {
  return api.patch(`/students/${studentId}/credentials`, data);
};

// ======================================================
// MY PROFILE
// ======================================================

export const getMyStudentProfile = () => {
  return api.get("/students/my-profile");
};

export const updateMyStudentProfile = (data) => {
  return api.patch("/students/my-profile", data);
};

export const uploadMyStudentProfilePhoto = (formData) => {
  return api.post("/students/me/profile-photo", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

export const downloadMyStudentProfilePdf = () => {
  return api.get("/students/my-profile/download", {
    responseType: "blob",
  });
};

// ======================================================
// MY DOCUMENTS
// ======================================================

export const getMyStudentDocuments = () => {
  return api.get("/students/my-profile/documents");
};

export const uploadMyStudentDocument = (formData) => {
  return api.post("/students/my-profile/documents", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

export const deleteMyStudentDocument = (documentId) => {
  return api.delete(`/students/my-profile/documents/${documentId}`);
};

// ======================================================
// ADMIN - GET ALL STUDENTS
// SERVER-SIDE PAGINATION
// ======================================================

export const getStudents = (params = {}) => {
  const page = Math.max(Number(params.page) || 1, 1);

  const limit = Math.min(Math.max(Number(params.limit) || 20, 1), 100);

  return api.get("/students", {
    params: {
      page,
      limit,

      ...(params.search?.trim() ? { search: params.search.trim() } : {}),

      ...(params.classId ? { classId: params.classId } : {}),

      ...(params.status ? { status: params.status } : {}),

      ...(params.institutionType
        ? { institutionType: params.institutionType }
        : {}),

      ...(params.academicYear
        ? { academicYear: params.academicYear }
        : {}),
    },
  });
};

// ======================================================
// ADMIN - STUDENTS BY CLASS
// SERVER-SIDE PAGINATION
// GET /students/by-class/:classId
// ======================================================

export const getStudentsByClass = (classId, params = {}) => {
  if (!classId) {
    throw new Error("Class ID is required");
  }

  const page = Math.max(Number(params.page) || 1, 1);

  const limit = Math.min(Math.max(Number(params.limit) || 20, 1), 100);

  return api.get(`/students/by-class/${classId}`, {
    params: {
      page,
      limit,

      ...(params.search?.trim() ? { search: params.search.trim() } : {}),

      ...(params.status ? { status: params.status } : {}),

      ...(params.academicYear
        ? { academicYear: params.academicYear }
        : {}),

      ...(params.section ? { section: params.section } : {}),

      ...(params.all ? { all: "true" } : {}),
    },
  });
};

// ======================================================
// ADMIN - STUDENTS BY PROGRAM (COLLEGE)
// GET /students/program/:programId
// ======================================================

export const getStudentsByProgram = (programId, params = {}) => {
  if (!programId) {
    throw new Error("Program ID is required");
  }

  return api.get(`/students/program/${programId}`, {
    params: {
      ...(params.currentSemester
        ? { currentSemester: params.currentSemester }
        : {}),

      ...(params.academicYear
        ? { academicYear: params.academicYear }
        : {}),

      ...(params.status ? { status: params.status } : {}),
    },
  });
};

// ======================================================
// ADMIN - STUDENT STATISTICS
// GET /students/statistics
// ======================================================
//
// Gives:
// - total school students
// - active students
// - left students
// - graduated students
// - class-wise totals
// - Aadhaar completion stats
// - missing document counts
//
// Optional filter:
// academicYear
// ======================================================

export const getStudentStatistics = (params = {}) => {
  return api.get("/students/statistics", {
    params: {
      ...(params.academicYear
        ? { academicYear: params.academicYear }
        : {}),
    },
  });
};

// ======================================================
// ADMIN - MISSING DOCUMENT REPORT
// GET /students/missing-documents?type=BIRTH_CERTIFICATE
// ======================================================
//
// type = one of StudentProfile.DOCUMENT_TYPES
// (BIRTH_CERTIFICATE | TRANSFER_CERTIFICATE | MARKSHEET |
//  CASTE_CERTIFICATE | MEDICAL_CERTIFICATE) — "OTHER" not allowed
// ======================================================

export const getStudentsMissingDocument = (params = {}) => {
  const page = Math.max(Number(params.page) || 1, 1);

  const limit = Math.min(Math.max(Number(params.limit) || 20, 1), 100);

  return api.get("/students/missing-documents", {
    params: {
      page,
      limit,
      type: params.type,

      ...(params.classId ? { classId: params.classId } : {}),

      ...(params.academicYear
        ? { academicYear: params.academicYear }
        : {}),
    },
  });
};

// ======================================================
// ADMIN - MISSING AADHAR REPORT
// GET /students/missing-aadhar?type=NUMBER|FRONT|BACK|ANY
// ======================================================

export const getStudentsMissingAadhar = (params = {}) => {
  const page = Math.max(Number(params.page) || 1, 1);

  const limit = Math.min(Math.max(Number(params.limit) || 20, 1), 100);

  return api.get("/students/missing-aadhar", {
    params: {
      page,
      limit,
      type: params.type || "ANY",

      ...(params.classId ? { classId: params.classId } : {}),
    },
  });
};

// ======================================================
// ADMIN - SINGLE STUDENT
// ======================================================

export const getStudentById = (studentId) => {
  return api.get(`/students/${studentId}`);
};

// ======================================================
// ADMIN - UPDATE STUDENT
// ======================================================

export const updateStudentByAdmin = (studentId, data) => {
  return api.patch(`/students/${studentId}`, data);
};

// ======================================================
// ADMIN - DELETE STUDENT
// ======================================================

export const deleteStudent = (studentId) => {
  return api.delete(`/students/${studentId}`);
};

// ======================================================
// ADMIN - AADHAR
// ======================================================

export const uploadStudentAadhar = (studentId, formData) => {
  return api.post(`/students/${studentId}/aadhar`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

// ======================================================
// ADMIN - OTHER DOCUMENTS
// ======================================================

export const uploadStudentDocument = (studentId, formData) => {
  return api.post(`/students/${studentId}/documents`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

// ======================================================
// ADMIN - DELETE DOCUMENT
// ======================================================

export const deleteStudentDocument = (studentId, documentId) => {
  return api.delete(`/students/${studentId}/documents/${documentId}`);
};

// ======================================================
// ADMIN - STUDENT PROFILE PDF
// ======================================================

export const downloadStudentProfilePdf = (studentId) => {
  return api.get(`/students/${studentId}/download`, {
    responseType: "blob",
  });
};

// ======================================================
// ADMIN - LIFECYCLE
// ======================================================

export const markStudentLeft = (studentProfileId, reason = "") => {
  return api.patch(`/students/${studentProfileId}/mark-left`, {
    reason: reason?.trim() || "",
  });
};

export const reactivateStudent = (studentProfileId) => {
  return api.patch(`/students/${studentProfileId}/reactivate`);
};

export const getLeftStudents = () => {
  return api.get("/students/left");
};

// ======================================================
// ADMIN - IMPORT STUDENTS FROM EXCEL
// ======================================================

export const importStudents = (formData) => {
  return api.post("/students/import", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

// ======================================================
// ADMIN - VERIFY / UNVERIFY STUDENT PROFILE
// ======================================================

export const verifyStudentProfile = (studentId) => {
  return api.patch(`/students/${studentId}/verify`);
};

export const unverifyStudentProfile = (studentId) => {
  return api.patch(`/students/${studentId}/unverify`);
};

// ======================================================
// ADMIN - EXPORT STUDENTS TO EXCEL
// ======================================================

export const exportStudents = (params = {}) => {
  return api.get("/students/export", {
    params: {
      ...(params.search?.trim() ? { search: params.search.trim() } : {}),

      ...(params.classId ? { classId: params.classId } : {}),

      ...(params.sectionId ? { sectionId: params.sectionId } : {}),

      ...(params.status ? { status: params.status } : {}),

      ...(params.institutionType
        ? { institutionType: params.institutionType }
        : {}),

      ...(params.academicYear
        ? { academicYear: params.academicYear }
        : {}),
    },

    responseType: "blob",
  });
};

export const uploadMyStudentAadhar = (formData) => {
  return api.post("/students/my-profile/aadhar", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};