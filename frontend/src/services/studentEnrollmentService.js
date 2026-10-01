import api from "./api";

// Uses the shared axios instance (same baseURL/credentials/401-redirect
// as every other service) instead of its own separate client — the
// previous version pointed at NEXT_PUBLIC_BASE_URL, which is never
// defined anywhere in this project, and at the wrong route prefix
// (/student-enrollments instead of /enrollments), so every call here
// silently 404'd against the Next.js app itself.

export const getStudentEnrollments = (params = {}) => api.get("/enrollments", { params });

export const getStudentEnrollmentById = (id) => api.get(`/enrollments/${id}`);

export const getEnrollmentsByStudent = (studentId) => api.get(`/enrollments/student/${studentId}`);

export const getClassEnrollments = (sessionId, classId, params = {}) =>
  api.get(`/enrollments/session/${sessionId}/class/${classId}`, { params });

export const createStudentEnrollment = (payload) => api.post("/enrollments", payload);

export const updateStudentEnrollment = (id, payload) => api.patch(`/enrollments/${id}`, payload);

export const updateEnrollmentStatus = (id, payload) => api.patch(`/enrollments/${id}/status`, payload);

export const transferStudentEnrollment = (id, payload) => api.patch(`/enrollments/${id}/transfer`, payload);

export const deleteStudentEnrollment = (id) => api.delete(`/enrollments/${id}`);
