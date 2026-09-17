"use client";
import { useEffect, useState } from "react";
import { Stack, TextField, Button } from "@mui/material";
export default function SectionForm({ initialData, onSubmit, onCancel }) {
  const [form, setForm] = useState({ name: "", code: "", description: "" });
  useEffect(() => setForm({ name: initialData?.name || "", code: initialData?.code || "", description: initialData?.description || "" }), [initialData]);
  const change = e => setForm({ ...form, [e.target.name]: e.target.value });
  return <Stack spacing={2}><TextField label="Section Name" name="name" placeholder="A" value={form.name} onChange={change} required /><TextField label="Section Code" name="code" placeholder="A" value={form.code} onChange={change} /><TextField label="Description" name="description" value={form.description} onChange={change} /><Stack direction="row" spacing={1}><Button variant="contained" onClick={() => onSubmit(form)} disabled={!form.name.trim()}>{initialData ? "Update" : "Create"} Section</Button>{initialData && <Button onClick={onCancel}>Cancel</Button>}</Stack></Stack>;
}