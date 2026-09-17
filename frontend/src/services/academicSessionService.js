import api from "./api";

export const createAcademicSession = (data) => api.post("/academic-sessions", data);

export const getAllAcademicSessions = (params = {}) =>
  api.get("/academic-sessions", { params });

export const getActiveAcademicSession = (school) =>
  api.get("/academic-sessions/active", { params: school ? { school } : {} });

export const getAcademicSessionById = (id) => api.get(`/academic-sessions/${id}`);

export const updateAcademicSession = (id, data) =>
  api.patch(`/academic-sessions/${id}`, data);

export const activateAcademicSession = (id) =>
  api.patch(`/academic-sessions/${id}/activate`);

export const archiveAcademicSession = (id) =>
  api.patch(`/academic-sessions/${id}/archive`);

export const unarchiveAcademicSession = (id) =>
  api.patch(`/academic-sessions/${id}/unarchive`);

export const deleteAcademicSession = (id) => api.delete(`/academic-sessions/${id}`);