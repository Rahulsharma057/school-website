"use client";

import { useState } from "react";
import {
  Box, Typography, Paper, TextField, Button, Table, TableHead,
  TableBody, TableRow, TableCell, Chip, Stack, Avatar, MenuItem, Select,
  ToggleButtonGroup, ToggleButton, Dialog, DialogTitle, DialogContent,
  DialogActions,
} from "@mui/material";
import { CalendarMonth, CheckCircleOutline, Archive, Unarchive, Edit } from "@mui/icons-material";
import { useSchool } from "@/hooks/useSchool";
import {
  useAcademicSessions,
  useCreateAcademicSession,
  useUpdateAcademicSession,
  useActivateAcademicSession,
  useArchiveAcademicSession,
  useUnarchiveAcademicSession,
  useDeleteAcademicSession,
} from "@/hooks/useAcademicSessions";

const statusColor = { DRAFT: "default", ACTIVE: "success", CLOSED: "warning", ARCHIVED: "error" };

// "YYYY-MM-DDTHH:mm:ss..." -> "YYYY-MM-DD" for <input type="date">
const toDateInput = (value) => (value ? String(value).slice(0, 10) : "");

const emptyForm = {
  code: "",
  name: "",
  displayName: "",
  sessionType: "ACADEMIC_YEAR",
  startDate: "",
  endDate: "",
};

export default function AcademicSessionsPage() {
  const { data: school } = useSchool();

  // status filter — backend already supports ?status=..., this was
  // just missing on the frontend before.
  const [statusFilter, setStatusFilter] = useState(""); // "" = All

  const { data: sessions = [] } = useAcademicSessions(
    school?._id
      ? { school: school._id, ...(statusFilter ? { status: statusFilter } : {}) }
      : {}
  );

  const { mutate: createSession, isPending: creating } = useCreateAcademicSession();
  const { mutate: updateSession, isPending: updating } = useUpdateAcademicSession();
  const { mutate: activateSession, isPending: activating } = useActivateAcademicSession();
  const { mutate: archiveSession } = useArchiveAcademicSession();
  const { mutate: unarchiveSession, isPending: unarchiving } = useUnarchiveAcademicSession();
  const { mutate: deleteSession } = useDeleteAcademicSession();

  const [form, setForm] = useState(emptyForm);

  // NEW — edit dialog state. Holds the session being edited (null = closed).
  const [editDialog, setEditDialog] = useState(null);
  const [editForm, setEditForm] = useState(emptyForm);

  const handleCreate = () => {
    if (!school?._id || !form.code || !form.startDate || !form.endDate) return;
    createSession(
      { ...form, school: school._id },
      { onSuccess: () => setForm(emptyForm) }
    );
  };

  const handleDelete = (id) => {
    if (confirm("Delete this draft session?")) deleteSession(id);
  };

  // NEW — open edit dialog prefilled with the session's current values.
  // Note: backend blocks editing ARCHIVED sessions (they must be
  // Unarchived first), so the Edit button is hidden for those rows.
  const openEdit = (session) => {
    setEditDialog(session);
    setEditForm({
      code: session.code || "",
      name: session.name || "",
      displayName: session.displayName || "",
      sessionType: session.sessionType || "ACADEMIC_YEAR",
      startDate: toDateInput(session.startDate),
      endDate: toDateInput(session.endDate),
    });
  };

  const handleUpdate = () => {
    if (!editDialog || !editForm.code || !editForm.startDate || !editForm.endDate) return;
    updateSession(
      { id: editDialog._id, data: editForm },
      { onSuccess: () => setEditDialog(null) }
    );
  };

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, backgroundColor: "#f8fafc", minHeight: "100vh" }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 3 }}>
        <Avatar sx={{ bgcolor: "#dbeafe", color: "#1d4ed8", width: 44, height: 44 }}>
          <CalendarMonth />
        </Avatar>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: "#1e293b" }}>
            Academic Sessions
          </Typography>
          <Typography variant="body2" sx={{ color: "#64748b" }}>
            Manage academic years/terms — only one can be active at a time
          </Typography>
        </Box>
      </Stack>

      {!school?._id && (
        <Paper elevation={0} sx={{ p: 3, mb: 3, border: "1px solid #fde68a", borderRadius: 3, backgroundColor: "#fffbeb" }}>
          <Typography variant="body2" sx={{ color: "#92400e" }}>
            School configuration isn't set up yet — set it up in School
            Settings first before creating academic sessions.
          </Typography>
        </Paper>
      )}

      {/* status filter, mirrors LeaveRequestsPage's toggle pattern */}
      <Paper elevation={0} sx={{ p: 2, mb: 2, border: "1px solid #e2e8f0", borderRadius: 3 }}>
        <ToggleButtonGroup
          value={statusFilter}
          exclusive
          size="small"
          onChange={(e, val) => val !== null && setStatusFilter(val)}
        >
          <ToggleButton value="" sx={{ textTransform: "none", px: 2 }}>All</ToggleButton>
          <ToggleButton value="DRAFT" sx={{ textTransform: "none", px: 2 }}>Draft</ToggleButton>
          <ToggleButton value="ACTIVE" sx={{ textTransform: "none", px: 2 }}>Active</ToggleButton>
          <ToggleButton value="CLOSED" sx={{ textTransform: "none", px: 2 }}>Closed</ToggleButton>
          <ToggleButton value="ARCHIVED" sx={{ textTransform: "none", px: 2 }}>Archived</ToggleButton>
        </ToggleButtonGroup>
      </Paper>

      <Paper elevation={0} sx={{ p: 3, mb: 3, border: "1px solid #e2e8f0", borderRadius: 3 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#334155", mb: 2 }}>
          Create Session
        </Typography>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ md: "center" }} flexWrap="wrap" useFlexGap>
          <TextField
            label="Code (e.g. 2026-27)" size="small"
            value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })}
            sx={{ minWidth: 160 }}
          />
          <TextField
            label="Display Name" size="small"
            value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })}
            sx={{ minWidth: 180 }}
          />
          <Select
            size="small" value={form.sessionType}
            onChange={(e) => setForm({ ...form, sessionType: e.target.value })}
            sx={{ minWidth: 160 }}
          >
            <MenuItem value="ACADEMIC_YEAR">Academic Year</MenuItem>
            <MenuItem value="SEMESTER">Semester</MenuItem>
            <MenuItem value="TERM">Term</MenuItem>
          </Select>
          <TextField
            type="date" label="Start Date" size="small" InputLabelProps={{ shrink: true }}
            value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })}
          />
          <TextField
            type="date" label="End Date" size="small" InputLabelProps={{ shrink: true }}
            value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })}
          />
          <Button
            variant="contained" onClick={handleCreate}
            disabled={creating || !school?._id || !form.code || !form.startDate || !form.endDate}
            sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2 }}
          >
            {creating ? "Creating..." : "Create Session"}
          </Button>
        </Stack>
      </Paper>

      <Paper elevation={0} sx={{ border: "1px solid #e2e8f0", borderRadius: 3, overflow: "hidden" }}>
        <Table>
          <TableHead>
            <TableRow sx={{ backgroundColor: "#f8fafc" }}>
              <TableCell sx={{ fontWeight: 700, color: "#475569" }}>Code</TableCell>
              <TableCell sx={{ fontWeight: 700, color: "#475569" }}>Name</TableCell>
              <TableCell sx={{ fontWeight: 700, color: "#475569" }}>Dates</TableCell>
              <TableCell sx={{ fontWeight: 700, color: "#475569" }}>Status</TableCell>
              <TableCell align="right" sx={{ fontWeight: 700, color: "#475569" }}>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sessions.map((s) => (
              <TableRow key={s._id} hover>
                <TableCell sx={{ fontWeight: 700 }}>{s.code}</TableCell>
                <TableCell>{s.displayName || s.name || "—"}</TableCell>
                <TableCell>
                  {new Date(s.startDate).toLocaleDateString("en-IN")} - {new Date(s.endDate).toLocaleDateString("en-IN")}
                </TableCell>
                <TableCell>
                  <Chip label={s.status} size="small" color={statusColor[s.status] || "default"} />
                  {s.isActive && <Chip label="ACTIVE NOW" size="small" color="primary" sx={{ ml: 0.5 }} />}
                </TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={1} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
                    {/* NEW — Edit. Hidden for ARCHIVED: backend blocks
                        editing archived sessions, so unarchive first. */}
                    {s.status !== "ARCHIVED" && (
                      <Button
                        size="small" variant="outlined"
                        startIcon={<Edit />}
                        onClick={() => openEdit(s)}
                        sx={{ textTransform: "none" }}
                      >
                        Edit
                      </Button>
                    )}

                    {!s.isActive && s.status !== "ARCHIVED" && (
                      <Button
                        size="small" variant="outlined" color="success"
                        startIcon={<CheckCircleOutline />}
                        disabled={activating}
                        onClick={() => activateSession(s._id)}
                        sx={{ textTransform: "none" }}
                      >
                        Activate
                      </Button>
                    )}

                    {!s.isActive && s.status !== "ARCHIVED" && (
                      <Button
                        size="small" variant="outlined"
                        startIcon={<Archive />}
                        onClick={() => archiveSession(s._id)}
                        sx={{ textTransform: "none" }}
                      >
                        Archive
                      </Button>
                    )}

                    {/* NEW — Unarchive. Only shown for ARCHIVED rows;
                        moves the session back to CLOSED so it becomes
                        editable/activatable again. */}
                    {s.status === "ARCHIVED" && (
                      <Button
                        size="small" variant="outlined" color="info"
                        startIcon={<Unarchive />}
                        disabled={unarchiving}
                        onClick={() => unarchiveSession(s._id)}
                        sx={{ textTransform: "none" }}
                      >
                        Unarchive
                      </Button>
                    )}

                    {s.status === "DRAFT" && (
                      <Button
                        size="small" variant="text" color="error"
                        onClick={() => handleDelete(s._id)}
                        sx={{ textTransform: "none" }}
                      >
                        Delete
                      </Button>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
            {sessions.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 4, color: "#94a3b8" }}>
                  {statusFilter ? `No ${statusFilter.toLowerCase()} sessions` : "No academic sessions yet"}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>

      {/* NEW — Edit Dialog */}
      <Dialog
        open={!!editDialog}
        onClose={() => setEditDialog(null)}
        PaperProps={{ sx: { borderRadius: 3, minWidth: 380 } }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>Edit Academic Session</DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
          <TextField
            label="Code" size="small"
            value={editForm.code}
            onChange={(e) => setEditForm({ ...editForm, code: e.target.value })}
          />
          <TextField
            label="Display Name" size="small"
            value={editForm.displayName}
            onChange={(e) => setEditForm({ ...editForm, displayName: e.target.value })}
          />
          <Select
            size="small" value={editForm.sessionType}
            onChange={(e) => setEditForm({ ...editForm, sessionType: e.target.value })}
          >
            <MenuItem value="ACADEMIC_YEAR">Academic Year</MenuItem>
            <MenuItem value="SEMESTER">Semester</MenuItem>
            <MenuItem value="TERM">Term</MenuItem>
          </Select>
          <TextField
            type="date" label="Start Date" size="small" InputLabelProps={{ shrink: true }}
            value={editForm.startDate}
            onChange={(e) => setEditForm({ ...editForm, startDate: e.target.value })}
          />
          <TextField
            type="date" label="End Date" size="small" InputLabelProps={{ shrink: true }}
            value={editForm.endDate}
            onChange={(e) => setEditForm({ ...editForm, endDate: e.target.value })}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setEditDialog(null)} sx={{ textTransform: "none" }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleUpdate}
            disabled={updating || !editForm.code || !editForm.startDate || !editForm.endDate}
            sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2 }}
          >
            {updating ? "Saving..." : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}