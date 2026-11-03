"use client";

import { useQuery } from "@tanstack/react-query";

import { getMyClassFeeSummary } from "@/services/studentFeeService";

export const useMyClassFeeSummary = (academicSession) =>
  useQuery({
    queryKey: ["my-class-fee-summary", academicSession],
    queryFn: async () => (await getMyClassFeeSummary({ academicSession })).data?.data,
    enabled: Boolean(academicSession),
  });