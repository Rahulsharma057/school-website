"use client";
import { useEffect, useState } from "react";
import { Container, Typography, Paper, Alert } from "@mui/material";
import StudentEnrollmentForm from "@/components/admin/student-enrollment/StudentEnrollmentForm";
import StudentEnrollmentTable from "@/components/admin/student-enrollment/StudentEnrollmentTable";
import { getStudentEnrollments, createStudentEnrollment, updateStudentEnrollment, deleteStudentEnrollment } from "@/services/studentEnrollmentService";

export default function StudentEnrollmentsPage() {
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const load = async () => { try { setItems(await getStudentEnrollments()); setError(""); } catch (e) { setError(e?.message || "Failed to load enrollments"); } };
  useEffect(() => { load(); }, []);
  const submit = async (data) => {
    try { editing?._id ? await updateStudentEnrollment(editing._id, data) : await createStudentEnrollment(data); setEditing(null); await load(); }
    catch (e) { setError(e?.message || "Operation failed"); }
  };
  const remove = async (id) => {
    if (!confirm("Delete this enrollment?")) return;
    try { await deleteStudentEnrollment(id); await load(); } catch (e) { setError(e?.message || "Delete failed"); }
  };
  return <Container maxWidth="lg" sx={{ py: 3 }}>
    <Typography variant="h4" fontWeight={700} mb={3}>Student Enrollments</Typography>
    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
    <Paper sx={{ p: 3, mb: 3 }}><StudentEnrollmentForm initialData={editing} onSubmit={submit} onCancel={() => setEditing(null)} /></Paper>
    <StudentEnrollmentTable enrollments={items} onEdit={setEditing} onDelete={remove} />
  </Container>;
}