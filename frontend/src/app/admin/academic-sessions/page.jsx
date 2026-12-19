"use client";

import { useEffect, useState } from "react";

import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Stack,
  MenuItem,
  Select,
  ToggleButtonGroup,
  ToggleButton,
  TablePagination,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  IconButton,
  Tooltip,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import {
  CheckCircleOutline,
  Archive,
  Unarchive,
  Edit,
  Delete,
  AddOutlined,
  EventBusy,
} from "@mui/icons-material";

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

// =====================================================
// THEME — UsersPage / AllLeads wali same color theme
// =====================================================

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  primarySoftHover: "rgba(107, 18, 183, 0.14)",
  errorHover: "#e63e39",
  disabledBg: "#b0b3b8",
  disabledText: "#e0e0e0",
  divider: "#e5e7eb",
  zebra: "#fafafa",
  headerText: "#fff",
  muted: "#6b7280",
};

// status -> { bg, text } — ERP style soft tags
const STATUS_STYLE = {
  DRAFT: { bg: "#f1f2f4", text: "#4b5563" },
  ACTIVE: { bg: "#e1f5ee", text: "#085041" },
  CLOSED: { bg: "#faeeda", text: "#633806" },
  ARCHIVED: { bg: "#fcebeb", text: "#791f1f" },
};

const CONTROL_H = 32;

const BTN_SX = {
  height: `${CONTROL_H}px`,
  minHeight: `${CONTROL_H}px`,
  px: 1.5,
  fontWeight: 500,
  fontSize: "12.5px",
  textTransform: "none",
  boxShadow: "none",
  borderRadius: "6px",
  whiteSpace: "nowrap",
};

const ICON_SX = { fontSize: "16px", marginRight: "5px" };

const FIELD_SX = {
  "& .MuiInputBase-input": { fontSize: "13.5px" },
  "& .MuiInputLabel-root": { fontSize: "13.5px" },
  "& .MuiFormHelperText-root": { fontSize: "11.5px", marginLeft: "2px" },
  "& label.Mui-focused": { color: THEME.primary },
  "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": {
    borderColor: THEME.primary,
  },
};

// table cell presets
const TH_SX = {
  backgroundColor: THEME.primary,
  color: THEME.headerText,
  fontWeight: 600,
  fontSize: "11.5px",
  letterSpacing: "0.5px",
  borderBottom: "none",
  py: 1.25,
  px: 1.75,
  whiteSpace: "nowrap",
};

const TD_SX = {
  fontSize: "12.5px",
  borderColor: THEME.divider,
  py: 1,
  px: 1.75,
};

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

const SESSION_TYPES = [
  { value: "ACADEMIC_YEAR", label: "Academic Year" },
  { value: "SEMESTER", label: "Semester" },
  { value: "TERM", label: "Term" },
];

// =====================================================
// STATUS TAG
// =====================================================

function StatusTag({ status }) {
  const style = STATUS_STYLE[status] || STATUS_STYLE.DRAFT;

  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        height: "20px",
        px: 1,
        borderRadius: "10px",
        bgcolor: style.bg,
        color: style.text,
        fontSize: "11px",
        fontWeight: 600,
        letterSpacing: "0.3px",
      }}
    >
      {status}
    </Box>
  );
}

// =====================================================
// PAGE
// =====================================================

export default function AcademicSessionsPage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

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

  // ---- PAGINATION (client-side, hook pura list deta hai) ----
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const totalRows = sessions.length;

  const pagedSessions = sessions.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  // filter badalte hi pehle page pe wapas
  useEffect(() => {
    setPage(0);
  }, [statusFilter, totalRows]);

  const [form, setForm] = useState(emptyForm);

  // create ab dialog me — inline form bar hata diya, ERP jaisa compact header
  const [createOpen, setCreateOpen] = useState(false);

  // edit dialog state. Holds the session being edited (null = closed).
  const [editDialog, setEditDialog] = useState(null);
  const [editForm, setEditForm] = useState(emptyForm);

  const createDisabled =
    creating || !school?._id || !form.code || !form.startDate || !form.endDate;

  const handleOpenCreate = () => {
    setForm(emptyForm);
    setCreateOpen(true);
  };

  const handleCloseCreate = () => {
    if (creating) return;
    setCreateOpen(false);
  };

  const handleCreate = () => {
    if (!school?._id || !form.code || !form.startDate || !form.endDate) return;
    createSession(
      { ...form, school: school._id },
      {
        onSuccess: () => {
          setForm(emptyForm);
          setCreateOpen(false);
        },
      }
    );
  };

  const handleDelete = (id) => {
    if (confirm("Delete this draft session?")) deleteSession(id);
  };

  // open edit dialog prefilled with the session's current values.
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

  // shared form body — create aur edit dono me same layout
  const renderFormFields = (values, setValues) => (
    <Stack spacing={2}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <TextField
          label="Code"
          placeholder="2026-27"
          size="small"
          fullWidth
          required
          value={values.code}
          onChange={(e) => setValues({ ...values, code: e.target.value })}
          sx={FIELD_SX}
        />

        <TextField
          label="Display Name"
          size="small"
          fullWidth
          value={values.displayName}
          onChange={(e) => setValues({ ...values, displayName: e.target.value })}
          sx={FIELD_SX}
        />
      </Stack>

      <Box>
        <Typography sx={{ fontSize: "12.5px", fontWeight: 600, mb: 0.5, color: "#111" }}>
          Session Type
        </Typography>

        <Select
          fullWidth
          size="small"
          value={values.sessionType}
          onChange={(e) => setValues({ ...values, sessionType: e.target.value })}
          sx={{
            fontSize: "13.5px",
            "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
            "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
          }}
        >
          {SESSION_TYPES.map((t) => (
            <MenuItem key={t.value} value={t.value} sx={{ fontSize: "13px" }}>
              {t.label}
            </MenuItem>
          ))}
        </Select>
      </Box>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <TextField
          type="date"
          label="Start Date"
          size="small"
          fullWidth
          required
          InputLabelProps={{ shrink: true }}
          value={values.startDate}
          onChange={(e) => setValues({ ...values, startDate: e.target.value })}
          sx={FIELD_SX}
        />

        <TextField
          type="date"
          label="End Date"
          size="small"
          fullWidth
          required
          InputLabelProps={{ shrink: true }}
          value={values.endDate}
          onChange={(e) => setValues({ ...values, endDate: e.target.value })}
          sx={FIELD_SX}
        />
      </Stack>
    </Stack>
  );

  return (
    <Box sx={{ px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      {/* ONE BOX — header + filter + actions + table */}
      <Paper
        elevation={0}
        sx={{
          width: "100%",
          border: "1px solid",
          borderColor: THEME.divider,
          borderRadius: "8px",
          overflow: "hidden",
          bgcolor: "#fff",
        }}
      >
        {/* HEADER STRIP */}
        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", md: "center" }}
          spacing={1.25}
          sx={{
            px: 2,
            py: 1.25,
            borderBottom: "1px solid",
            borderColor: THEME.divider,
            bgcolor: "#fcfcfd",
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}>
              Academic Sessions
            </Typography>

            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.25 }}>
              <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                {totalRows} records
              </Typography>

              <Box sx={{ width: 3, height: 3, borderRadius: "50%", bgcolor: THEME.muted }} />

              <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                only one can be active at a time
              </Typography>
            </Stack>
          </Box>

          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" rowGap={1}>
            <ToggleButtonGroup
              value={statusFilter}
              exclusive
              size="small"
              onChange={(e, val) => val !== null && setStatusFilter(val)}
              sx={{
                height: `${CONTROL_H}px`,
                bgcolor: "#fff",
                "& .MuiToggleButton-root": {
                  textTransform: "none",
                  fontSize: "12px",
                  fontWeight: 500,
                  px: 1.25,
                  py: 0,
                  color: THEME.muted,
                  borderColor: THEME.divider,
                  "&:hover": { bgcolor: THEME.primarySoft },
                  "&.Mui-selected": {
                    color: THEME.primary,
                    bgcolor: THEME.primarySoft,
                    borderColor: THEME.primary,
                    "&:hover": { bgcolor: THEME.primarySoftHover },
                  },
                },
              }}
            >
              <ToggleButton value="">All</ToggleButton>
              <ToggleButton value="DRAFT">Draft</ToggleButton>
              <ToggleButton value="ACTIVE">Active</ToggleButton>
              <ToggleButton value="CLOSED">Closed</ToggleButton>
              <ToggleButton value="ARCHIVED">Archived</ToggleButton>
            </ToggleButtonGroup>

            <Button
              variant="contained"
              color="inherit"
              size="small"
              onClick={handleOpenCreate}
              disabled={!school?._id}
              sx={{
                ...BTN_SX,
                background: `${THEME.primary} !important`,
                color: "#fff",
                "&:hover": { background: `${THEME.primary} !important` },
                "&.Mui-disabled": {
                  background: `${THEME.disabledBg} !important`,
                  color: THEME.disabledText,
                },
              }}
            >
              <AddOutlined sx={ICON_SX} />
              Create Session
            </Button>
          </Stack>
        </Stack>

        {/* SCHOOL NOT CONFIGURED WARNING */}
        {!school?._id && (
          <Box
            sx={{
              px: 2,
              py: 1.25,
              borderBottom: "1px solid",
              borderColor: THEME.divider,
              bgcolor: "#fffbeb",
            }}
          >
            <Typography sx={{ fontSize: "12.5px", color: "#92400e" }}>
              School configuration isn&apos;t set up yet — set it up in School Settings first
              before creating academic sessions.
            </Typography>
          </Box>
        )}

        {/* TABLE */}
        <Box sx={{ width: "100%", overflowX: "auto" }}>
          <Table sx={{ minWidth: 880 }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ ...TH_SX, width: 120 }}>CODE</TableCell>
                <TableCell sx={TH_SX}>NAME</TableCell>
                <TableCell sx={{ ...TH_SX, width: 210 }}>DATES</TableCell>
                <TableCell sx={{ ...TH_SX, width: 190 }}>STATUS</TableCell>
                <TableCell align="center" sx={{ ...TH_SX, width: 200 }}>
                  ACTION
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {pagedSessions.map((s, index) => (
                <TableRow
                  key={s._id}
                  sx={{
                    bgcolor: index % 2 === 1 ? THEME.zebra : "#fff",
                    "&:hover": { bgcolor: THEME.primarySoft },
                  }}
                >
                  <TableCell sx={{ ...TD_SX, fontWeight: 600, fontSize: "13px" }}>
                    {s.code}
                  </TableCell>

                  <TableCell sx={{ ...TD_SX, color: THEME.muted }}>
                    {s.displayName || s.name || "--"}
                  </TableCell>

                  <TableCell sx={{ ...TD_SX, color: THEME.muted, whiteSpace: "nowrap" }}>
                    {new Date(s.startDate).toLocaleDateString("en-IN")}
                    {" — "}
                    {new Date(s.endDate).toLocaleDateString("en-IN")}
                  </TableCell>

                  <TableCell sx={TD_SX}>
                    <Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap" useFlexGap>
                      <StatusTag status={s.status} />

                      {s.isActive && (
                        <Box
                          component="span"
                          sx={{
                            display: "inline-flex",
                            alignItems: "center",
                            height: "20px",
                            px: 1,
                            borderRadius: "10px",
                            bgcolor: THEME.primarySoft,
                            color: THEME.primary,
                            fontSize: "11px",
                            fontWeight: 600,
                            letterSpacing: "0.3px",
                          }}
                        >
                          ACTIVE NOW
                        </Box>
                      )}
                    </Stack>
                  </TableCell>

                  <TableCell align="center" sx={TD_SX}>
                    <Stack direction="row" spacing={0.5} justifyContent="center" alignItems="center">
                      {/* Edit — ARCHIVED pe disabled: backend archived
                          sessions ka edit block karta hai, pehle unarchive. */}
                      <Tooltip
                        title={
                          s.status === "ARCHIVED"
                            ? "Unarchive first to edit"
                            : "Edit"
                        }
                      >
                        <span>
                          <IconButton
                            size="small"
                            disabled={s.status === "ARCHIVED"}
                            onClick={() => openEdit(s)}
                            sx={{ color: THEME.primary, "&:hover": { bgcolor: THEME.primarySoft } }}
                          >
                            <Edit sx={{ fontSize: "17px" }} />
                          </IconButton>
                        </span>
                      </Tooltip>

                      <Tooltip
                        title={
                          s.isActive
                            ? "Already active"
                            : s.status === "ARCHIVED"
                              ? "Unarchive first to activate"
                              : "Activate"
                        }
                      >
                        <span>
                          <IconButton
                            size="small"
                            disabled={activating || s.isActive || s.status === "ARCHIVED"}
                            onClick={() => activateSession(s._id)}
                            sx={{ color: "#1d9e75", "&:hover": { bgcolor: "rgba(29,158,117,0.08)" } }}
                          >
                            <CheckCircleOutline sx={{ fontSize: "17px" }} />
                          </IconButton>
                        </span>
                      </Tooltip>

                      <Tooltip
                        title={
                          s.isActive
                            ? "Active session can't be archived"
                            : s.status === "ARCHIVED"
                              ? "Already archived"
                              : "Archive"
                        }
                      >
                        <span>
                          <IconButton
                            size="small"
                            disabled={s.isActive || s.status === "ARCHIVED"}
                            onClick={() => archiveSession(s._id)}
                            sx={{ color: THEME.muted, "&:hover": { bgcolor: "rgba(0,0,0,0.05)" } }}
                          >
                            <Archive sx={{ fontSize: "17px" }} />
                          </IconButton>
                        </span>
                      </Tooltip>

                      {/* Unarchive — sirf ARCHIVED pe enabled; session wapas
                          CLOSED ho jata hai to editable/activatable bane. */}
                      <Tooltip
                        title={
                          s.status === "ARCHIVED" ? "Unarchive" : "Only for archived sessions"
                        }
                      >
                        <span>
                          <IconButton
                            size="small"
                            disabled={unarchiving || s.status !== "ARCHIVED"}
                            onClick={() => unarchiveSession(s._id)}
                            sx={{ color: "#185fa5", "&:hover": { bgcolor: "rgba(24,95,165,0.08)" } }}
                          >
                            <Unarchive sx={{ fontSize: "17px" }} />
                          </IconButton>
                        </span>
                      </Tooltip>

                      <Tooltip
                        title={
                          s.status === "DRAFT" ? "Delete draft" : "Only draft sessions can be deleted"
                        }
                      >
                        <span>
                          <IconButton
                            size="small"
                            disabled={s.status !== "DRAFT"}
                            onClick={() => handleDelete(s._id)}
                            sx={{ color: "error.main", "&:hover": { bgcolor: "rgba(230,62,57,0.08)" } }}
                          >
                            <Delete sx={{ fontSize: "17px" }} />
                          </IconButton>
                        </span>
                      </Tooltip>

                    </Stack>
                  </TableCell>
                </TableRow>
              ))}

              {totalRows === 0 && (
                <TableRow>
                  <TableCell colSpan={5} sx={{ ...TD_SX, borderBottom: "none", py: 4 }}>
                    <Stack alignItems="center" spacing={0.75}>
                      <EventBusy sx={{ fontSize: "30px", color: THEME.divider }} />

                      <Typography sx={{ fontSize: "13px", fontWeight: 500, color: "#111" }}>
                        {statusFilter
                          ? `No ${statusFilter.toLowerCase()} sessions`
                          : "No academic sessions yet"}
                      </Typography>

                      <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                        {statusFilter
                          ? "Try another status filter"
                          : "Create your first academic session to get started"}
                      </Typography>
                    </Stack>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Box>

        {/* PAGINATION */}
        <TablePagination
          component="div"
          count={totalRows}
          page={page}
          onPageChange={(e, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[10, 25, 50]}
          sx={{
            borderTop: "1px solid",
            borderColor: THEME.divider,
            minHeight: "44px",
            "& .MuiTablePagination-toolbar": { minHeight: "44px", px: 1.75 },
            "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": {
              fontSize: "12.5px",
              color: THEME.muted,
            },
            "& .MuiTablePagination-select": { fontSize: "12.5px" },
            "& .MuiTablePagination-actions .MuiIconButton-root": {
              color: THEME.muted,
              "&:hover": { backgroundColor: THEME.primarySoft, color: THEME.primary },
              "&.Mui-disabled": { color: THEME.disabledBg },
            },
          }}
        />
      </Paper>

      {/* CREATE DIALOG */}
      <Dialog
        open={createOpen}
        onClose={handleCloseCreate}
        fullWidth
        maxWidth="sm"
        fullScreen={isMobile}
        PaperProps={{ sx: { borderRadius: isMobile ? 0 : "8px" } }}
      >
        <DialogTitle sx={{ pb: 1, pt: 2 }}>
          <Typography
            component="span"
            display="block"
            sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}
          >
            Create Session
          </Typography>

          <Typography
            component="span"
            display="block"
            sx={{ fontSize: "12.5px", color: THEME.muted }}
          >
            Add a new academic year or term
          </Typography>
        </DialogTitle>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogContent sx={{ pt: 2.5 }}>{renderFormFields(form, setForm)}</DialogContent>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogActions sx={{ px: 2.5, py: 1.5 }}>
          <Button
            onClick={handleCloseCreate}
            disabled={creating}
            sx={{ ...BTN_SX, color: THEME.muted }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="inherit"
            onClick={handleCreate}
            disabled={createDisabled}
            sx={{
              ...BTN_SX,
              minWidth: 130,
              background: `${THEME.primary} !important`,
              color: "#fff",
              "&:hover": { background: `${THEME.primary} !important` },
              "&.Mui-disabled": {
                background: `${THEME.disabledBg} !important`,
                color: THEME.disabledText,
              },
            }}
          >
            {creating ? "Creating..." : "Create Session"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* EDIT DIALOG */}
      <Dialog
        open={!!editDialog}
        onClose={() => setEditDialog(null)}
        fullWidth
        maxWidth="sm"
        fullScreen={isMobile}
        PaperProps={{ sx: { borderRadius: isMobile ? 0 : "8px" } }}
      >
        <DialogTitle sx={{ pb: 1, pt: 2 }}>
          <Typography
            component="span"
            display="block"
            sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}
          >
            Edit Academic Session
          </Typography>

          <Typography
            component="span"
            display="block"
            sx={{ fontSize: "12.5px", color: THEME.muted }}
          >
            Update session code, name and date range
          </Typography>
        </DialogTitle>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogContent sx={{ pt: 2.5 }}>{renderFormFields(editForm, setEditForm)}</DialogContent>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogActions sx={{ px: 2.5, py: 1.5 }}>
          <Button
            onClick={() => setEditDialog(null)}
            disabled={updating}
            sx={{ ...BTN_SX, color: THEME.muted }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="inherit"
            onClick={handleUpdate}
            disabled={updating || !editForm.code || !editForm.startDate || !editForm.endDate}
            sx={{
              ...BTN_SX,
              minWidth: 120,
              background: `${THEME.primary} !important`,
              color: "#fff",
              "&:hover": { background: `${THEME.primary} !important` },
              "&.Mui-disabled": {
                background: `${THEME.disabledBg} !important`,
                color: THEME.disabledText,
              },
            }}
          >
            {updating ? "Saving..." : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}