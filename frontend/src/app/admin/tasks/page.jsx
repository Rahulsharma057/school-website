"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  MenuItem,
  Pagination,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  AssignmentOutlined,
  Delete,
  Visibility,
  Add,
  Close,
  FilterAlt,
  PendingActions,
  AutorenewOutlined,
  CheckCircleOutline,
  ReportProblemOutlined,
} from "@mui/icons-material";

import AdminGuard from "@/components/admin/AdminGuard";
import { useAllTeachers } from "@/hooks/useTeacher";
import {
  useCreateTask,
  useAllTasks,
  useDeleteTask,
  useTaskStats,
} from "@/hooks/useTask";

/* =========================================================
   THEME — baaki ERP pages wali same theme
========================================================= */

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  primarySoftHover: "rgba(107, 18, 183, 0.14)",
  disabledBg: "#b0b3b8",
  disabledText: "#e0e0e0",
  divider: "#e5e7eb",
  zebra: "#fafafa",
  headerText: "#fff",
  muted: "#6b7280",

  success: "#1d9e75",
  successSoft: "#e1f5ee",
  warning: "#854f0b",
  warningSoft: "#faeeda",
  danger: "#a32d2d",
  dangerSoft: "#fcebeb",
  info: "#185fa5",
  infoSoft: "#e6f1fb",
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

const CARD_SX = {
  border: "1px solid",
  borderColor: THEME.divider,
  borderRadius: "8px",
  overflow: "hidden",
  bgcolor: "#fff",
};

const STRIP_SX = {
  px: 2,
  py: 1.25,
  borderBottom: "1px solid",
  borderColor: THEME.divider,
  bgcolor: "#fcfcfd",
};

const TH_SX = {
  bgcolor: THEME.primary,
  color: THEME.headerText,
  fontWeight: 600,
  fontSize: "11.5px",
  letterSpacing: "0.5px",
  borderBottom: "none",
  py: 1,
  px: 1.5,
  whiteSpace: "nowrap",
};

const TD_SX = {
  fontSize: "12.5px",
  borderBottom: "1px solid",
  borderColor: THEME.divider,
  py: 0.85,
  px: 1.5,
};

const selectSx = {
  height: `${CONTROL_H}px`,
  bgcolor: "#fff",
  borderRadius: "6px",
  fontSize: "12.5px",

  "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
  "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
  "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
    borderColor: THEME.primary,
    borderWidth: 1,
  },

  "& .MuiSelect-select": {
    display: "flex",
    alignItems: "center",
    py: 0,
    px: 1.25,
    fontSize: "12.5px",
  },
};

const FIELD_SX = {
  "& .MuiInputBase-input": { fontSize: "13.5px" },
  "& .MuiInputLabel-root": { fontSize: "13.5px" },
  "& .MuiFormHelperText-root": { fontSize: "11.5px", marginLeft: "2px" },
  "& label.Mui-focused": { color: THEME.primary },
  "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": {
    borderColor: THEME.primary,
  },
};

const PRIMARY_BTN_SX = {
  ...BTN_SX,
  background: `${THEME.primary} !important`,
  color: "#fff",
  "&:hover": { background: `${THEME.primary} !important` },
  "&.Mui-disabled": {
    background: `${THEME.disabledBg} !important`,
    color: THEME.disabledText,
  },
};

const GHOST_BTN_SX = {
  ...BTN_SX,
  color: THEME.muted,
  borderColor: THEME.divider,
  bgcolor: "#fff",
  "&:hover": {
    borderColor: THEME.primary,
    backgroundColor: THEME.primarySoft,
    color: THEME.primary,
  },
};

const STATUS_STYLE = {
  PENDING: { bg: "#f1f2f4", color: "#4b5563", label: "Pending" },
  IN_PROGRESS: { bg: THEME.infoSoft, color: THEME.info, label: "In progress" },
  COMPLETED: { bg: THEME.successSoft, color: THEME.success, label: "Completed" },
  PROBLEM: { bg: THEME.dangerSoft, color: THEME.danger, label: "Problem" },
};

const PRIORITY_STYLE = {
  LOW: { bg: "#f1f2f4", color: "#4b5563" },
  MEDIUM: { bg: THEME.warningSoft, color: THEME.warning },
  HIGH: { bg: THEME.dangerSoft, color: THEME.danger },
};


const STAT_META = {
  PENDING: { label: "Pending", icon: <PendingActions />, color: THEME.warning, bg: THEME.warningSoft },
  IN_PROGRESS: {
    label: "In progress",
    icon: <AutorenewOutlined />,
    color: THEME.info,
    bg: THEME.infoSoft,
  },
  COMPLETED: {
    label: "Completed",
    icon: <CheckCircleOutline />,
    color: THEME.success,
    bg: THEME.successSoft,
  },
  PROBLEM: {
    label: "Problem",
    icon: <ReportProblemOutlined />,
    color: THEME.danger,
    bg: THEME.dangerSoft,
  },
};

const STAT_ORDER = ["PENDING", "IN_PROGRESS", "COMPLETED", "PROBLEM"];

const EMPTY_FORM = {
  title: "",
  description: "",
  assignedTo: "",
  priority: "MEDIUM",
  dueDate: "",
  message: "",
};

function TasksContent() {
  const router = useRouter();
  const { data: teachers = [] } = useAllTeachers();
  const { data: stats } = useTaskStats();

  const [statusFilter, setStatusFilter] = useState("");
  const [teacherFilter, setTeacherFilter] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useAllTasks({
    status: statusFilter || undefined,
    teacherId: teacherFilter || undefined,
    page,
    limit: 15,
  });

  const { mutate: createTask, isPending: creating } = useCreateTask();
  const { mutate: deleteTaskFn } = useDeleteTask();

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const handleCreate = () => {
    if (!form.title || !form.assignedTo) return;

    createTask(form, {
      onSuccess: () => {
        setCreateOpen(false);
        setForm(EMPTY_FORM);
      },
    });
  };

  const tasks = data?.tasks || [];

  const statCards = useMemo(() => {
    if (!stats) return [];

    const known = STAT_ORDER.filter((k) => stats[k] !== undefined);
    const extra = Object.keys(stats).filter((k) => !STAT_ORDER.includes(k));

    return [...known, ...extra].map((key) => ({
      key,
      value: stats[key],
      meta:
        STAT_META[key] || {
          label: key.replace(/_/g, " "),
          icon: <AssignmentOutlined />,
          color: THEME.primary,
          bg: THEME.primarySoft,
        },
    }));
  }, [stats]);

  const hasFilters = Boolean(statusFilter) || Boolean(teacherFilter);

  const selectedTeacherName = teachers.find((t) => t.user?._id === teacherFilter)?.user?.name;

  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      {/* SUMMARY — status cards filter ka kaam bhi karte hain */}
      {statCards.length > 0 && (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              md: `repeat(${Math.min(statCards.length, 4)}, minmax(0, 1fr))`,
            },
            gap: 1,
            mb: 1.25,
          }}
        >
          {statCards.map((s) => (
            <SummaryCard
              key={s.key}
              icon={s.meta.icon}
              label={s.meta.label}
              value={s.value}
              color={s.meta.color}
              bg={s.meta.bg}
              active={statusFilter === s.key}
              onClick={
                STAT_META[s.key]
                  ? () => {
                      setStatusFilter(statusFilter === s.key ? "" : s.key);
                      setPage(1);
                    }
                  : undefined
              }
            />
          ))}
        </Box>
      )}

      {/* MAIN BOX */}
      <Paper elevation={0} sx={{ ...CARD_SX, mb: 2 }}>
        {/* HEADER — title + filters + Assign button */}
        <Stack
          direction={{ xs: "column", lg: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", lg: "center" }}
          spacing={1}
          sx={STRIP_SX}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              noWrap
              sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}
            >
              Tasks
            </Typography>

            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.25 }}>
              <Typography noWrap sx={{ fontSize: "11.5px", color: THEME.muted }}>
                {data?.total != null ? `${data.total} tasks` : `${tasks.length} tasks`}
              </Typography>

              {statusFilter && (
                <>
                  <Dot />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.primary, fontWeight: 500 }}>
                    {STATUS_STYLE[statusFilter]?.label || statusFilter}
                  </Typography>
                </>
              )}

              {selectedTeacherName && (
                <>
                  <Dot />
                  <Typography noWrap sx={{ fontSize: "11.5px", color: THEME.muted }}>
                    {selectedTeacherName}
                  </Typography>
                </>
              )}
            </Stack>
          </Box>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            alignItems={{ xs: "stretch", sm: "center" }}
            spacing={0.75}
            sx={{ flexShrink: 0 }}
          >
            <FilterAlt
              sx={{ fontSize: "16px", color: THEME.muted, display: { xs: "none", sm: "block" } }}
            />

            <Select
              displayEmpty
              size="small"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              renderValue={(v) => (v ? STATUS_STYLE[v]?.label || v : "All status")}
              sx={{ ...selectSx, width: { xs: "100%", sm: 148 }, flexShrink: 0 }}
            >
              <MenuItem value="" sx={{ fontSize: "13px" }}>
                All status
              </MenuItem>
              <MenuItem value="PENDING" sx={{ fontSize: "13px" }}>
                Pending
              </MenuItem>
              <MenuItem value="IN_PROGRESS" sx={{ fontSize: "13px" }}>
                In progress
              </MenuItem>
              <MenuItem value="COMPLETED" sx={{ fontSize: "13px" }}>
                Completed
              </MenuItem>
              <MenuItem value="PROBLEM" sx={{ fontSize: "13px" }}>
                Problem
              </MenuItem>
            </Select>

            {/* FIX: `t` is a TeacherProfile — name/email live on `t.user`,
                and Task.assignedTo refs User, so the filter value must be
                `t.user._id` too, not the TeacherProfile's own id. */}
            <Select
              displayEmpty
              size="small"
              value={teacherFilter}
              onChange={(e) => {
                setTeacherFilter(e.target.value);
                setPage(1);
              }}
              renderValue={(v) =>
                v ? teachers.find((t) => t.user?._id === v)?.user?.name || "Teacher" : "All teachers"
              }
              sx={{ ...selectSx, width: { xs: "100%", sm: 170 }, flexShrink: 0 }}
            >
              <MenuItem value="" sx={{ fontSize: "13px" }}>
                All teachers
              </MenuItem>

              {teachers.map((t) => (
                <MenuItem
                  key={t.user?._id || t._id}
                  value={t.user?._id || ""}
                  sx={{ fontSize: "13px" }}
                >
                  {t.user?.name || "Unknown"}
                </MenuItem>
              ))}
            </Select>

            {hasFilters && (
              <Tooltip title="Clear filters">
                <IconButton
                  onClick={() => {
                    setStatusFilter("");
                    setTeacherFilter("");
                    setPage(1);
                  }}
                  sx={{
                    width: CONTROL_H,
                    height: CONTROL_H,
                    flexShrink: 0,
                    border: "1px solid",
                    borderColor: THEME.divider,
                    borderRadius: "6px",
                    color: THEME.muted,
                    bgcolor: "#fff",
                    "&:hover": {
                      color: THEME.primary,
                      bgcolor: THEME.primarySoft,
                      borderColor: THEME.primary,
                    },
                  }}
                >
                  <Close sx={{ fontSize: "17px" }} />
                </IconButton>
              </Tooltip>
            )}

            <Button
              size="small"
              variant="contained"
              color="inherit"
              onClick={() => setCreateOpen(true)}
              sx={{ ...PRIMARY_BTN_SX, minWidth: 128, flexShrink: 0 }}
            >
              <Add sx={ICON_SX} />
              Assign Task
            </Button>
          </Stack>
        </Stack>

        {/* TABLE */}
        {!isLoading && tasks.length === 0 ? (
          <StatePanel
            icon={<AssignmentOutlined />}
            title="No tasks found"
            description={
              hasFilters
                ? "Try changing the status or teacher filter."
                : "Assign Task se teachers ko naya task de sakte hain."
            }
          />
        ) : (
          <TableContainer
            sx={{
              width: "100%",
              overflowX: "auto",
              "&::-webkit-scrollbar": { width: 6, height: 6 },
              "&::-webkit-scrollbar-thumb": { bgcolor: THEME.divider, borderRadius: 10 },
            }}
          >
            <Table size="small" sx={{ width: "100%", minWidth: 820 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ ...TH_SX, minWidth: 220 }}>TITLE</TableCell>
                  <TableCell sx={{ ...TH_SX, minWidth: 160 }}>ASSIGNED TO</TableCell>
                  <TableCell align="center" sx={{ ...TH_SX, width: 110 }}>
                    PRIORITY
                  </TableCell>
                  <TableCell sx={{ ...TH_SX, width: 120 }}>DUE DATE</TableCell>
                  <TableCell align="center" sx={{ ...TH_SX, width: 130 }}>
                    STATUS
                  </TableCell>
                  <TableCell align="center" sx={{ ...TH_SX, width: 90 }}>
                    ACTION
                  </TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {tasks.map((t, index) => {
                  const statusStyle = STATUS_STYLE[t.status] || STATUS_STYLE.PENDING;
                  const priorityStyle = PRIORITY_STYLE[t.priority] || PRIORITY_STYLE.LOW;

                  return (
                    <TableRow
                      key={t._id}
                      hover
                      onClick={() => router.push(`/admin/tasks/${t._id}`)}
                      sx={{
                        cursor: "pointer",
                        bgcolor: index % 2 === 1 ? THEME.zebra : "#fff",
                        "&:hover": { bgcolor: THEME.primarySoft },
                        "&:last-child td": { borderBottom: 0 },
                      }}
                    >
                      <TableCell sx={TD_SX}>
                        <Typography
                          noWrap
                          sx={{ fontSize: "13px", fontWeight: 500, color: "#111" }}
                        >
                          {t.title}
                        </Typography>

                        {t.description && (
                          <Typography
                            noWrap
                            sx={{ fontSize: "11px", color: THEME.muted, maxWidth: 320 }}
                          >
                            {t.description}
                          </Typography>
                        )}
                      </TableCell>

                      <TableCell sx={{ ...TD_SX, color: THEME.muted }}>
                        {t.assignedTo?.name || "--"}
                      </TableCell>

                      <TableCell align="center" sx={TD_SX}>
                        <Tag
                          label={t.priority}
                          bg={priorityStyle.bg}
                          color={priorityStyle.color}
                        />
                      </TableCell>

                      <TableCell sx={{ ...TD_SX, color: THEME.muted, whiteSpace: "nowrap" }}>
                        {t.dueDate ? new Date(t.dueDate).toLocaleDateString("en-IN") : "--"}
                      </TableCell>

                      <TableCell align="center" sx={TD_SX}>
                        <Tag
                          label={statusStyle.label}
                          bg={statusStyle.bg}
                          color={statusStyle.color}
                        />
                      </TableCell>

                      <TableCell
                        align="center"
                        sx={TD_SX}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Stack direction="row" spacing={0.5} justifyContent="center">
                          <Tooltip title="Open task">
                            <IconButton
                              size="small"
                              onClick={() => router.push(`/admin/tasks/${t._id}`)}
                              sx={{
                                color: THEME.primary,
                                "&:hover": { bgcolor: THEME.primarySoft },
                              }}
                            >
                              <Visibility sx={{ fontSize: "17px" }} />
                            </IconButton>
                          </Tooltip>

                          <Tooltip title="Delete task">
                            <IconButton
                              size="small"
                              onClick={() => {
                                if (confirm("Delete this task?")) deleteTaskFn(t._id);
                              }}
                              sx={{
                                color: "error.main",
                                "&:hover": { bgcolor: "rgba(230,62,57,0.08)" },
                              }}
                            >
                              <Delete sx={{ fontSize: "17px" }} />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* PAGINATION */}
        {data?.totalPages > 1 && (
          <Stack
            direction="row"
            justifyContent="flex-end"
            alignItems="center"
            sx={{
              px: 1.75,
              py: 0.75,
              borderTop: "1px solid",
              borderColor: THEME.divider,
              bgcolor: "#fcfcfd",
            }}
          >
            <Pagination
              size="small"
              count={data.totalPages}
              page={page}
              onChange={(e, val) => setPage(val)}
              sx={{
                "& .MuiPaginationItem-root": {
                  fontSize: "12.5px",
                  color: THEME.muted,
                  borderRadius: "6px",
                },
                "& .MuiPaginationItem-root.Mui-selected": {
                  bgcolor: THEME.primary,
                  color: "#fff",
                  "&:hover": { bgcolor: THEME.primary },
                },
              }}
            />
          </Stack>
        )}
      </Paper>

      {/* CREATE DIALOG */}
      <Dialog
        open={createOpen}
        onClose={() => !creating && setCreateOpen(false)}
        fullWidth
        maxWidth="sm"
        PaperProps={{ sx: { borderRadius: "8px" } }}
      >
        <DialogTitle sx={{ pb: 1, pt: 2 }}>
          <Stack direction="row" alignItems="flex-start" spacing={1}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}>
                Assign New Task
              </Typography>

              <Typography sx={{ fontSize: "12.5px", color: THEME.muted }}>
                Teacher ko task assign karein
              </Typography>
            </Box>

            <IconButton
              size="small"
              onClick={() => setCreateOpen(false)}
              disabled={creating}
              sx={{ mt: -0.5 }}
            >
              <Close sx={{ fontSize: "18px" }} />
            </IconButton>
          </Stack>
        </DialogTitle>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogContent sx={{ pt: 2.5 }}>
          <Stack spacing={2}>
            <TextField
              label="Title"
              size="small"
              fullWidth
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              sx={FIELD_SX}
            />

            <TextField
              label="Description"
              size="small"
              fullWidth
              multiline
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              helperText="Optional"
              sx={FIELD_SX}
            />

            <Box>
              <Typography sx={{ fontSize: "12.5px", fontWeight: 600, mb: 0.5, color: "#111" }}>
                Assign to
              </Typography>

              <Select
                fullWidth
                size="small"
                displayEmpty
                value={form.assignedTo}
                onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                sx={{ fontSize: "13.5px" }}
              >
                <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                  Select teacher
                </MenuItem>

                {teachers.map((t) => (
                  <MenuItem
                    key={t.user?._id || t._id}
                    value={t.user?._id || ""}
                    disabled={!t.user?._id}
                    sx={{ fontSize: "13px" }}
                  >
                    {t.user?.name || "Unknown"}
                    {t.user?.email ? ` · ${t.user.email}` : ""}
                  </MenuItem>
                ))}
              </Select>
            </Box>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <Box sx={{ flex: 1 }}>
                <Typography sx={{ fontSize: "12.5px", fontWeight: 600, mb: 0.5, color: "#111" }}>
                  Priority
                </Typography>

                <Select
                  fullWidth
                  size="small"
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  sx={{ fontSize: "13.5px" }}
                >
                  <MenuItem value="LOW" sx={{ fontSize: "13px" }}>
                    Low
                  </MenuItem>
                  <MenuItem value="MEDIUM" sx={{ fontSize: "13px" }}>
                    Medium
                  </MenuItem>
                  <MenuItem value="HIGH" sx={{ fontSize: "13px" }}>
                    High
                  </MenuItem>
                </Select>
              </Box>

              <TextField
                type="date"
                size="small"
                label="Due Date"
                InputLabelProps={{ shrink: true }}
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                sx={{ ...FIELD_SX, flex: 1 }}
              />
            </Stack>

            <TextField
              label="Message / Instructions"
              size="small"
              fullWidth
              multiline
              rows={2}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              helperText="Optional — discussion thread me pehla message ban jayega"
              sx={FIELD_SX}
            />
          </Stack>
        </DialogContent>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogActions sx={{ px: 2.5, py: 1.5 }}>
          <Button
            onClick={() => setCreateOpen(false)}
            disabled={creating}
            sx={{ ...BTN_SX, color: THEME.muted }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="inherit"
            onClick={handleCreate}
            disabled={creating || !form.title || !form.assignedTo}
            sx={{ ...PRIMARY_BTN_SX, minWidth: 128 }}
          >
            <Add sx={ICON_SX} />
            {creating ? "Assigning..." : "Assign Task"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default function TasksPage() {
  return (
    <AdminGuard>
      <TasksContent />
    </AdminGuard>
  );
}

/* =========================================================
   SMALL UI PIECES
========================================================= */

function Dot() {
  return (
    <Box
      sx={{ width: 3, height: 3, borderRadius: "50%", bgcolor: THEME.muted, flexShrink: 0 }}
    />
  );
}

function Tag({ label, bg, color }) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        height: "21px",
        px: 1,
        borderRadius: "10px",
        bgcolor: bg,
        color,
        fontSize: "11px",
        fontWeight: 600,
        letterSpacing: "0.3px",
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </Box>
  );
}

function SummaryCard({ icon, label, value, color, bg, active, onClick }) {
  return (
    <Paper
      elevation={0}
      onClick={onClick}
      sx={{
        ...CARD_SX,
        px: 1.25,
        py: 1,
        ...(onClick && { cursor: "pointer" }),
        borderColor: active ? THEME.primary : THEME.divider,
        bgcolor: active ? THEME.primarySoft : "#fff",
        transition: "border-color .15s ease, background-color .15s ease",
        ...(onClick && { "&:hover": { borderColor: THEME.primary } }),
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
        <Box
          sx={{
            width: 30,
            height: 30,
            flexShrink: 0,
            borderRadius: "6px",
            bgcolor: bg,
            color,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            "& svg": { fontSize: 17 },
          }}
        >
          {icon}
        </Box>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            noWrap
            sx={{
              fontSize: "10.5px",
              fontWeight: 600,
              color: active ? THEME.primary : THEME.muted,
              letterSpacing: "0.4px",
              textTransform: "uppercase",
              lineHeight: 1.3,
            }}
          >
            {label}
          </Typography>

          <Typography
            sx={{
              fontSize: "18px",
              lineHeight: 1.2,
              fontWeight: 600,
              color: "#111",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {value}
          </Typography>
        </Box>
      </Stack>
    </Paper>
  );
}

function StatePanel({ icon, title, description }) {
  return (
    <Stack alignItems="center" justifyContent="center" spacing={0.75} sx={{ py: 5, px: 2 }}>
      <Box
        sx={{
          width: 44,
          height: 44,
          mb: 0.5,
          borderRadius: "8px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: THEME.primarySoft,
          color: THEME.primary,
          "& svg": { fontSize: 22 },
        }}
      >
        {icon}
      </Box>

      <Typography sx={{ fontSize: "13px", fontWeight: 500, color: "#111" }}>{title}</Typography>

      <Typography
        sx={{ fontSize: "11.5px", color: THEME.muted, textAlign: "center", maxWidth: 420 }}
      >
        {description}
      </Typography>
    </Stack>
  );
}