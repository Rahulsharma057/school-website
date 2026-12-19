"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Skeleton,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import {
  Add,
  CheckCircleOutline,
  ClassOutlined,
  Close,
  Delete,
  Edit,
  Groups,
  LayersOutlined,
  PersonOutline,
  Refresh,
  School,
  Search,
  WarningAmberOutlined,
  ViewModuleOutlined,
  ArticleOutlined,
} from "@mui/icons-material";

import {
  useClasses,
  useCreateClass,
  useUpdateClass,
  useDeleteClass,
} from "@/hooks/useClasses";

import { useAllTeachers } from "@/hooks/useTeacher";
import { useSchool } from "@/hooks/useSchool";

/* =========================================================
   THEME — UsersPage / AcademicSessions wali same theme
========================================================= */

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
  success: "#1d9e75",
  successSoft: "#e1f5ee",
  warning: "#854f0b",
  warningSoft: "#faeeda",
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

const FIELD_SX = {
  "& .MuiInputBase-input": { fontSize: "13.5px" },
  "& .MuiInputLabel-root": { fontSize: "13.5px" },
  "& .MuiFormHelperText-root": { fontSize: "11.5px", marginLeft: "2px" },
  "& label.Mui-focused": { color: THEME.primary },
  "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": {
    borderColor: THEME.primary,
  },
};

// toolbar control (search / select) — same height, same borders
const TOOLBAR_FIELD_SX = {
  "& .MuiOutlinedInput-root": {
    height: `${CONTROL_H}px`,
    borderRadius: "6px",
    bgcolor: "#fff",
    fontSize: "12.5px",
    "& input": { fontSize: "12.5px", padding: "6px 8px" },
    "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
    "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
      borderColor: THEME.primary,
      borderWidth: "1px",
    },
  },
  "& .MuiSelect-select": {
    display: "flex",
    alignItems: "center",
    fontSize: "12.5px",
    py: 0,
  },
};

/* =========================================================
   CONSTANTS
========================================================= */

const EMPTY_FORM = {
  className: "",
  hasSections: false,
  classTeacher: "",
  originalHasSections: false,
  originalClassTeacher: "",
};

const PAGE_SIZE_OPTIONS = [10, 20, 30, 50];

/* =========================================================
   HELPERS
========================================================= */

const normalize = (value = "") => String(value ?? "").trim().toLowerCase();

const getInitials = (name = "") =>
  String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((item) => item[0]?.toUpperCase())
    .join("") || "?";

/* =========================================================
   TAG — ERP style soft pill
========================================================= */

function Tag({ icon, label, bg, color, minWidth }) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        height: "21px",
        px: 1,
        minWidth,
        borderRadius: "10px",
        bgcolor: bg,
        color,
        fontSize: "11px",
        fontWeight: 600,
        letterSpacing: "0.2px",
        whiteSpace: "nowrap",
        "& svg": { fontSize: "13px" },
      }}
    >
      {icon}
      {label}
    </Box>
  );
}

/* =========================================================
   STAT CARD
========================================================= */

function StatCard({ title, value, subtitle, icon, color, background }) {
  return (
    <Paper
      elevation={0}
      sx={{
        height: "100%",
        border: "1px solid",
        borderColor: THEME.divider,
        borderRadius: "8px",
        bgcolor: "#fff",
        px: 1.5,
        py: 1.25,
        transition: "border-color .2s ease",
        "&:hover": { borderColor: THEME.primary },
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1.25} sx={{ minWidth: 0 }}>
        <Box
          sx={{
            width: 34,
            height: 34,
            flexShrink: 0,
            borderRadius: "6px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: background,
            color,
            "& svg": { fontSize: 18 },
          }}
        >
          {icon}
        </Box>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            title={title}
            sx={{
              fontSize: "12px",
              fontWeight: 600,
              color: "#111",
              lineHeight: 1.3,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {title}
          </Typography>

          <Typography
            title={subtitle}
            sx={{
              mt: 0.25,
              fontSize: "11px",
              lineHeight: 1.3,
              color: THEME.muted,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {subtitle}
          </Typography>
        </Box>

        <Typography
          sx={{
            flexShrink: 0,
            fontSize: "20px",
            lineHeight: 1,
            fontWeight: 600,
            color: "#111",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {value}
        </Typography>
      </Stack>
    </Paper>
  );
}

/* =========================================================
   LOADING
========================================================= */

function LoadingRows() {
  return (
    <>
      {Array.from({ length: 7 }).map((_, index) => (
        <TableRow key={index}>
          <TableCell>
            <Skeleton width={120} />
          </TableCell>

          <TableCell>
            <Stack direction="row" spacing={1} alignItems="center">
              <Skeleton variant="circular" width={28} height={28} />
              <Box>
                <Skeleton width={110} />
                <Skeleton width={70} />
              </Box>
            </Stack>
          </TableCell>

          <TableCell>
            <Skeleton width={90} height={21} />
          </TableCell>

          <TableCell>
            <Skeleton width={110} height={21} />
          </TableCell>

          <TableCell align="center">
            <Stack direction="row" justifyContent="center" spacing={0.5}>
              <Skeleton variant="circular" width={26} height={26} />
              <Skeleton variant="circular" width={26} height={26} />
              <Skeleton variant="circular" width={26} height={26} />
            </Stack>
          </TableCell>
        </TableRow>
      ))}
    </>
  );
}

function MobileLoadingCards() {
  return (
    <Stack spacing={1}>
      {Array.from({ length: 5 }).map((_, index) => (
        <Card
          key={index}
          elevation={0}
          sx={{ border: "1px solid", borderColor: THEME.divider, borderRadius: "8px" }}
        >
          <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
            <Stack direction="row" spacing={1.25}>
              <Skeleton variant="rounded" width={38} height={38} />

              <Box sx={{ flex: 1 }}>
                <Skeleton width="55%" />
                <Skeleton width="75%" />
              </Box>

              <Skeleton variant="rounded" width={62} height={21} />
            </Stack>
          </CardContent>
        </Card>
      ))}
    </Stack>
  );
}

/* =========================================================
   EMPTY STATE
========================================================= */

function EmptyState({ search, hasFilters, onClear, onAdd }) {
  const filtered = Boolean(search || hasFilters);

  return (
    <Box sx={{ py: { xs: 4, sm: 5 }, px: 2, textAlign: "center" }}>
      <Box
        sx={{
          width: 44,
          height: 44,
          mx: "auto",
          mb: 1.25,
          borderRadius: "8px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: filtered ? "#f6f7f9" : THEME.primarySoft,
          color: filtered ? THEME.muted : THEME.primary,
          "& svg": { fontSize: 22 },
        }}
      >
        {filtered ? <Search /> : <School />}
      </Box>

      <Typography sx={{ fontSize: "13px", fontWeight: 500, color: "#111" }}>
        {filtered ? "No matching classes" : "No classes found"}
      </Typography>

      <Typography sx={{ mt: 0.5, fontSize: "11.5px", color: THEME.muted }}>
        {filtered
          ? "Try changing your search or filters"
          : "Create your first class to start managing sections and teachers"}
      </Typography>

      <Button
        size="small"
        variant={filtered ? "text" : "contained"}
        color="inherit"
        onClick={filtered ? onClear : onAdd}
        sx={{
          ...BTN_SX,
          mt: 1.5,
          ...(filtered
            ? { color: THEME.muted }
            : {
                background: `${THEME.primary} !important`,
                color: "#fff",
                "&:hover": { background: `${THEME.primary} !important` },
              }),
        }}
      >
        {filtered ? <Close sx={ICON_SX} /> : <Add sx={ICON_SX} />}
        {filtered ? "Clear Filters" : "Add First Class"}
      </Button>
    </Box>
  );
}

/* =========================================================
   CLASS OWNER INFO
========================================================= */

function ClassOwnerInfo({ item, dense }) {
  if (item?.hasSections) {
    const sectionCount = Array.isArray(item?.sections) ? item.sections.length : 0;

    return (
      <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
        <Avatar
          sx={{
            width: dense ? 26 : 28,
            height: dense ? 26 : 28,
            bgcolor: THEME.primarySoft,
            color: THEME.primary,
            borderRadius: "6px",
          }}
        >
          <LayersOutlined sx={{ fontSize: 15 }} />
        </Avatar>

        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: "12.5px", fontWeight: 500, color: "#111", lineHeight: 1.3 }}>
            {sectionCount} {sectionCount === 1 ? "Section" : "Sections"}
          </Typography>

          <Typography sx={{ fontSize: "11px", color: THEME.muted, lineHeight: 1.3 }}>
            Teacher per section
          </Typography>
        </Box>
      </Stack>
    );
  }

  const teacherName = item?.classTeacher?.name || "";
  const hasTeacher = Boolean(teacherName);

  return (
    <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
      <Avatar
        sx={{
          width: dense ? 26 : 28,
          height: dense ? 26 : 28,
          borderRadius: "6px",
          fontSize: "11px",
          fontWeight: 600,
          bgcolor: hasTeacher ? THEME.primarySoft : "#f6f7f9",
          color: hasTeacher ? THEME.primary : THEME.muted,
        }}
      >
        {hasTeacher ? getInitials(teacherName) : <PersonOutline sx={{ fontSize: 15 }} />}
      </Avatar>

      <Box sx={{ minWidth: 0 }}>
        <Typography
          noWrap
          sx={{
            maxWidth: 200,
            fontSize: "12.5px",
            fontWeight: 500,
            color: hasTeacher ? "#111" : THEME.muted,
            lineHeight: 1.3,
          }}
        >
          {hasTeacher ? teacherName : "Not Assigned"}
        </Typography>

        <Typography sx={{ fontSize: "11px", color: THEME.muted, lineHeight: 1.3 }}>
          {hasTeacher ? "Class Teacher" : "Teacher Required"}
        </Typography>
      </Box>
    </Stack>
  );
}

/* =========================================================
   MOBILE CARD
========================================================= */

function MobileClassCard({ item, onEdit, onDelete, onManageSections }) {
  const hasSections = Boolean(item?.hasSections);
  const teacherName = item?.classTeacher?.name || "";
  const isReady = hasSections ? true : Boolean(teacherName);

  return (
    <Card
      elevation={0}
      sx={{
        border: "1px solid",
        borderColor: THEME.divider,
        borderRadius: "8px",
        bgcolor: "#fff",
        overflow: "hidden",
      }}
    >
      <CardContent sx={{ p: 1.5, "&:last-child": { pb: 1.5 } }}>
        <Stack direction="row" alignItems="flex-start" spacing={1.25}>
          <Box
            sx={{
              width: 38,
              height: 38,
              flexShrink: 0,
              borderRadius: "6px",
              bgcolor: THEME.primarySoft,
              color: THEME.primary,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <School sx={{ fontSize: 19 }} />
          </Box>

          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Stack direction="row" alignItems="center" spacing={0.75} flexWrap="wrap">
              <Typography sx={{ fontSize: "13px", fontWeight: 600, color: "#111" }}>
                Class {item?.className || "--"}
              </Typography>

              <Tag
                label={hasSections ? "Sections" : "Single"}
                bg={hasSections ? THEME.primarySoft : "#f1f2f4"}
                color={hasSections ? THEME.primary : "#4b5563"}
              />
            </Stack>

            <Typography sx={{ mt: 0.35, fontSize: "11px", color: THEME.muted }}>
              {item?.status === "INACTIVE" ? "Inactive" : "Active"}
            </Typography>
          </Box>

          <Tag
            icon={isReady ? <CheckCircleOutline /> : <WarningAmberOutlined />}
            label={isReady ? "Ready" : "Needs Teacher"}
            bg={isReady ? THEME.successSoft : THEME.warningSoft}
            color={isReady ? THEME.success : THEME.warning}
          />
        </Stack>

        <Divider sx={{ my: 1.25, borderColor: THEME.divider }} />

        <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <ClassOwnerInfo item={item} dense />
          </Box>

          <Stack direction="row" spacing={0.5} flexShrink={0}>
            <Tooltip title={hasSections ? "Manage Sections" : "No sections in this class"}>
              <span>
                <IconButton
                  size="small"
                  disabled={!hasSections}
                  onClick={() => onManageSections(item)}
                  sx={{ color: THEME.primary, "&:hover": { bgcolor: THEME.primarySoft } }}
                >
                  <LayersOutlined sx={{ fontSize: 18 }} />
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title="Edit Class">
              <IconButton
                size="small"
                onClick={() => onEdit(item)}
                sx={{ color: THEME.info, "&:hover": { bgcolor: THEME.infoSoft } }}
              >
                <Edit sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>

            <Tooltip title="Delete Class">
              <IconButton
                size="small"
                onClick={() => onDelete(item)}
                sx={{ color: "error.main", "&:hover": { bgcolor: "rgba(230,62,57,0.08)" } }}
              >
                <Delete sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}

/* =========================================================
   CLASS FORM DIALOG
========================================================= */

function ClassFormDialog({
  open,
  mode,
  form,
  setForm,
  teachers,
  teachersLoading,
  loading,
  onClose,
  onSubmit,
  fullScreen,
}) {
  const isEdit = mode === "edit";

  const willClearTeacher =
    isEdit &&
    form.hasSections &&
    !form.originalHasSections &&
    Boolean(form.originalClassTeacher);

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      fullWidth
      maxWidth="xs"
      fullScreen={fullScreen}
      PaperProps={{ sx: { borderRadius: fullScreen ? 0 : "8px" } }}
    >
      <DialogTitle sx={{ pb: 1, pt: 2 }}>
        <Stack direction="row" alignItems="flex-start" spacing={1}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}>
              {isEdit ? "Edit Class" : "Create New Class"}
            </Typography>

            <Typography sx={{ fontSize: "12.5px", color: THEME.muted }}>
              {isEdit ? "Update class details" : "Add a new class for this school"}
            </Typography>
          </Box>

          <IconButton size="small" onClick={onClose} disabled={loading} sx={{ mt: -0.5 }}>
            <Close sx={{ fontSize: "18px" }} />
          </IconButton>
        </Stack>
      </DialogTitle>

      <Divider sx={{ borderColor: THEME.divider }} />

      <DialogContent sx={{ pt: 2.5 }}>
        <Stack spacing={2}>
          <TextField
            fullWidth
            size="small"
            label="Class Name"
            placeholder="e.g. 10"
            value={form.className}
            onChange={(e) => setForm((prev) => ({ ...prev, className: e.target.value }))}
            helperText="Example: Nursery, 1, 5, 10, 12"
            autoFocus
            sx={FIELD_SX}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <ClassOutlined sx={{ fontSize: "16px", color: THEME.muted }} />
                </InputAdornment>
              ),
            }}
          />

          <Box
            sx={{
              border: "1px solid",
              borderColor: THEME.divider,
              borderRadius: "6px",
              px: 1.5,
              py: 0.75,
            }}
          >
            <FormControlLabel
              sx={{ m: 0, width: "100%", justifyContent: "space-between" }}
              labelPlacement="start"
              control={
                <Switch
                  checked={form.hasSections}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      hasSections: e.target.checked,
                      classTeacher: e.target.checked ? "" : prev.classTeacher,
                    }))
                  }
                  sx={{
                    "& .MuiSwitch-switchBase.Mui-checked": { color: THEME.primary },
                    "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                      backgroundColor: THEME.primary,
                    },
                  }}
                />
              }
              label={
                <Box>
                  <Typography sx={{ fontSize: "12.5px", fontWeight: 600, color: "#111" }}>
                    This class has sections
                  </Typography>

                  <Typography sx={{ fontSize: "11px", color: THEME.muted }}>
                    e.g. Class 10 - A, B, C
                  </Typography>
                </Box>
              }
            />
          </Box>

          {form.hasSections ? (
            <Alert severity="info" sx={{ borderRadius: "6px", fontSize: "11.5px", py: 0.25 }}>
              {willClearTeacher
                ? "This class currently has a class teacher assigned. Saving will remove that teacher. You can assign teachers per section afterwards."
                : "After creating the class, you can add sections and assign a teacher to each section."}
            </Alert>
          ) : (
            <TextField
              select
              fullWidth
              size="small"
              label="Class Teacher"
              value={form.classTeacher}
              onChange={(e) => setForm((prev) => ({ ...prev, classTeacher: e.target.value }))}
              helperText="Optional — can be assigned later"
              sx={FIELD_SX}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonOutline sx={{ fontSize: "16px", color: THEME.muted }} />
                  </InputAdornment>
                ),
              }}
            >
              <MenuItem value="" sx={{ fontSize: "13px" }}>
                No teacher
              </MenuItem>

              {teachersLoading ? (
                <MenuItem disabled sx={{ fontSize: "13px" }}>
                  Loading teachers...
                </MenuItem>
              ) : teachers.length === 0 ? (
                <MenuItem disabled sx={{ fontSize: "13px" }}>
                  No teachers found
                </MenuItem>
              ) : (
                teachers.map((teacher) => {
                  const teacherId = teacher?.user?._id || teacher?.user?.id || teacher?._id;

                  const teacherName =
                    teacher?.user?.name ||
                    teacher?.name ||
                    teacher?.user?.email ||
                    teacher?.email ||
                    "Teacher";

                  if (!teacherId) return null;

                  return (
                    <MenuItem key={teacherId} value={teacherId} sx={{ fontSize: "13px" }}>
                      {teacherName}
                    </MenuItem>
                  );
                })
              )}
            </TextField>
          )}
        </Stack>
      </DialogContent>

      <Divider sx={{ borderColor: THEME.divider }} />

      <DialogActions sx={{ px: 2.5, py: 1.5 }}>
        <Button onClick={onClose} disabled={loading} sx={{ ...BTN_SX, color: THEME.muted }}>
          Cancel
        </Button>

        <Button
          variant="contained"
          color="inherit"
          onClick={onSubmit}
          disabled={loading || !form.className.trim()}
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
          {loading && <CircularProgress size={14} color="inherit" sx={{ mr: 0.75 }} />}
          {loading
            ? isEdit
              ? "Saving..."
              : "Creating..."
            : isEdit
              ? "Save Changes"
              : "Create Class"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/* =========================================================
   DELETE DIALOG
========================================================= */

function DeleteClassDialog({ open, classItem, loading, onClose, onConfirm }) {
  if (!classItem) return null;

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      fullWidth
      maxWidth="xs"
      PaperProps={{ sx: { borderRadius: "8px" } }}
    >
      <DialogTitle sx={{ pb: 1, pt: 2 }}>
        <Typography sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}>
          Delete Class
        </Typography>

        <Typography sx={{ fontSize: "12.5px", color: THEME.muted }}>
          Class {classItem.className}
        </Typography>
      </DialogTitle>

      <Divider sx={{ borderColor: THEME.divider }} />

      <DialogContent sx={{ pt: 2.5 }}>
        <Typography sx={{ fontSize: "12.5px", color: "#111", lineHeight: 1.6 }}>
          Are you sure you want to delete <strong>Class {classItem.className}</strong>? This
          action cannot be undone.
        </Typography>

        {classItem.hasSections && (
          <Alert severity="warning" sx={{ mt: 1.5, borderRadius: "6px", fontSize: "11.5px" }}>
            This class has sections attached. You&apos;ll need to delete all of its sections
            first.
          </Alert>
        )}
      </DialogContent>

      <Divider sx={{ borderColor: THEME.divider }} />

      <DialogActions sx={{ px: 2.5, py: 1.5 }}>
        <Button onClick={onClose} disabled={loading} sx={{ ...BTN_SX, color: THEME.muted }}>
          Cancel
        </Button>

        <Button
          color="error"
          variant="contained"
          onClick={onConfirm}
          disabled={loading}
          sx={{ ...BTN_SX, "&:hover": { backgroundColor: THEME.errorHover } }}
        >
          {loading && <CircularProgress size={14} color="inherit" sx={{ mr: 0.75 }} />}
          {loading ? "Deleting..." : "Delete"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/* =========================================================
   MAIN PAGE
========================================================= */

export default function ClassesPage() {
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  /* ---- SCHOOL ---- */

  const { data: schoolData, isLoading: schoolLoading, error: schoolError } = useSchool();

  const schoolId =
    schoolData?._id ||
    schoolData?.id ||
    schoolData?.school?._id ||
    schoolData?.school ||
    "";

  /* ---- CLASSES ---- */

  const {
    data: classes = [],
    isLoading,
    refetch,
    isFetching,
  } = useClasses(schoolId ? { school: schoolId } : undefined);

  /* ---- TEACHERS ---- */

  const { data: teachersData = [], isLoading: teachersLoading } = useAllTeachers();

  const teachers = useMemo(() => {
    if (Array.isArray(teachersData)) return teachersData;
    if (Array.isArray(teachersData?.teachers)) return teachersData.teachers;
    if (Array.isArray(teachersData?.data)) return teachersData.data;
    return [];
  }, [teachersData]);

  /* ---- MUTATIONS ---- */

  const { mutate: createClass, isPending: isCreating } = useCreateClass();
  const { mutate: updateClass, isPending: isUpdating } = useUpdateClass();
  const { mutate: deleteClass, isPending: isDeleting } = useDeleteClass();

  /* ---- STATE ---- */

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [createOpen, setCreateOpen] = useState(false);
  const [editDialog, setEditDialog] = useState(null);
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  /* ---- FILTER ---- */

  const filteredClasses = useMemo(() => {
    const query = normalize(search);

    return classes.filter((item) => {
      const teacherName = item?.classTeacher?.name || "";

      const matchesSearch =
        !query ||
        normalize(item?.className).includes(query) ||
        normalize(teacherName).includes(query);

      const matchesType =
        typeFilter === "ALL" ||
        (typeFilter === "WITH_SECTIONS" && item?.hasSections) ||
        (typeFilter === "WITHOUT_SECTIONS" && !item?.hasSections);

      return matchesSearch && matchesType;
    });
  }, [classes, search, typeFilter]);

  /* ---- PAGINATION ---- */

  const totalPages = Math.max(1, Math.ceil(filteredClasses.length / rowsPerPage));

  const paginatedClasses = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredClasses.slice(start, start + rowsPerPage);
  }, [filteredClasses, page, rowsPerPage]);

  useEffect(() => {
    setPage(0);
  }, [search, typeFilter]);

  useEffect(() => {
    if (page > 0 && page >= totalPages) {
      setPage(totalPages - 1);
    }
  }, [page, totalPages]);

  /* ---- STATS ---- */

  const stats = useMemo(() => {
    const withSections = classes.filter((item) => item?.hasSections).length;
    const withoutSections = classes.length - withSections;

    const unassigned = classes.filter(
      (item) => !item?.hasSections && !item?.classTeacher?.name,
    ).length;

    return {
      total: classes.length,
      withSections,
      withoutSections,
      unassigned,
    };
  }, [classes]);

  /* ---- CREATE ---- */

  const openCreate = () => {
    setForm({ ...EMPTY_FORM });
    setCreateOpen(true);
  };

  const closeCreate = () => {
    if (isCreating) return;

    setCreateOpen(false);
    setForm({ ...EMPTY_FORM });
  };

  const handleCreate = () => {
    const className = form.className.trim();

    if (!className || !schoolId) return;

    const payload = {
      school: schoolId,
      className,
      hasSections: Boolean(form.hasSections),
      classTeacher: form.hasSections ? null : form.classTeacher || null,
    };

    createClass(payload, {
      onSuccess: () => {
        setCreateOpen(false);
        setForm({ ...EMPTY_FORM });
        setPage(0);
        refetch();
      },
    });
  };

  /* ---- EDIT ---- */

  const handleEdit = (item) => {
    if (!item?._id) return;

    const teacherId = item?.classTeacher?._id || item?.classTeacher || "";

    setForm({
      className: item.className || "",
      hasSections: Boolean(item.hasSections),
      classTeacher: teacherId,
      originalHasSections: Boolean(item.hasSections),
      originalClassTeacher: teacherId,
    });

    setEditDialog(item);
  };

  const handleUpdate = () => {
    if (!editDialog?._id) return;

    const className = form.className.trim();

    if (!className) return;

    const payload = {
      className,
      hasSections: Boolean(form.hasSections),
      classTeacher: form.hasSections ? null : form.classTeacher || null,
    };

    updateClass(
      { id: editDialog._id, data: payload },
      {
        onSuccess: () => {
          setEditDialog(null);
          setForm({ ...EMPTY_FORM });
          refetch();
        },
      },
    );
  };

  const closeEdit = () => {
    if (isUpdating) return;

    setEditDialog(null);
    setForm({ ...EMPTY_FORM });
  };

  /* ---- DELETE ---- */

  const handleDelete = () => {
    if (!deleteCandidate?._id) return;

    deleteClass(deleteCandidate._id, {
      onSuccess: () => {
        setDeleteCandidate(null);
        refetch();
      },
    });
  };

  /* ---- SECTIONS ---- */

  const handleManageSections = (item) => {
    if (!item?._id) return;

    router.push(`/sections?classId=${item._id}`);
  };

  /* ---- FILTERS ---- */

  const hasFilters = Boolean(search) || typeFilter !== "ALL";

  const clearFilters = () => {
    setSearch("");
    setTypeFilter("ALL");
    setPage(0);
  };

  const handlePageChange = (_, newPage) => setPage(newPage);

  const handleRowsPerPageChange = (event) => {
    setRowsPerPage(Number(event.target.value));
    setPage(0);
  };

  /* ---- UI ---- */

  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      {/* STATS */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            md: "repeat(4, minmax(0, 1fr))",
          },
          gap: 1.25,
          mb: 1.5,
          width: "100%",
          "& > *": { minWidth: 0 },
        }}
      >
        <StatCard
          title="Classes"
          value={stats.total}
          subtitle="Total classes"
          icon={<School />}
          color={THEME.primary}
          background={THEME.primarySoft}
        />

        <StatCard
          title="With Sections"
          value={stats.withSections}
          subtitle="Split into sections"
          icon={<LayersOutlined />}
          color={THEME.info}
          background={THEME.infoSoft}
        />

        <StatCard
          title="Single Class"
          value={stats.withoutSections}
          subtitle="One class teacher"
          icon={<Groups />}
          color={THEME.success}
          background={THEME.successSoft}
        />

        <StatCard
          title="Unassigned"
          value={stats.unassigned}
          subtitle="Need a class teacher"
          icon={<WarningAmberOutlined />}
          color={THEME.warning}
          background={THEME.warningSoft}
        />
      </Box>

      {/* SCHOOL WARNING */}
      {!schoolLoading && !schoolId && (
        <Alert severity="warning" sx={{ mb: 1.5, borderRadius: "6px", fontSize: "12.5px" }}>
          Unable to determine the current school. Please make sure your school configuration
          exists and your account has access to it.
          {schoolError ? " Failed to load school information." : ""}
        </Alert>
      )}

      {/* ONE BOX — header + search + actions + table + pagination */}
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
              Classes
            </Typography>

            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.25 }}>
              <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                {filteredClasses.length} records
              </Typography>

              {hasFilters && (
                <>
                  <Box sx={{ width: 3, height: 3, borderRadius: "50%", bgcolor: THEME.muted }} />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.primary, fontWeight: 500 }}>
                    filtered
                  </Typography>
                </>
              )}

              {isFetching && (
                <>
                  <Box sx={{ width: 3, height: 3, borderRadius: "50%", bgcolor: THEME.muted }} />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>updating</Typography>
                </>
              )}
            </Stack>
          </Box>

          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" rowGap={1}>
            <TextField
              size="small"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search class or teacher..."
              sx={{ ...TOOLBAR_FIELD_SX, width: { xs: "100%", sm: "240px" } }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start" sx={{ mr: 0.5 }}>
                    <Search sx={{ fontSize: "16px", color: THEME.muted }} />
                  </InputAdornment>
                ),
                endAdornment: search ? (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setSearch("")} sx={{ p: 0.25 }}>
                      <Close sx={{ fontSize: "15px" }} />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              }}
            />

            <TextField
              select
              size="small"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              sx={{ ...TOOLBAR_FIELD_SX, width: { xs: "100%", sm: 150 } }}
            >
              <MenuItem value="ALL" sx={{ fontSize: "13px" }}>
                All Types
              </MenuItem>
              <MenuItem value="WITH_SECTIONS" sx={{ fontSize: "13px" }}>
                With Sections
              </MenuItem>
              <MenuItem value="WITHOUT_SECTIONS" sx={{ fontSize: "13px" }}>
                Single Class
              </MenuItem>
            </TextField>

            <Tooltip title="Refresh">
              <span>
                <IconButton
                  onClick={() => refetch()}
                  disabled={isFetching}
                  sx={{
                    width: CONTROL_H,
                    height: CONTROL_H,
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
                  {isFetching ? (
                    <CircularProgress size={15} sx={{ color: THEME.primary }} />
                  ) : (
                    <Refresh sx={{ fontSize: "17px" }} />
                  )}
                </IconButton>
              </span>
            </Tooltip>

            <Button
              variant="contained"
              color="inherit"
              size="small"
              onClick={openCreate}
              disabled={!schoolId}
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
              <Add sx={ICON_SX} />
              Add Class
            </Button>
          </Stack>
        </Stack>

        {/* DESKTOP TABLE */}
        <Box sx={{ display: { xs: "none", md: "block" }, width: "100%", minWidth: 0 }}>
          <TableContainer
            sx={{
              width: "100%",
              overflowX: "auto",
              "&::-webkit-scrollbar": { height: 6 },
              "&::-webkit-scrollbar-thumb": {
                backgroundColor: THEME.divider,
                borderRadius: 10,
              },
            }}
          >
            <Table
              size="small"
              sx={{
                width: "100%",
                minWidth: 880,
                tableLayout: "fixed",

                "& .MuiTableCell-root": {
                  px: 1.75,
                  py: 0.9,
                  borderBottom: "1px solid",
                  borderColor: THEME.divider,
                  verticalAlign: "middle",
                  overflow: "hidden",
                },

                "& .MuiTableHead-root .MuiTableCell-root": {
                  height: 40,
                  bgcolor: THEME.primary,
                  color: THEME.headerText,
                  fontSize: "11.5px",
                  fontWeight: 600,
                  letterSpacing: "0.5px",
                  whiteSpace: "nowrap",
                  borderBottom: "none",
                },

                "& .MuiTableBody-root .MuiTableRow-root": { height: 48 },

                "& .MuiTableBody-root .MuiTableRow-root:nth-of-type(even)": {
                  bgcolor: THEME.zebra,
                },

                "& .MuiTableBody-root .MuiTableRow-root:hover": {
                  bgcolor: THEME.primarySoft,
                },

                "& .MuiTableBody-root .MuiTableRow-root:last-child td": {
                  borderBottom: "none",
                },

                "& .MuiTableBody-root .MuiTableCell-root": { fontSize: "12.5px" },
              }}
            >
              {/* TABLE HEADER */}
              <TableHead>
                <TableRow>
                  {[
                    ["CLASS", "20%", "left"],
                    ["SECTIONS / TEACHER", "28%", "left"],
                    ["TYPE", "16%", "left"],
                    ["STATUS", "18%", "left"],
                    ["ACTION", "18%", "center"],
                  ].map(([label, width, align]) => (
                    <TableCell key={label} align={align} sx={{ width }}>
                      {label}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>

              {/* TABLE BODY */}
              <TableBody>
                {isLoading ? (
                  <LoadingRows />
                ) : paginatedClasses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} sx={{ borderBottom: "none" }}>
                      <EmptyState
                        search={search}
                        hasFilters={hasFilters}
                        onClear={clearFilters}
                        onAdd={openCreate}
                      />
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedClasses.map((item) => {
                    const isReady = item?.hasSections
                      ? true
                      : Boolean(item?.classTeacher?.name);

                    const hasSections = Boolean(item?.hasSections);

                    return (
                      <TableRow key={item?._id}>
                        {/* CLASS */}
                        <TableCell>
                          <Stack
                            direction="row"
                            alignItems="center"
                            spacing={1}
                            sx={{ minWidth: 0 }}
                          >
                            <Box
                              sx={{
                                width: 28,
                                height: 28,
                                flexShrink: 0,
                                borderRadius: "6px",
                                bgcolor: THEME.primarySoft,
                                color: THEME.primary,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              <School sx={{ fontSize: 16 }} />
                            </Box>

                            <Box sx={{ minWidth: 0 }}>
                              <Typography
                                noWrap
                                sx={{ fontSize: "13px", fontWeight: 500, color: "#111", lineHeight: 1.3 }}
                              >
                                Class {item?.className || "--"}
                              </Typography>

                              <Typography
                                noWrap
                                sx={{ fontSize: "11px", color: THEME.muted, lineHeight: 1.3 }}
                              >
                                Academic Class
                              </Typography>
                            </Box>
                          </Stack>
                        </TableCell>

                        {/* SECTIONS / TEACHER */}
                        <TableCell>
                          <ClassOwnerInfo item={item} />
                        </TableCell>

                        {/* TYPE */}
                        <TableCell>
                          <Tag
                            icon={hasSections ? <ViewModuleOutlined /> : <ArticleOutlined />}
                            label={hasSections ? "Sections" : "Single"}
                            bg={hasSections ? THEME.primarySoft : "#f1f2f4"}
                            color={hasSections ? THEME.primary : "#4b5563"}
                            minWidth={84}
                          />
                        </TableCell>

                        {/* STATUS */}
                        <TableCell>
                          <Tag
                            icon={isReady ? <CheckCircleOutline /> : <WarningAmberOutlined />}
                            label={isReady ? "Ready" : "Needs Teacher"}
                            bg={isReady ? THEME.successSoft : THEME.warningSoft}
                            color={isReady ? THEME.success : THEME.warning}
                            minWidth={isReady ? 72 : 110}
                          />
                        </TableCell>

                        {/* ACTION */}
                        <TableCell align="center">
                          <Stack
                            direction="row"
                            justifyContent="center"
                            alignItems="center"
                            spacing={0.5}
                          >
                            <Tooltip
                              title={
                                hasSections ? "Manage Sections" : "No sections in this class"
                              }
                            >
                              <span>
                                <IconButton
                                  size="small"
                                  disabled={!hasSections}
                                  onClick={() => handleManageSections(item)}
                                  sx={{
                                    color: THEME.primary,
                                    "&:hover": { bgcolor: THEME.primarySoft },
                                  }}
                                >
                                  <LayersOutlined sx={{ fontSize: "17px" }} />
                                </IconButton>
                              </span>
                            </Tooltip>

                            <Tooltip title="Edit Class">
                              <span>
                                <IconButton
                                  size="small"
                                  onClick={() => handleEdit(item)}
                                  sx={{
                                    color: THEME.info,
                                    "&:hover": { bgcolor: THEME.infoSoft },
                                  }}
                                >
                                  <Edit sx={{ fontSize: "17px" }} />
                                </IconButton>
                              </span>
                            </Tooltip>

                            <Tooltip title="Delete Class">
                              <span>
                                <IconButton
                                  size="small"
                                  onClick={() => setDeleteCandidate(item)}
                                  disabled={!item?._id || isDeleting}
                                  sx={{
                                    color: "error.main",
                                    "&:hover": { bgcolor: "rgba(230,62,57,0.08)" },
                                  }}
                                >
                                  <Delete sx={{ fontSize: "17px" }} />
                                </IconButton>
                              </span>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>

        {/* MOBILE */}
        <Box
          sx={{
            display: { xs: "block", md: "none" },
            p: 1.25,
            bgcolor: THEME.zebra,
          }}
        >
          {isLoading ? (
            <MobileLoadingCards />
          ) : paginatedClasses.length === 0 ? (
            <Box
              sx={{
                bgcolor: "#fff",
                borderRadius: "8px",
                border: "1px solid",
                borderColor: THEME.divider,
              }}
            >
              <EmptyState
                search={search}
                hasFilters={hasFilters}
                onClear={clearFilters}
                onAdd={openCreate}
              />
            </Box>
          ) : (
            <Stack spacing={1}>
              {paginatedClasses.map((item) => (
                <MobileClassCard
                  key={item?._id}
                  item={item}
                  onEdit={handleEdit}
                  onDelete={setDeleteCandidate}
                  onManageSections={handleManageSections}
                />
              ))}
            </Stack>
          )}
        </Box>

        {/* PAGINATION */}
        {!isLoading && filteredClasses.length > 0 && (
          <TablePagination
            component="div"
            count={filteredClasses.length}
            page={page}
            onPageChange={handlePageChange}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={handleRowsPerPageChange}
            rowsPerPageOptions={PAGE_SIZE_OPTIONS}
            labelRowsPerPage="Rows:"
            labelDisplayedRows={({ from, to, count }) => `${from}-${to} of ${count}`}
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
        )}
      </Paper>

      {/* CREATE DIALOG */}
      <ClassFormDialog
        open={createOpen}
        mode="create"
        form={form}
        setForm={setForm}
        teachers={teachers}
        teachersLoading={teachersLoading}
        loading={isCreating || schoolLoading}
        onClose={closeCreate}
        onSubmit={handleCreate}
        fullScreen={isMobile}
      />

      {/* EDIT DIALOG */}
      <ClassFormDialog
        open={Boolean(editDialog)}
        mode="edit"
        form={form}
        setForm={setForm}
        teachers={teachers}
        teachersLoading={teachersLoading}
        loading={isUpdating}
        onClose={closeEdit}
        onSubmit={handleUpdate}
        fullScreen={isMobile}
      />

      {/* DELETE DIALOG */}
      <DeleteClassDialog
        open={Boolean(deleteCandidate)}
        classItem={deleteCandidate}
        loading={isDeleting}
        onClose={() => {
          if (!isDeleting) setDeleteCandidate(null);
        }}
        onConfirm={handleDelete}
      />
    </Box>
  );
}