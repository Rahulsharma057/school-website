"use client";
import { useEffect, useState } from "react";
import { Stack, TextField, Button } from "@mui/material";
export default function StudentEnrollmentForm({ initialData, onSubmit, onCancel }) {
  const [form, setForm] = useState({ student: "", school: "", academicSession: "", class: "", section: "", status: "ACTIVE" });
  useEffect(() => setForm({
    student: initialData?.student?._id || initialData?.student || "",
    school: initialData?.school?._id || initialData?.school || "",
    academicSession: initialData?.academicSession?._id || initialData?.academicSession || "",
    class: initialData?.class?._id || initialData?.class || "",
    section: initialData?.section?._id || initialData?.section || "",
    status: initialData?.status || "ACTIVE"
  }), [initialData]);
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });
  return <Stack spacing={2}>
    <TextField label="Student ID" name="student" value={form.student} onChange={change} required />
    <TextField label="School ID" name="school" value={form.school} onChange={change} required />
    <TextField label="Academic Session ID" name="academicSession" value={form.academicSession} onChange={change} required />
    <TextField label="Class ID" name="class" value={form.class} onChange={change} required />
    <TextField label="Section ID" name="section" value={form.section} onChange={change} required />
    <TextField select SelectProps={{ native: true }} label="Status" name="status" value={form.status} onChange={change}><option value="ACTIVE">ACTIVE</option><option value="INACTIVE">INACTIVE</option></TextField>
    <Stack direction="row" spacing={1}><Button variant="contained" onClick={() => onSubmit(form)} disabled={Object.values(form).slice(0,5).some(v => !String(v).trim())}>{initialData ? "Update" : "Create"} Enrollment</Button>{initialData && <Button onClick={onCancel}>Cancel</Button>}</Stack>
  </Stack>;
}