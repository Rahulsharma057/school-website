import api from "./api";

// =====================================================
// GET CLASS STUDENTS FOR PROMOTION
// Requires an explicit academic session (and section, if the class
// has sections) — students are resolved from their current
// StudentEnrollment, not just "whoever's profile points at this class".
// =====================================================

export const getClassStudentsForPromotion = (
  classId,
  { academicSessionId, sectionId } = {},
) => {
  return api.get(`/promotions/class/${classId}/students`, {
    params: {
      academicSessionId,
      ...(sectionId ? { sectionId } : {}),
    },
  });
};

// =====================================================
// GET PROMOTION RESULT
// =====================================================

export const getPromotionResult = ({ classId, academicSessionId } = {}) => {
  return api.get("/promotions/result", {
    params: {
      classId,
      academicSessionId,
    },
  });
};

// =====================================================
// BULK PROMOTE
// =====================================================

export const bulkPromote = (data) => {
  return api.post("/promotions/bulk-promote", data);
};

// =====================================================
// MY ACADEMIC HISTORY
// =====================================================

export const getMyAcademicHistory = () => {
  return api.get("/promotions/history/me");
};

// =====================================================
// STUDENT ACADEMIC HISTORY
// =====================================================

export const getStudentAcademicHistory = (studentId) => {
  return api.get(`/promotions/history/${studentId}`);
};
