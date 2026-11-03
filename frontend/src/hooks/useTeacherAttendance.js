"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  markTeacherAttendance,
  getTeacherAttendanceByMonth,
  getTeacherAttendanceForDate,
} from "@/services/teacherAttendanceService";
import { toast } from "react-toastify";

export function useMarkTeacherAttendance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => markTeacherAttendance(data),
    onSuccess: () => {
      toast.success("Attendance marked successfully");
      queryClient.invalidateQueries({ queryKey: ["teacher-attendance"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to mark attendance");
    },
  });
}

export function useTeacherAttendanceByMonth(params) {
  return useQuery({
    queryKey: ["teacher-attendance", params],
    queryFn: async () => {
      const res = await getTeacherAttendanceByMonth(params);
      return res.data.data;
    },
    enabled: !!params?.month && !!params?.year,
  });
}

// Powers the bulk "mark all teachers for this date" screen — tells it
// whether the selected date is a holiday/weekly-off (so the form can
// disable itself instead of letting admin fill it in and only then
// fail on save) and what each teacher's real saved status already is
// (so going back to a past date shows what actually happened, not a
// reset-to-PRESENT default).
export function useTeacherAttendanceForDate(date) {
  return useQuery({
    queryKey: ["teacher-attendance-by-date", date],
    queryFn: async () => {
      const res = await getTeacherAttendanceForDate(date);
      return res.data.data;
    },
    enabled: Boolean(date),
  });
}