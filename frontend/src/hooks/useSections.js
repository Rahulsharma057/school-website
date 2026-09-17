"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getAllSections,
  getSectionsByClass,
  getSectionById,
  createSection,
  updateSection,
  deleteSection,
} from "@/services/sectionService";

import { toast } from "react-toastify";

// ======================================================
// GET ALL SECTIONS
// ======================================================

export function useSections(params = {}) {
  return useQuery({
    queryKey: ["sections", params],

    queryFn: async () => {
      const res = await getAllSections(params);
      return res.data.data;
    },

    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  });
}

// ======================================================
// GET SECTIONS BY CLASS
// ======================================================

export function useSectionsByClass(classId) {
  return useQuery({
    queryKey: ["sections", "class", classId],

    queryFn: async () => {
      const res = await getSectionsByClass(classId);
      return res.data.data;
    },

    enabled: !!classId,

    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  });
}

// ======================================================
// GET SINGLE SECTION
// ======================================================

export function useSection(id) {
  return useQuery({
    queryKey: ["section", id],

    queryFn: async () => {
      const res = await getSectionById(id);
      return res.data.data;
    },

    enabled: !!id,
  });
}

// ======================================================
// CREATE SECTION
// ======================================================

export function useCreateSection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data) => createSection(data),

    onSuccess: (_, variables) => {
      toast.success("Section created successfully");

      queryClient.invalidateQueries({
        queryKey: ["sections"],
      });

      if (variables?.class) {
        queryClient.invalidateQueries({
          queryKey: [
            "sections",
            "class",
            variables.class,
          ],
        });
      }

      queryClient.invalidateQueries({
        queryKey: ["classes"],
      });
    },

    onError: (error) => {
      toast.error(
        error.response?.data?.message ||
          "Failed to create section"
      );
    },
  });
}

// ======================================================
// UPDATE SECTION
// ======================================================

export function useUpdateSection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) =>
      updateSection(id, data),

    onSuccess: () => {
      toast.success("Section updated successfully");

      queryClient.invalidateQueries({
        queryKey: ["sections"],
      });

      queryClient.invalidateQueries({
        queryKey: ["classes"],
      });
    },

    onError: (error) => {
      toast.error(
        error.response?.data?.message ||
          "Failed to update section"
      );
    },
  });
}

// ======================================================
// DELETE SECTION
// ======================================================

export function useDeleteSection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => deleteSection(id),

    onSuccess: () => {
      toast.success("Section deleted successfully");

      queryClient.invalidateQueries({
        queryKey: ["sections"],
      });

      queryClient.invalidateQueries({
        queryKey: ["classes"],
      });
    },

    onError: (error) => {
      toast.error(
        error.response?.data?.message ||
          "Failed to delete section"
      );
    },
  });
}