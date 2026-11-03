"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { toast } from "react-toastify";

import {
  createStudent,
  getStudents,
  getStudentsByClass,
  getStudentsByProgram,
  updateStudentCredentials,
  getMyStudentProfile,
  updateMyStudentProfile,
  uploadMyStudentAadhar,
  getStudentStatistics,
  getStudentsMissingDocument,
  getStudentsMissingAadhar,
  getStudentById,
  updateStudentByAdmin,
  deleteStudent,
  uploadStudentAadhar,
  uploadStudentDocument,
  deleteStudentDocument,
  downloadStudentProfilePdf,
  downloadMyStudentProfilePdf,
  uploadMyStudentProfilePhoto,
  getMyStudentDocuments,
  uploadMyStudentDocument,
  deleteMyStudentDocument,
  markStudentLeft,
  reactivateStudent,
  getLeftStudents,
  verifyStudentProfile,
  unverifyStudentProfile,
  importStudents,
  exportStudents,
} from "@/services/studentService";

// ======================================================
// QUERY KEYS
// ======================================================

export const studentKeys = {
  all: ["students"],

  lists: () => [...studentKeys.all, "list"],

  list: (params = {}) => [
    ...studentKeys.lists(),
    {
      page: Number(params.page) || 1,
      limit: Number(params.limit) || 20,
      search: params.search || "",
      classId: params.classId || "",
      status: params.status || "",
      institutionType: params.institutionType || "",
      academicYear: params.academicYear || "",
    },
  ],

  byClass: (classId, params = {}) => [
    ...studentKeys.all,
    "by-class",
    classId,
    {
      page: Number(params.page) || 1,
      limit: Number(params.limit) || 20,
      search: params.search || "",
      status: params.status || "",
      academicYear: params.academicYear || "",
    },
  ],

  byProgram: (programId, params = {}) => [
    ...studentKeys.all,
    "by-program",
    programId,
    {
      currentSemester: params.currentSemester || "",
      academicYear: params.academicYear || "",
      status: params.status || "",
    },
  ],

  profile: (studentId) => [...studentKeys.all, "profile", studentId],

  me: ["students", "me"],

  myDocuments: ["students", "me", "documents"],

  left: () => [...studentKeys.all, "left"],

  statistics: (params = {}) => [
    ...studentKeys.all,
    "statistics",
    {
      academicYear: params.academicYear || "",
    },
  ],

  missingDocuments: (params = {}) => [
    ...studentKeys.all,
    "missing-documents",
    {
      page: Number(params.page) || 1,
      limit: Number(params.limit) || 20,
      type: params.type || "",
      classId: params.classId || "",
      academicYear: params.academicYear || "",
    },
  ],

  missingAadhar: (params = {}) => [
    ...studentKeys.all,
    "missing-aadhar",
    {
      page: Number(params.page) || 1,
      limit: Number(params.limit) || 20,
      type: params.type || "ANY",
      classId: params.classId || "",
    },
  ],
};

// ======================================================
// ERROR HELPER
// ======================================================

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
}

// ======================================================
// ERROR HELPER — BLOB RESPONSES
//
// Endpoints using { responseType: "blob" } (PDF/XLSX downloads)
// still return a Blob body on error responses, even when the
// server sent JSON. getErrorMessage() can't read into a Blob
// synchronously, so it silently falls back to the generic
// message. This variant parses the blob first, then falls back
// to getErrorMessage() for the non-blob case.
//
// Kept separate (async) instead of changing getErrorMessage()
// itself, since that helper is called synchronously in ~20
// other onError handlers in this file.
// ======================================================

async function getBlobErrorMessage(error, fallback) {
  const data = error?.response?.data;

  if (typeof Blob !== "undefined" && data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text);
      return parsed?.message || parsed?.error || fallback;
    } catch {
      // Not a JSON blob (e.g. an actual partial PDF/xlsx stream) — fall through.
    }
  }

  return getErrorMessage(error, fallback);
}

// ======================================================
// BLOB DOWNLOAD
// ======================================================

function triggerBlobDownload(blob, filename) {
  if (!blob || typeof window === "undefined") {
    return;
  }

  const url = window.URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  link.style.display = "none";

  document.body.appendChild(link);

  link.click();

  link.remove();

  setTimeout(() => {
    window.URL.revokeObjectURL(url);
  }, 1000);
}

// ======================================================
// SAFE FILE NAME
// ======================================================

function safeFilename(value = "student") {
  return (
    String(value)
      .trim()
      .replace(/[^a-z0-9]+/gi, "_")
      .replace(/^_+|_+$/g, "")
      .toLowerCase() || "student"
  );
}

// ======================================================
// INVALIDATE HELPERS
// ======================================================

function invalidateByClassLists(queryClient) {
  queryClient.invalidateQueries({
    predicate: (query) =>
      query.queryKey?.[0] === "students" && query.queryKey?.[1] === "by-class",
  });
}

function invalidateMissingReports(queryClient) {
  queryClient.invalidateQueries({
    predicate: (query) =>
      query.queryKey?.[0] === "students" &&
      (query.queryKey?.[1] === "missing-documents" ||
        query.queryKey?.[1] === "missing-aadhar"),
  });
}

function invalidateStudentData(queryClient) {
  queryClient.invalidateQueries({ queryKey: studentKeys.lists() });
  invalidateByClassLists(queryClient);
  queryClient.invalidateQueries({ queryKey: studentKeys.statistics() });
  invalidateMissingReports(queryClient);
}

// ======================================================
// CREATE STUDENT
// ======================================================

export function useCreateStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createStudent,

    onSuccess: () => {
      toast.success("Student created successfully");
      invalidateStudentData(queryClient);
    },

    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to create student"));
    },
  });
}

// ======================================================
// MY PROFILE
// ======================================================

export function useMyStudentProfile(options = {}) {
  return useQuery({
    queryKey: studentKeys.me,

    queryFn: async () => {
      const res = await getMyStudentProfile();
      return res?.data?.data ?? res?.data ?? null;
    },

    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
    retry: 1,

    ...options,
  });
}

export function useUpdateMyStudentProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateMyStudentProfile,

    onSuccess: (res) => {
      toast.success(res?.data?.message || "Profile updated successfully");
      queryClient.invalidateQueries({ queryKey: studentKeys.me });
    },

    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to update profile"));
    },
  });
}

export function useUploadMyStudentProfilePhoto() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadMyStudentProfilePhoto,

    onSuccess: () => {
      toast.success("Profile photo uploaded successfully");
      queryClient.invalidateQueries({ queryKey: studentKeys.me });
    },

    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to upload profile photo"));
    },
  });
}

export function useUploadMyStudentAadhar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadMyStudentAadhar,

    onSuccess: () => {
      toast.success("Aadhar card uploaded successfully");
      queryClient.invalidateQueries({ queryKey: studentKeys.me });
    },

    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to upload Aadhar card"));
    },
  });
}

// ======================================================
// MY DOCUMENTS
// ======================================================

export function useMyStudentDocuments(options = {}) {
  return useQuery({
    queryKey: studentKeys.myDocuments,

    queryFn: async () => {
      const res = await getMyStudentDocuments();
      return res?.data?.data ?? res?.data ?? [];
    },

    staleTime: 1000 * 60,
    refetchOnWindowFocus: false,
    retry: 1,

    ...options,
  });
}

export function useUploadMyStudentDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadMyStudentDocument,

    onSuccess: () => {
      toast.success("Document(s) uploaded successfully");
      queryClient.invalidateQueries({ queryKey: studentKeys.myDocuments });
      queryClient.invalidateQueries({ queryKey: studentKeys.me });
      invalidateStudentData(queryClient);
    },

    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to upload document"));
    },
  });
}

export function useDeleteMyStudentDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (documentId) => deleteMyStudentDocument(documentId),

    onSuccess: () => {
      toast.success("Document removed successfully");
      queryClient.invalidateQueries({ queryKey: studentKeys.myDocuments });
      queryClient.invalidateQueries({ queryKey: studentKeys.me });
      invalidateStudentData(queryClient);
    },

    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to remove document"));
    },
  });
}

// ======================================================
// ALL STUDENTS
// ======================================================

export function useStudents(params = {}, options = {}) {
  const normalizedParams = {
    page: Math.max(Number(params.page) || 1, 1),
    limit: Math.min(Math.max(Number(params.limit) || 20, 1), 100),
    search: params.search?.trim() || "",
    classId: params.classId || "",
    status: params.status || "",
    institutionType: params.institutionType || "",
    academicYear: params.academicYear || "",
  };

  return useQuery({
    queryKey: studentKeys.list(normalizedParams),

    queryFn: async () => {
      const res = await getStudents(normalizedParams);
      const payload = res?.data?.data ?? res?.data ?? {};

      return {
        students: Array.isArray(payload?.students)
          ? payload.students
          : Array.isArray(payload?.data)
            ? payload.data
            : [],

        pagination: payload?.pagination ?? {
          page: normalizedParams.page,
          limit: normalizedParams.limit,
          total: 0,
          totalPages: 0,
        },
      };
    },

    enabled: options.enabled !== false,
    staleTime: 1000 * 30,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
    retry: 1,
    placeholderData: (previousData) => previousData,

    ...options,
  });
}

// ======================================================
// STUDENTS BY CLASS
// ======================================================

export function useStudentsByClass(classId, params = {}, options = {}) {
  const normalizedParams = {
    page: Math.max(Number(params.page) || 1, 1),
    limit: Math.min(Math.max(Number(params.limit) || 20, 1), 100),
    search: params.search?.trim() || "",
    status: params.status || "",
    academicYear: params.academicYear || "",
    section: params.section || "",
    all: Boolean(params.all),
  };

  return useQuery({
    queryKey: studentKeys.byClass(classId, normalizedParams),

    queryFn: async () => {
      const res = await getStudentsByClass(classId, normalizedParams);
      const payload = res?.data?.data ?? res?.data ?? {};

      return {
        students: Array.isArray(payload?.students) ? payload.students : [],

        pagination: payload?.pagination ?? {
          page: normalizedParams.page,
          limit: normalizedParams.limit,
          total: 0,
          totalPages: 0,
        },
      };
    },

    enabled: Boolean(classId) && options.enabled !== false,
    staleTime: 1000 * 30,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
    retry: 1,
    placeholderData: (previousData) => previousData,

    ...options,
  });
}

// ======================================================
// STUDENTS BY PROGRAM (COLLEGE)
// ======================================================

export function useStudentsByProgram(programId, params = {}, options = {}) {
  const normalizedParams = {
    currentSemester: params.currentSemester || "",
    academicYear: params.academicYear || "",
    status: params.status || "ACTIVE",
  };

  return useQuery({
    queryKey: studentKeys.byProgram(programId, normalizedParams),

    queryFn: async () => {
      const res = await getStudentsByProgram(programId, normalizedParams);
      return res?.data?.data ?? res?.data ?? [];
    },

    enabled: Boolean(programId) && options.enabled !== false,
    staleTime: 1000 * 30,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
    retry: 1,

    ...options,
  });
}

// ======================================================
// STUDENT STATISTICS
// ======================================================

export function useStudentStatistics(params = {}, options = {}) {
  const normalizedParams = {
    academicYear: params.academicYear || "",
  };

  return useQuery({
    queryKey: studentKeys.statistics(normalizedParams),

    queryFn: async () => {
      const res = await getStudentStatistics(normalizedParams);
      return res?.data?.data ?? res?.data ?? {};
    },

    enabled: options.enabled !== false,
    staleTime: 1000 * 60,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
    retry: 1,

    ...options,
  });
}

// ======================================================
// MISSING DOCUMENT REPORT
// ======================================================

export function useStudentsMissingDocument(params = {}, options = {}) {
  const normalizedParams = {
    page: Math.max(Number(params.page) || 1, 1),
    limit: Math.min(Math.max(Number(params.limit) || 20, 1), 100),
    type: params.type || "",
    classId: params.classId || "",
    academicYear: params.academicYear || "",
  };

  return useQuery({
    queryKey: studentKeys.missingDocuments(normalizedParams),

    queryFn: async () => {
      const res = await getStudentsMissingDocument(normalizedParams);
      const payload = res?.data?.data ?? res?.data ?? {};

      return {
        students: Array.isArray(payload?.students) ? payload.students : [],

        pagination: payload?.pagination ?? {
          page: normalizedParams.page,
          limit: normalizedParams.limit,
          total: 0,
          totalPages: 0,
        },
      };
    },

    enabled: Boolean(normalizedParams.type) && options.enabled !== false,
    staleTime: 1000 * 30,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
    retry: 1,
    placeholderData: (previousData) => previousData,

    ...options,
  });
}

// ======================================================
// MISSING AADHAR REPORT
// ======================================================

export function useStudentsMissingAadhar(params = {}, options = {}) {
  const normalizedParams = {
    page: Math.max(Number(params.page) || 1, 1),
    limit: Math.min(Math.max(Number(params.limit) || 20, 1), 100),
    type: params.type || "ANY",
    classId: params.classId || "",
  };

  return useQuery({
    queryKey: studentKeys.missingAadhar(normalizedParams),

    queryFn: async () => {
      const res = await getStudentsMissingAadhar(normalizedParams);
      const payload = res?.data?.data ?? res?.data ?? {};

      return {
        students: Array.isArray(payload?.students) ? payload.students : [],

        pagination: payload?.pagination ?? {
          page: normalizedParams.page,
          limit: normalizedParams.limit,
          total: 0,
          totalPages: 0,
        },
      };
    },

    enabled: options.enabled !== false,
    staleTime: 1000 * 30,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
    retry: 1,
    placeholderData: (previousData) => previousData,

    ...options,
  });
}

// ======================================================
// STUDENT BY ID
// ======================================================

export function useStudentById(studentId, options = {}) {
  return useQuery({
    queryKey: studentKeys.profile(studentId),

    queryFn: async () => {
      const res = await getStudentById(studentId);
      return res?.data?.data ?? res?.data ?? null;
    },

    enabled: Boolean(studentId) && options.enabled !== false,
    staleTime: 1000 * 60,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
    retry: 1,

    ...options,
  });
}

// ======================================================
// ADMIN UPDATE
// ======================================================

export function useUpdateStudentByAdmin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ studentId, data }) => updateStudentByAdmin(studentId, data),

    onSuccess: (_res, variables) => {
      toast.success("Student updated successfully");
      invalidateStudentData(queryClient);

      queryClient.invalidateQueries({
        queryKey: studentKeys.profile(variables.studentId),
      });

      queryClient.invalidateQueries({ queryKey: studentKeys.left() });
    },

    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to update student"));
    },
  });
}

// ======================================================
// ADMIN - UPDATE STUDENT CREDENTIALS
// ======================================================

export function useUpdateStudentCredentials() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ studentId, data }) =>
      updateStudentCredentials(studentId, data),

    onSuccess: (res, variables) => {
      toast.success(
        res?.data?.message || "Student credentials updated successfully",
      );

      queryClient.invalidateQueries({
        queryKey: studentKeys.profile(variables.studentId),
      });

      invalidateStudentData(queryClient);
    },

    onError: (error) => {
      toast.error(
        getErrorMessage(error, "Failed to update student credentials"),
      );
    },
  });
}

// ======================================================
// MARK STUDENT LEFT
// ======================================================

export function useMarkStudentLeft() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ studentId, reason }) => markStudentLeft(studentId, reason),

    onSuccess: (_res, variables) => {
      toast.success("Student marked as left");
      invalidateStudentData(queryClient);

      queryClient.invalidateQueries({
        queryKey: studentKeys.profile(variables.studentId),
      });

      queryClient.invalidateQueries({ queryKey: studentKeys.left() });
    },

    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to mark student as left"));
    },
  });
}

// ======================================================
// REACTIVATE STUDENT
// ======================================================

export function useReactivateStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (studentId) => reactivateStudent(studentId),

    onSuccess: (_res, studentId) => {
      toast.success("Student reactivated");
      invalidateStudentData(queryClient);

      queryClient.invalidateQueries({
        queryKey: studentKeys.profile(studentId),
      });

      queryClient.invalidateQueries({ queryKey: studentKeys.left() });
    },

    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to reactivate student"));
    },
  });
}

// ======================================================
// LEFT STUDENTS
// ======================================================

export function useLeftStudents(options = {}) {
  return useQuery({
    queryKey: studentKeys.left(),

    queryFn: async () => {
      const res = await getLeftStudents();
      return res?.data?.data ?? res?.data ?? [];
    },

    staleTime: 1000 * 30,
    refetchOnWindowFocus: false,
    retry: 1,

    ...options,
  });
}

// ======================================================
// AADHAR UPLOAD
// ======================================================

export function useUploadStudentAadhar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ studentId, formData }) =>
      uploadStudentAadhar(studentId, formData),

    onSuccess: (_res, variables) => {
      toast.success("Aadhar card uploaded successfully");

      queryClient.invalidateQueries({
        queryKey: studentKeys.profile(variables.studentId),
      });

      invalidateStudentData(queryClient);
    },

    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to upload Aadhar card"));
    },
  });
}

// ======================================================
// DOCUMENT UPLOAD
// ======================================================

export function useUploadStudentDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ studentId, formData }) =>
      uploadStudentDocument(studentId, formData),

    onSuccess: (_res, variables) => {
      toast.success("Document(s) uploaded successfully");

      queryClient.invalidateQueries({
        queryKey: studentKeys.profile(variables.studentId),
      });

      invalidateStudentData(queryClient);
    },

    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to upload document"));
    },
  });
}

// ======================================================
// DELETE DOCUMENT
// ======================================================

export function useDeleteStudentDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ studentId, documentId }) =>
      deleteStudentDocument(studentId, documentId),

    onSuccess: (_res, variables) => {
      toast.success("Document removed successfully");

      queryClient.invalidateQueries({
        queryKey: studentKeys.profile(variables.studentId),
      });

      invalidateStudentData(queryClient);
    },

    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to remove document"));
    },
  });
}

// ======================================================
// DELETE STUDENT
// ======================================================

export function useDeleteStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteStudent,

    onSuccess: (_res, studentId) => {
      toast.success("Student deleted successfully");

      queryClient.removeQueries({
        queryKey: studentKeys.profile(studentId),
      });

      invalidateStudentData(queryClient);

      queryClient.invalidateQueries({ queryKey: studentKeys.left() });
    },

    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to delete student"));
    },
  });
}

// ======================================================
// ADMIN PDF
// ======================================================

export function useDownloadStudentProfile() {
  return useMutation({
    mutationFn: async ({ studentId, studentName }) => {
      const res = await downloadStudentProfilePdf(studentId);
      triggerBlobDownload(res.data, `${safeFilename(studentName)}_profile.pdf`);
    },

    onError: async (error) => {
      toast.error(
        await getBlobErrorMessage(error, "Failed to download profile"),
      );
    },
  });
}

// ======================================================
// MY PDF
// ======================================================

export function useDownloadMyStudentProfile() {
  return useMutation({
    mutationFn: async () => {
      const res = await downloadMyStudentProfilePdf();
      triggerBlobDownload(res.data, "my_profile.pdf");
    },

    onError: async (error) => {
      toast.error(
        await getBlobErrorMessage(error, "Failed to download profile"),
      );
    },
  });
}

// ======================================================
// ADMIN - IMPORT STUDENTS
// ======================================================

export function useImportStudents() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (formData) => importStudents(formData),

    onSuccess: (res) => {
      const message = res?.data?.message || "Students imported successfully";
      toast.success(message);
      invalidateStudentData(queryClient);
    },

    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to import students"));
    },
  });
}

// ======================================================
// ADMIN - EXPORT STUDENTS
// ======================================================

export function useExportStudents() {
  return useMutation({
    mutationFn: async (params = {}) => {
      const res = await exportStudents(params);
      const blob = res.data;
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "students.xlsx";

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 1000);

      return res;
    },

    onSuccess: () => {
      toast.success("Students Excel downloaded successfully");
    },

    onError: async (error) => {
      toast.error(
        await getBlobErrorMessage(error, "Failed to export students"),
      );
    },
  });
}

// ======================================================
// VERIFY STUDENT
// ======================================================

export function useVerifyStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (studentId) => verifyStudentProfile(studentId),

    onSuccess: (_res, studentId) => {
      toast.success("Student verified successfully");

      queryClient.invalidateQueries({ queryKey: studentKeys.lists() });

      queryClient.invalidateQueries({
        queryKey: studentKeys.profile(studentId),
      });

      invalidateByClassLists(queryClient);

      queryClient.invalidateQueries({ queryKey: studentKeys.statistics() });
    },

    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to verify student"));
    },
  });
}

// ======================================================
// UNVERIFY STUDENT
// ======================================================

export function useUnverifyStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (studentId) => unverifyStudentProfile(studentId),

    onSuccess: (_res, studentId) => {
      toast.success("Student unverified successfully");

      queryClient.invalidateQueries({ queryKey: studentKeys.lists() });

      queryClient.invalidateQueries({
        queryKey: studentKeys.profile(studentId),
      });

      invalidateByClassLists(queryClient);

      queryClient.invalidateQueries({ queryKey: studentKeys.statistics() });
    },

    onError: (error) => {
      toast.error(getErrorMessage(error, "Failed to unverify student"));
    },
  });
}
