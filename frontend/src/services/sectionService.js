import api from "./api";

// Get all sections
export const getAllSections = (params = {}) => {
  return api.get("/sections", { params });
};

// Get sections of a particular class
export const getSectionsByClass = (classId) => {
  return api.get(`/sections/class/${classId}`);
};

// Get single section
export const getSectionById = (id) => {
  return api.get(`/sections/${id}`);
};

// Create section
export const createSection = (data) => {
  return api.post("/sections", data);
};

// Update section
export const updateSection = (id, data) => {
  return api.patch(`/sections/${id}`, data);
};

// Delete section
export const deleteSection = (id) => {
  return api.delete(`/sections/${id}`);
};