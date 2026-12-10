import api from "./api";

// ======================================================
// CREATE TEACHER
// ======================================================

export const createTeacher = (data) => {
  return api.post("/teachers", data);
};

// ======================================================
// MY PROFILE
// ======================================================

export const getMyTeacherProfile = () => {
  return api.get("/teachers/my-profile");
};

// ======================================================
// MY DOCUMENTS (teacher self-service)
// FIX: uploadMyTeacherDocument's FormData must now include a
// `documentType` field (aadharCard, panCard, resume,
// degreeCertificates, experienceCertificates, offerLetter,
// joiningLetter, appointmentLetter, otherDocuments) plus
// `documentName` when documentType is "otherDocuments" — the backend
// no longer accepts a bare file with no type.
//
// deleteMyTeacherDocument now takes documentType (+ documentId for the
// array-based types) instead of just a documentId, matching the new
// route shape.
// ======================================================

export const getMyTeacherDocuments = () => {
  return api.get("/teachers/my-profile/documents");
};

export const uploadMyTeacherDocument = (formData) => {
  return api.post("/teachers/my-profile/documents", formData);
};

export const deleteMyTeacherDocument = (documentType, documentId) => {
  const path = documentId
    ? `/teachers/my-profile/documents/${documentType}/${documentId}`
    : `/teachers/my-profile/documents/${documentType}`;

  return api.delete(path);
};

// ======================================================
// ALL TEACHERS
// ======================================================

export const getAllTeachers = () => {
  return api.get("/teachers");
};

// ======================================================
// ADMIN - IMPORT TEACHERS FROM EXCEL
// ======================================================

export const importTeachers = (formData) => {
  return api.post("/teachers/import", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

// ======================================================
// ADMIN - EXPORT TEACHERS TO EXCEL
// ======================================================

export const exportTeachers = (params = {}) => {
  return api.get("/teachers/export", {
    params: {
      ...(params.search?.trim() ? { search: params.search.trim() } : {}),
      ...(params.schoolId ? { schoolId: params.schoolId } : {}),
      ...(params.status ? { status: params.status } : {}),
    },
    responseType: "blob",
  });
};

// ======================================================
// GET TEACHER BY ID
// ======================================================

export const getTeacherById = (teacherId) => {
  return api.get(`/teachers/${teacherId}`);
};

// ======================================================
// TEACHER SELF UPDATE
// ======================================================

export const updateMyTeacherProfile = (data) => {
  return api.patch("/teachers/my-profile", data);
};

// ======================================================
// TEACHER PROFILE PHOTO
// ======================================================

export const uploadMyTeacherProfilePhoto = (formData) => {
  return api.post("/teachers/me/profile-photo", formData);
};

// ======================================================
// ADMIN UPDATE
// ======================================================

export const updateTeacherByAdmin = (teacherId, data) => {
  return api.patch(`/teachers/${teacherId}`, data);
};

// ======================================================
// ADMIN DOCUMENT UPLOAD
// ======================================================

export const uploadTeacherDocument = (teacherId, formData) => {
  return api.post(`/teachers/${teacherId}/documents`, formData);
};

// ======================================================
// ADMIN DOCUMENT DELETE
// ======================================================

export const deleteTeacherDocument = (teacherId, documentType, documentId) => {
  const path = documentId
    ? `/teachers/${teacherId}/documents/${documentType}/${documentId}`
    : `/teachers/${teacherId}/documents/${documentType}`;

  return api.delete(path);
};