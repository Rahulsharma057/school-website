"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";

import {
  getStudentEnrollments,
  getStudentEnrollmentById,
  getEnrollmentsByStudent,
  createStudentEnrollment,
  updateStudentEnrollment,
  updateEnrollmentStatus,
  transferStudentEnrollment,
  deleteStudentEnrollment,
} from "@/services/studentEnrollmentService";

// ======================================================
// GET ALL ENROLLMENTS (optionally filtered — academicSession, class,
// section, student, status)
// ======================================================

export function useStudentEnrollments(params = {}) {
  return useQuery({
    queryKey: ["enrollments", params],

    queryFn: async () => {
      const res = await getStudentEnrollments(params);
      return res.data.data;
    },

    staleTime: 1000 * 60 * 2,
  });
}

// ======================================================
// GET SINGLE ENROLLMENT
// ======================================================

export function useStudentEnrollment(id) {
  return useQuery({
    queryKey: ["enrollments", id],

    queryFn: async () => {
      const res = await getStudentEnrollmentById(id);
      return res.data.data;
    },

    enabled: !!id,
  });
}

// ======================================================
// GET A STUDENT'S ENROLLMENT HISTORY
// ======================================================

export function useEnrollmentsByStudent(studentId) {
  return useQuery({
    queryKey: ["enrollments", "student", studentId],

    queryFn: async () => {
      const res = await getEnrollmentsByStudent(studentId);
      return res.data.data;
    },

    enabled: !!studentId,
  });
}

// ======================================================
// CREATE ENROLLMENT
// ======================================================

export function useCreateStudentEnrollment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data) => createStudentEnrollment(data),

    onSuccess: () => {
      toast.success("Student enrolled successfully");
      queryClient.invalidateQueries({ queryKey: ["enrollments"] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
    },

    onError: (error) => {
      toast.error(error?.response?.data?.message || "Failed to create enrollment");
    },
  });
}

// ======================================================
// UPDATE ENROLLMENT (non-structural fields)
// ======================================================

export function useUpdateStudentEnrollment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => updateStudentEnrollment(id, data),

    onSuccess: () => {
      toast.success("Enrollment updated successfully");
      queryClient.invalidateQueries({ queryKey: ["enrollments"] });
    },

    onError: (error) => {
      toast.error(error?.response?.data?.message || "Failed to update enrollment");
    },
  });
}

// ======================================================
// CHANGE ENROLLMENT STATUS
// ======================================================

export function useUpdateEnrollmentStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => updateEnrollmentStatus(id, data),

    onSuccess: () => {
      toast.success("Enrollment status updated");
      queryClient.invalidateQueries({ queryKey: ["enrollments"] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
    },

    onError: (error) => {
      toast.error(error?.response?.data?.message || "Failed to update status");
    },
  });
}

// ======================================================
// TRANSFER STUDENT (class/section change within the same enrollment)
// ======================================================

export function useTransferStudentEnrollment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => transferStudentEnrollment(id, data),

    onSuccess: () => {
      toast.success("Student transferred successfully");
      queryClient.invalidateQueries({ queryKey: ["enrollments"] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
    },

    onError: (error) => {
      toast.error(error?.response?.data?.message || "Failed to transfer student");
    },
  });
}

// ======================================================
// DELETE ENROLLMENT
// ======================================================

export function useDeleteStudentEnrollment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => deleteStudentEnrollment(id),

    onSuccess: () => {
      toast.success("Enrollment deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["enrollments"] });
    },

    onError: (error) => {
      toast.error(error?.response?.data?.message || "Failed to delete enrollment");
    },
  });
}
