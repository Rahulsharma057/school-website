import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getStudentEnrollments, createStudentEnrollment, updateStudentEnrollment, deleteStudentEnrollment } from "@/services/studentEnrollmentService";
export const useStudentEnrollments = () => {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ["student-enrollments"], queryFn: getStudentEnrollments });
  const create = useMutation({ mutationFn: createStudentEnrollment, onSuccess: () => qc.invalidateQueries({ queryKey: ["student-enrollments"] }) });
  const update = useMutation({ mutationFn: ({ id, data }) => updateStudentEnrollment(id, data), onSuccess: () => qc.invalidateQueries({ queryKey: ["student-enrollments"] }) });
  const remove = useMutation({ mutationFn: deleteStudentEnrollment, onSuccess: () => qc.invalidateQueries({ queryKey: ["student-enrollments"] }) });
  return { ...query, create, update, remove };
};