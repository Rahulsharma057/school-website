import api from "./api";

export const getSchool = () => api.get("/school");
export const getSchoolPublicInfo = () => api.get("/school/public");
export const createSchool = (data) => api.post("/school", data);
export const updateSchool = (data) => api.patch("/school", data);
export const getSchoolMetadata = () => api.get("/school/metadata");
export const updateSchoolMetadata = (data) => api.patch("/school/metadata", data);