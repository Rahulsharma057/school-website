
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
  Chip,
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
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import {
  useClasses,
  useCreateClass,
  useUpdateClass,
  useDeleteClass,
} from "@/hooks/useClasses";

import { useAllTeachers } from "@/hooks/useTeacher";
import { useSchool } from "@/hooks/useSchool";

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

const normalize = (value = "") =>
  String(value ?? "").trim().toLowerCase();

const getInitials = (name = "") =>
  String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((item) => item[0]?.toUpperCase())
    .join("") || "?";

const avatarColors = [
  "#2563eb",
  "#7c3aed",
  "#059669",
  "#ea580c",
  "#dc2626",
  "#0891b2",
];

const getAvatarColor = (name = "") => {
  const code = name.charCodeAt(0) || 0;
  return avatarColors[code % avatarColors.length];
};

/* =========================================================
   STAT CARD
========================================================= */


function StatCard({
  title,
  value,
  subtitle,
  icon,
  color,
  background,
}) {
  return (
    <Card
      elevation={0}
      sx={{
        height: "100%",
        border: "1px solid #e2e8f0",
        borderRadius: 2,
        background: "#fff",
        transition: "border-color .2s ease, box-shadow .2s ease, transform .2s ease",
        "&:hover": {
          borderColor: color,
          boxShadow: "0 4px 14px rgba(15,23,42,.06)",
          transform: "translateY(-2px)",
        },
        "@media (prefers-reduced-motion: reduce)": {
          transition: "none",
          "&:hover": { transform: "none" },
        },
      }}
    >
      <CardContent
        sx={{
          height: "100%",
          display: "flex",
          alignItems: "center",
          p: { xs: 1.25, sm: 1.5, md: 1.75 },
          "&:last-child": {
            pb: { xs: 1.25, sm: 1.5, md: 1.75 },
          },
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          spacing={{ xs: 1, sm: 1.5 }}
          sx={{ width: "100%", minWidth: 0 }}
        >
          {/* ICON */}
          <Box
            sx={{
              width: { xs: 36, sm: 42 },
              height: { xs: 36, sm: 42 },
              flexShrink: 0,
              borderRadius: 1.75,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: background,
              color,
              "& svg": {
                fontSize: { xs: 19, sm: 22 },
              },
            }}
          >
            {icon}
          </Box>

          {/* TITLE + SUBTITLE */}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              title={title}
              sx={{
                fontSize: { xs: 12, sm: 13 },
                lineHeight: 1.3,
                fontWeight: 700,
                color: "#1e293b",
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
                fontSize: { xs: 10.5, sm: 11.5 },
                lineHeight: 1.3,
                color: "#64748b",
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {subtitle}
            </Typography>
          </Box>

          {/* VALUE */}
          <Typography
            sx={{
              flexShrink: 0,
              minWidth: { xs: 24, sm: 32 },
              textAlign: "right",
              fontSize: { xs: 22, sm: 26 },
              lineHeight: 1,
              fontWeight: 800,
              color,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {value}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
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
          {/* Class */}
          <TableCell>
            <Skeleton width={120} />
          </TableCell>

          {/* Sections / Teacher */}
          <TableCell>
            <Stack direction="row" spacing={1} alignItems="center">
              <Skeleton variant="circular" width={32} height={32} />
              <Box>
                <Skeleton width={110} />
                <Skeleton width={70} />
              </Box>
            </Stack>
          </TableCell>

          {/* Type */}
          <TableCell>
            <Skeleton width={90} height={24} />
          </TableCell>

          {/* Status */}
          <TableCell>
            <Skeleton width={110} height={24} />
          </TableCell>

          {/* Actions */}
          <TableCell align="right">
            <Stack
              direction="row"
              justifyContent="flex-end"
              spacing={0.5}
            >
              <Skeleton variant="circular" width={32} height={32} />
              <Skeleton variant="circular" width={32} height={32} />
              <Skeleton variant="circular" width={32} height={32} />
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
          sx={{
            border: "1px solid #e2e8f0",
            borderRadius: 2,
          }}
        >
          <CardContent sx={{ p: 1.5 }}>
            <Stack direction="row" spacing={1.25}>
              <Skeleton variant="rounded" width={40} height={40} />

              <Box sx={{ flex: 1 }}>
                <Skeleton width="55%" />
                <Skeleton width="75%" />
              </Box>

              <Skeleton variant="rounded" width={65} height={24} />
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

function EmptyState({
  search,
  hasFilters,
  onClear,
  onAdd,
}) {
  const filtered = Boolean(search || hasFilters);

  return (
    <Box
      sx={{
        py: { xs: 6, sm: 8 },
        px: 2,
        textAlign: "center",
      }}
    >
      <Box
        sx={{
          width: 56,
          height: 56,
          mx: "auto",
          mb: 1.5,
          borderRadius: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: filtered ? "#f8fafc" : "#eff6ff",
          color: filtered ? "#94a3b8" : "#2563eb",
        }}
      >
        {filtered ? <Search /> : <School />}
      </Box>

      <Typography
        sx={{
          fontSize: 14,
          fontWeight: 800,
          color: "#334155",
        }}
      >
        {filtered ? "No matching classes" : "No classes found"}
      </Typography>

      <Typography
        sx={{
          mt: 0.5,
          fontSize: 11.5,
          color: "#94a3b8",
        }}
      >
        {filtered
          ? "Try changing your search or filters."
          : "Create your first class to start managing sections and teachers."}
      </Typography>

      <Button
        size="small"
        variant={filtered ? "text" : "contained"}
        startIcon={
          filtered ? (
            <Close fontSize="small" />
          ) : (
            <Add fontSize="small" />
          )
        }
        onClick={filtered ? onClear : onAdd}
        sx={{
          mt: 1.5,
          minHeight: 38,
          px: 1.75,
          textTransform: "none",
          fontWeight: 700,
          borderRadius: 1.5,
          boxShadow: "none",
        }}
      >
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
    const sectionCount = Array.isArray(item?.sections)
      ? item.sections.length
      : 0;

    return (
      <Stack
        direction="row"
        alignItems="center"
        spacing={1}
        sx={{ minWidth: 0 }}
      >
        <Avatar
          sx={{
            width: dense ? 30 : 34,
            height: dense ? 30 : 34,
            bgcolor: "#f5f3ff",
            color: "#7c3aed",
            borderRadius: 1.5,
          }}
        >
          <LayersOutlined sx={{ fontSize: 16 }} />
        </Avatar>

        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontSize: 11,
              fontWeight: 700,
              color: "#334155",
              lineHeight: 1.4,
            }}
          >
            {sectionCount}{" "}
            {sectionCount === 1 ? "Section" : "Sections"}
          </Typography>

          <Typography
            sx={{
              fontSize: 9.5,
              fontWeight: 500,
              color: "#94a3b8",
              mt: 0.2,
              lineHeight: 1.3,
            }}
          >
            Teacher per section
          </Typography>
        </Box>
      </Stack>
    );
  }

  const teacherName = item?.classTeacher?.name || "";
  const hasTeacher = Boolean(teacherName);

  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={1}
      sx={{ minWidth: 0 }}
    >
      <Avatar
        sx={{
          width: dense ? 30 : 34,
          height: dense ? 30 : 34,
          borderRadius: 1.5,
          fontSize: 10,
          fontWeight: 800,
          bgcolor: hasTeacher
            ? getAvatarColor(teacherName)
            : "#f8fafc",
          color: hasTeacher ? "#fff" : "#94a3b8",
        }}
      >
        {hasTeacher ? (
          getInitials(teacherName)
        ) : (
          <PersonOutline sx={{ fontSize: 16 }} />
        )}
      </Avatar>

      <Box sx={{ minWidth: 0 }}>
        <Typography
          noWrap
          sx={{
            maxWidth: 200,
            fontSize: 11,
            fontWeight: 700,
            color: hasTeacher ? "#334155" : "#94a3b8",
            lineHeight: 1.4,
          }}
        >
          {hasTeacher ? teacherName : "Not Assigned"}
        </Typography>

        <Typography
          sx={{
            fontSize: 9.5,
            fontWeight: 500,
            color: "#94a3b8",
            mt: 0.2,
            lineHeight: 1.3,
          }}
        >
          {hasTeacher ? "Class Teacher" : "Teacher Required"}
        </Typography>
      </Box>
    </Stack>
  );
}

/* =========================================================
   MOBILE CARD
========================================================= */

function MobileClassCard({
  item,
  onEdit,
  onDelete,
  onManageSections,
}) {
  const hasSections = Boolean(item?.hasSections);
  const teacherName = item?.classTeacher?.name || "";

  const isReady = hasSections
    ? true
    : Boolean(teacherName);

  return (
    <Card
      elevation={0}
      sx={{
        border: "1px solid #e2e8f0",
        borderRadius: 2,
        background: "#fff",
        overflow: "hidden",
      }}
    >
      <CardContent
        sx={{
          p: 1.5,
          "&:last-child": {
            pb: 1.5,
          },
        }}
      >
        <Stack
          direction="row"
          alignItems="flex-start"
          spacing={1.25}
        >
          <Box
            sx={{
              width: 42,
              height: 42,
              flexShrink: 0,
              borderRadius: 1.5,
              bgcolor: "#eff6ff",
              color: "#2563eb",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <School sx={{ fontSize: 21 }} />
          </Box>

          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.75}
              flexWrap="wrap"
            >
              <Typography
                sx={{
                  fontSize: 13,
                  fontWeight: 800,
                  color: "#0f172a",
                }}
              >
                Class {item?.className || "—"}
              </Typography>

              <Chip
                label={hasSections ? "Sections" : "No sections"}
                size="small"
                sx={{
                  height: 21,
                  borderRadius: 1,
                  bgcolor: hasSections ? "#f5f3ff" : "#f1f5f9",
                  color: hasSections ? "#7c3aed" : "#475569",
                  fontSize: 9.5,
                  fontWeight: 800,
                }}
              />
            </Stack>

            <Typography
              sx={{
                mt: 0.35,
                fontSize: 10,
                color: "#94a3b8",
              }}
            >
              {item?.status === "INACTIVE" ? "Inactive" : "Active"}
            </Typography>
          </Box>

          {isReady ? (
            <Chip
              icon={
                <CheckCircleOutline
                  sx={{ fontSize: "13px !important" }}
                />
              }
              label="Ready"
              size="small"
              color="success"
              sx={{
                flexShrink: 0,
                height: 23,
                borderRadius: 1,
                fontSize: 9,
                fontWeight: 800,
              }}
            />
          ) : (
            <Chip
              icon={
                <WarningAmberOutlined
                  sx={{ fontSize: "13px !important" }}
                />
              }
              label="Needs Teacher"
              size="small"
              color="warning"
              variant="outlined"
              sx={{
                flexShrink: 0,
                height: 23,
                borderRadius: 1,
                fontSize: 8.5,
                fontWeight: 800,
                maxWidth: 105,
              }}
            />
          )}
        </Stack>

        <Divider sx={{ my: 1.25 }} />

        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          gap={1}
        >
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <ClassOwnerInfo item={item} dense />
          </Box>

          <Stack direction="row" spacing={0.5} flexShrink={0}>
            {hasSections && (
              <IconButton
                onClick={() => onManageSections(item)}
                sx={{
                  width: 30,
                  height: 38,
                  borderRadius: 1.25,
                  border: "1px solid #e2e8f0",
                  color: "#7c3aed",
                }}
              >
                <LayersOutlined sx={{ fontSize: 18 }} />
              </IconButton>
            )}

            <IconButton
              onClick={() => onEdit(item)}
              sx={{
                width: 30,
                height: 38,
                borderRadius: 1.25,
                border: "1px solid #e2e8f0",
                color: "#64748b",
              }}
            >
              <Edit sx={{ fontSize: 18 }} />
            </IconButton>

            <IconButton
              onClick={() => onDelete(item)}
              sx={{
                width: 30,
                height: 38,
                borderRadius: 1.25,
                border: "1px solid #e2e8f0",
                color: "#64748b",
              }}
            >
              <Delete sx={{ fontSize: 18 }} />
            </IconButton>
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
      PaperProps={{
        sx: {
          width: "100%",
          borderRadius: { xs: 2.5, sm: 3 },
          m: { xs: 1.5, sm: 2 },
        },
      }}
    >
      <DialogTitle
        sx={{
          px: { xs: 1.75, sm: 2.25 },
          py: 1.5,
          borderBottom: "1px solid #eef2f7",
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1}>
          <Box
            sx={{
              width: 36,
              height: 36,
              flexShrink: 0,
              borderRadius: 1.5,
              bgcolor: "#eff6ff",
              color: "#2563eb",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {isEdit ? <Edit fontSize="small" /> : <Add fontSize="small" />}
          </Box>

          <Box sx={{ flex: 1 }}>
            <Typography
              sx={{
                fontSize: 15,
                fontWeight: 800,
                color: "#0f172a",
              }}
            >
              {isEdit ? "Edit Class" : "Create New Class"}
            </Typography>

            <Typography sx={{ fontSize: 10.5, color: "#94a3b8" }}>
              {isEdit
                ? "Update class details"
                : "Add a new class for this school"}
            </Typography>
          </Box>

          <IconButton
            size="small"
            onClick={onClose}
            disabled={loading}
          >
            <Close fontSize="small" />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent
        sx={{
          px: { xs: 1.75, sm: 2.25 },
          py: 2,
        }}
      >
        <Stack spacing={1.5}>
          <TextField
            fullWidth
            size="small"
            label="Class Name"
            placeholder="e.g. 10"
            value={form.className}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                className: e.target.value,
              }))
            }
            helperText="Example: Nursery, 1, 5, 10, 12"
            autoFocus
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <ClassOutlined fontSize="small" />
                </InputAdornment>
              ),
            }}
          />

          <Box
            sx={{
              border: "1px solid #e2e8f0",
              borderRadius: 1.5,
              px: 1.5,
              py: 1,
            }}
          >
            <FormControlLabel
              sx={{
                m: 0,
                width: "100%",
                justifyContent: "space-between",
              }}
              labelPlacement="start"
              control={
                <Switch
                  checked={form.hasSections}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      hasSections: e.target.checked,
                      classTeacher: e.target.checked
                        ? ""
                        : prev.classTeacher,
                    }))
                  }
                />
              }
              label={
                <Box>
                  <Typography
                    sx={{
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: "#334155",
                    }}
                  >
                    This class has sections
                  </Typography>

                  <Typography sx={{ fontSize: 10, color: "#94a3b8" }}>
                    e.g. Class 10 - A, B, C
                  </Typography>
                </Box>
              }
            />
          </Box>

          {form.hasSections ? (
            <Alert
              severity="info"
              sx={{
                borderRadius: 1.5,
                fontSize: 11,
                py: 0.25,
              }}
            >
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
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  classTeacher: e.target.value,
                }))
              }
              helperText="Optional — can be assigned later"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonOutline fontSize="small" />
                  </InputAdornment>
                ),
              }}
            >
              <MenuItem value="">No teacher</MenuItem>

              {teachersLoading ? (
                <MenuItem disabled>Loading teachers...</MenuItem>
              ) : teachers.length === 0 ? (
                <MenuItem disabled>No teachers found</MenuItem>
              ) : (
                teachers.map((teacher) => {
                  const teacherId =
                    teacher?.user?._id ||
                    teacher?.user?.id ||
                    teacher?._id;

                  const teacherName =
                    teacher?.user?.name ||
                    teacher?.name ||
                    teacher?.user?.email ||
                    teacher?.email ||
                    "Teacher";

                  if (!teacherId) return null;

                  return (
                    <MenuItem key={teacherId} value={teacherId}>
                      {teacherName}
                    </MenuItem>
                  );
                })
              )}
            </TextField>
          )}
        </Stack>
      </DialogContent>

      <DialogActions
        sx={{
          px: { xs: 1.75, sm: 2.25 },
          py: 1.25,
          borderTop: "1px solid #eef2f7",
          gap: 0.75,
        }}
      >
        <Button
          onClick={onClose}
          disabled={loading}
          sx={{
            minHeight: 40,
            textTransform: "none",
            color: "#64748b",
          }}
        >
          Cancel
        </Button>

        <Button
          variant="contained"
          onClick={onSubmit}
          disabled={loading || !form.className.trim()}
          startIcon={
            loading ? (
              <CircularProgress size={15} color="inherit" />
            ) : isEdit ? (
              <Edit />
            ) : (
              <Add />
            )
          }
          sx={{
            minHeight: 40,
            px: 1.75,
            textTransform: "none",
            fontWeight: 700,
            borderRadius: 1.5,
            boxShadow: "none",
          }}
        >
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

function DeleteClassDialog({
  open,
  classItem,
  loading,
  onClose,
  onConfirm,
}) {
  if (!classItem) return null;

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      fullWidth
      maxWidth="xs"
      PaperProps={{
        sx: {
          borderRadius: 2.5,
          m: { xs: 1.5, sm: 2 },
        },
      }}
    >
      <DialogTitle
        sx={{
          px: 2.25,
          py: 1.75,
          display: "flex",
          alignItems: "center",
          gap: 1,
          fontWeight: 800,
          color: "#991b1b",
          fontSize: 16,
        }}
      >
        <WarningAmberOutlined color="error" />
        Delete Class
      </DialogTitle>

      <DialogContent sx={{ px: 2.25 }}>
        <Typography
          sx={{
            fontSize: 13,
            color: "#475569",
            lineHeight: 1.7,
          }}
        >
          Are you sure you want to delete{" "}
          <strong>Class {classItem.className}</strong>?
        </Typography>

        {classItem.hasSections && (
          <Alert
            severity="warning"
            sx={{
              mt: 1.5,
              borderRadius: 1.5,
              fontSize: 11.5,
            }}
          >
            This class has sections attached. You'll need to delete all of
            its sections first.
          </Alert>
        )}

        <Alert
          severity="warning"
          sx={{
            mt: 1.5,
            borderRadius: 1.5,
            fontSize: 11.5,
          }}
        >
          This action cannot be undone.
        </Alert>
      </DialogContent>

      <DialogActions
        sx={{
          px: 2.25,
          pb: 1.75,
          gap: 0.75,
        }}
      >
        <Button
          onClick={onClose}
          disabled={loading}
          sx={{
            minHeight: 40,
            textTransform: "none",
            color: "#64748b",
          }}
        >
          Cancel
        </Button>

        <Button
          color="error"
          variant="contained"
          onClick={onConfirm}
          disabled={loading}
          startIcon={
            loading ? (
              <CircularProgress size={15} color="inherit" />
            ) : (
              <Delete />
            )
          }
          sx={{
            minHeight: 40,
            textTransform: "none",
            fontWeight: 700,
            borderRadius: 1.5,
            boxShadow: "none",
          }}
        >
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

  /* =======================================================
     SCHOOL
  ======================================================= */

  const {
    data: schoolData,
    isLoading: schoolLoading,
    error: schoolError,
  } = useSchool();

  const schoolId =
    schoolData?._id ||
    schoolData?.id ||
    schoolData?.school?._id ||
    schoolData?.school ||
    "";

  /* =======================================================
     CLASSES
  ======================================================= */

  const {
    data: classes = [],
    isLoading,
    refetch,
    isFetching,
  } = useClasses(
    schoolId ? { school: schoolId } : undefined
  );

  /* =======================================================
     TEACHERS
  ======================================================= */

  const {
    data: teachersData = [],
    isLoading: teachersLoading,
  } = useAllTeachers();

  const teachers = useMemo(() => {
    if (Array.isArray(teachersData)) {
      return teachersData;
    }

    if (Array.isArray(teachersData?.teachers)) {
      return teachersData.teachers;
    }

    if (Array.isArray(teachersData?.data)) {
      return teachersData.data;
    }

    return [];
  }, [teachersData]);

  /* =======================================================
     MUTATIONS
  ======================================================= */

  const {
    mutate: createClass,
    isPending: isCreating,
  } = useCreateClass();

  const {
    mutate: updateClass,
    isPending: isUpdating,
  } = useUpdateClass();

  const {
    mutate: deleteClass,
    isPending: isDeleting,
  } = useDeleteClass();

  /* =======================================================
     STATE
  ======================================================= */

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [createOpen, setCreateOpen] = useState(false);
  const [editDialog, setEditDialog] = useState(null);
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  /* =======================================================
     FILTER
  ======================================================= */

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

  /* =======================================================
     PAGINATION
  ======================================================= */

  const totalPages = Math.max(
    1,
    Math.ceil(filteredClasses.length / rowsPerPage)
  );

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

  /* =======================================================
     STATS
  ======================================================= */

  const stats = useMemo(() => {
    const withSections = classes.filter(
      (item) => item?.hasSections
    ).length;

    const withoutSections = classes.length - withSections;

    const unassigned = classes.filter(
      (item) =>
        !item?.hasSections &&
        !item?.classTeacher?.name
    ).length;

    return {
      total: classes.length,
      withSections,
      withoutSections,
      unassigned,
    };
  }, [classes]);

  /* =======================================================
     CREATE
  ======================================================= */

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
      classTeacher: form.hasSections
        ? null
        : form.classTeacher || null,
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

  /* =======================================================
     EDIT
  ======================================================= */

  const handleEdit = (item) => {
    if (!item?._id) return;

    const teacherId =
      item?.classTeacher?._id ||
      item?.classTeacher ||
      "";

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
      classTeacher: form.hasSections
        ? null
        : form.classTeacher || null,
    };

    updateClass(
      {
        id: editDialog._id,
        data: payload,
      },
      {
        onSuccess: () => {
          setEditDialog(null);
          setForm({ ...EMPTY_FORM });
          refetch();
        },
      }
    );
  };

  const closeEdit = () => {
    if (isUpdating) return;

    setEditDialog(null);
    setForm({ ...EMPTY_FORM });
  };

  /* =======================================================
     DELETE
  ======================================================= */

  const handleDelete = () => {
    if (!deleteCandidate?._id) return;

    deleteClass(deleteCandidate._id, {
      onSuccess: () => {
        setDeleteCandidate(null);
        refetch();
      },
    });
  };

  /* =======================================================
     SECTIONS
  ======================================================= */

  const handleManageSections = (item) => {
    if (!item?._id) return;

    router.push(`/sections?classId=${item._id}`);
  };

  /* =======================================================
     FILTERS
  ======================================================= */

  const hasFilters = Boolean(search) || typeFilter !== "ALL";

  const clearFilters = () => {
    setSearch("");
    setTypeFilter("ALL");
    setPage(0);
  };

  const handlePageChange = (_, newPage) => {
    setPage(newPage);
  };

  const handleRowsPerPageChange = (event) => {
    setRowsPerPage(Number(event.target.value));
    setPage(0);
  };

  /* =======================================================
     UI
  ======================================================= */

  return (
    <Box
      sx={{
        width: "100%",
        minHeight: "100%",
        bgcolor: "#f6f8fc",
        px: {
          xs: 1,
          sm: 1.5,
          md: 0,
          lg: 1,
        },
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: 1600,
          mx: "auto",
        }}
      >
        {/* STATS */}

<Box
  sx={{
    display: "grid",
    gridTemplateColumns: {
      xs: "repeat(2, minmax(0, 1fr))",
      sm: "repeat(2, minmax(0, 1fr))",
      md: "repeat(4, minmax(0, 1fr))",
    },
    gap: { xs: 1, sm: 1.25, md: 1.5 },
    mb: 2,
    width: "100%",
    "& > *": {
      minWidth: 0,
    },
  }}
>
  <StatCard
    title="Classes"
    value={stats.total}
    subtitle="Total classes"
    icon={<School sx={{ fontSize: 19 }} />}
    color="#2563eb"
    background="#eff6ff"
  />

  <StatCard
    title="With Sections"
    value={stats.withSections}
    subtitle="Split into sections"
    icon={<LayersOutlined sx={{ fontSize: 19 }} />}
    color="#7c3aed"
    background="#f5f3ff"
  />

  <StatCard
    title="Single Class"
    value={stats.withoutSections}
    subtitle="One class teacher"
    icon={<Groups sx={{ fontSize: 19 }} />}
    color="#059669"
    background="#ecfdf5"
  />

  <StatCard
    title="Unassigned"
    value={stats.unassigned}
    subtitle="Need a class teacher"
    icon={<WarningAmberOutlined sx={{ fontSize: 19 }} />}
    color="#d97706"
    background="#fffbeb"
  />
</Box>

        {/* SCHOOL WARNING */}

        {!schoolLoading && !schoolId && (
          <Alert
            severity="warning"
            sx={{
              mb: 1.5,
              borderRadius: 1.5,
            }}
          >
            Unable to determine the current school. Please make sure your
            school configuration exists and your account has access to it.
            {schoolError
              ? " Failed to load school information."
              : ""}
          </Alert>
        )}

        {/* MAIN CARD */}

        <Paper
          elevation={0}
          sx={{
            width: "100%",
            borderRadius: {
              xs: 2,
              sm: 2.5,
            },
            border: "1px solid #e2e8f0",
            overflow: "hidden",
            bgcolor: "#fff",
          }}
        >
          {/* TOOLBAR */}

         
<Box
  sx={{
    px: { xs: 1.5, sm: 2, md: 2 },
    py: { xs: 1.5, sm: 1.75 },
    bgcolor: "#ffffff",
    borderBottom: "1px solid #e9e3f1",
  }}
>
  <Box
    sx={{
      display: "flex",
      alignItems: { xs: "stretch", md: "center" },
      gap: 1.25,
      flexWrap: { xs: "wrap", md: "nowrap" },
      width: "100%",
    }}
  >
    {/* TITLE */}
    <Stack
      direction="row"
      alignItems="center"
      spacing={1}
      sx={{
        flexShrink: 0,
        minWidth: { xs: "100%", md: 165 },
      }}
    >
      <Box
        sx={{
          width: 37,
          height: 37,
          flexShrink: 0,
          borderRadius: "9px",
          bgcolor: "#f0eafb",
          color: "#5b21b6",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <School sx={{ fontSize: 20 }} />
      </Box>

      <Box>
        <Stack direction="row" alignItems="center" spacing={0.8}>
          <Typography
            sx={{
              fontSize: 14,
              fontWeight: 800,
              color: "#1e293b",
              lineHeight: 1.3,
            }}
          >
            Classes
          </Typography>

          <Chip
            size="small"
            label={filteredClasses.length}
            sx={{
              height: 21,
              minWidth: 26,
              fontSize: 10,
              fontWeight: 800,
              bgcolor: "#f0eafb",
              color: "#5b21b6",
              borderRadius: "6px",
              "& .MuiChip-label": { px: 0.8 },
            }}
          />
        </Stack>

        <Typography
          sx={{
            fontSize: 10,
            color: "#94a3b8",
            mt: 0.25,
            fontWeight: 500,
          }}
        >
          Manage your school classes
        </Typography>
      </Box>
    </Stack>

  {/* Search Bar */}
<TextField
  fullWidth
  size="small"
  value={search}
  onChange={(e) => setSearch(e.target.value)}
  placeholder="Search class or teacher..."
  InputProps={{
    startAdornment: (
      <InputAdornment position="start">
        <SearchRoundedIcon
          sx={{ fontSize: 19, color: "#7c6b9b" }}
        />
      </InputAdornment>
    ),
    endAdornment: search && (
      <InputAdornment position="end">
        <IconButton
          size="small"
          onClick={() => setSearch("")}
          edge="end"
          sx={{ color: "#8b7ca5" }}
        >
          <CloseRoundedIcon sx={{ fontSize: 17 }} />
        </IconButton>
      </InputAdornment>
    ),
  }}
  sx={{
    minWidth: 0,
    "& .MuiOutlinedInput-root": {
      height: 40,
      borderRadius: "9px",
      backgroundColor: "#ffffff",
      fontSize: "13px",
      color: "#29213b",
      transition: "all 0.2s ease",
      "& fieldset": {
        borderColor: "#e5deef",
      },
      "&:hover fieldset": {
        borderColor: "#b9a5d8",
      },
      "&.Mui-focused": {
        boxShadow: "0 0 0 3px rgba(91, 33, 182, 0.08)",
      },
      "&.Mui-focused fieldset": {
        borderColor: "#7c3aed",
        borderWidth: "1px",
      },
    },
    "& input": {
      padding: "9px 0",
    },
    "& input::placeholder": {
      color: "#a49ab3",
      opacity: 1,
    },
  }}
/>

{/* Type Select */}
<TextField
  select
  size="small"
  value={typeFilter}
  onChange={(e) => setTypeFilter(e.target.value)}
  sx={{
    width: { xs: "100%", sm: 165 },
    flexShrink: 0,
    "& .MuiOutlinedInput-root": {
      height: 40,
      borderRadius: "9px",
      backgroundColor: "#ffffff",
      fontSize: "13px",
      color: "#382b50",
      "& fieldset": {
        borderColor: "#e5deef",
      },
      "&:hover fieldset": {
        borderColor: "#b9a5d8",
      },
      "&.Mui-focused": {
        boxShadow: "0 0 0 3px rgba(91, 33, 182, 0.08)",
      },
      "&.Mui-focused fieldset": {
        borderColor: "#7c3aed",
        borderWidth: "1px",
      },
    },
    "& .MuiSelect-select": {
      display: "flex",
      alignItems: "center",
      padding: "8px 32px 8px 12px",
      fontWeight: 500,
    },
    "& .MuiSelect-icon": {
      color: "#806b9f",
      fontSize: 20,
    },
  }}
>
  <MenuItem value="ALL" sx={{ fontSize: 13, minHeight: 36 }}>
    All Types
  </MenuItem>
  <MenuItem value="WITH_SECTIONS" sx={{ fontSize: 13, minHeight: 36 }}>
    With Sections
  </MenuItem>
  <MenuItem value="WITHOUT_SECTIONS" sx={{ fontSize: 13, minHeight: 36 }}>
    Single Class
  </MenuItem>
</TextField>

    {/* ACTIONS */}
    <Stack
      direction="row"
      spacing={0.8}
      sx={{
        flexShrink: 0,
        width: { xs: "100%", md: "auto" },
      }}
    >
      <Tooltip title="Refresh">
        <span>
          <IconButton
            onClick={() => refetch()}
            disabled={isFetching}
            sx={{
              width: 38,
              height: 38,
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              color: "#64748b",
              bgcolor: "#ffffff",
              "&:hover": {
                color: "#5b21b6",
                bgcolor: "#f5f0ff",
                borderColor: "#d8c5f5",
              },
            }}
          >
            {isFetching ? (
              <CircularProgress size={17} />
            ) : (
              <Refresh sx={{ fontSize: 19 }} />
            )}
          </IconButton>
        </span>
      </Tooltip>

      <Button
        variant="contained"
        size="small"
        startIcon={<Add />}
        onClick={openCreate}
        disabled={!schoolId}
        sx={{
          height: 38,
          flex: { xs: 1, md: "initial" },
          minWidth: 112,
          px: 1.75,
          borderRadius: "8px",
          textTransform: "none",
          fontSize: 12,
          fontWeight: 700,
          bgcolor: "#5b21b6",
          boxShadow: "0 2px 6px rgba(91,33,182,0.16)",
          whiteSpace: "nowrap",
          "&:hover": {
            bgcolor: "#4c1d95",
            boxShadow: "0 3px 9px rgba(91,33,182,0.22)",
          },
        }}
      >
        Add Class
      </Button>
    </Stack>
  </Box>
</Box>


          {/* DESKTOP TABLE */}


<Box
  sx={{
    display: { xs: "none", md: "block" },
    width: "100%",
    minWidth: 0,
    bgcolor: "#fff",
    border: "1px solid #e5dcef",
    borderRadius: "11px",
    overflow: "hidden",
    boxShadow: "0 2px 10px rgba(79,29,165,0.045)",
  }}
>
  <TableContainer
    sx={{
      width: "100%",
      overflowX: "auto",
      overflowY: "visible",
      "&::-webkit-scrollbar": { height: 5 },
      "&::-webkit-scrollbar-thumb": {
        backgroundColor: "#cbb8e8",
        borderRadius: 10,
      },
      "&::-webkit-scrollbar-track": {
        backgroundColor: "#f8f6fb",
      },
    }}
  >
    <Table
      stickyHeader
      size="small"
      sx={{
        width: "100%",
        minWidth: 820,
        tableLayout: "fixed",

        "& .MuiTableCell-root": {
          px: 1.5,
          py: 0.8,
          borderBottom: "1px solid #f0ecf5",
          verticalAlign: "middle",
          overflow: "hidden",
        },

        "& .MuiTableHead-root .MuiTableCell-root": {
          height: 40,
          bgcolor: "#f5f0fc",
          color: "#63419c",
          fontSize: "10px",
          fontWeight: 800,
          letterSpacing: "0.045em",
          textTransform: "uppercase",
          whiteSpace: "nowrap",
          borderBottom: "1px solid #e7def1",
          py: 0.8,
        },

        "& .MuiTableBody-root .MuiTableRow-root": {
          height: 56,
          transition: "background-color .18s ease",
        },

        "& .MuiTableBody-root .MuiTableRow-root:hover": {
          bgcolor: "#f8f5ff",
        },

        "& .MuiTableBody-root .MuiTableRow-root:last-child td": {
          borderBottom: "none",
        },
        "& .MuiTableCell-root:last-child": {
  backgroundColor: "#faf7ff",
  borderLeft: "1px solid #eee5fa",
},

        "& .MuiTableBody-root .MuiTableCell-root": {
          fontSize: "11.5px",
        },
      }}
    >
      {/* TABLE HEADER */}
      <TableHead>
        <TableRow>
          {[
            ["Class", "20%"],
            ["Sections / Teacher", "30%"],
            ["Type", "18%"],
            ["Status", "18%"],
            ["Actions", "9%"],
          ].map(([label, width], index) => (
            <TableCell
              key={label}
              align={index === 4 ? "center" : "left"}
              sx={{
                width,
                px: 2.5,
                ...(index === 4 && { pr: 2 }),
              }}
            >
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
            <TableCell colSpan={5}>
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

            return (
              <TableRow
                key={item?._id}
                hover
                sx={{
                  "&:hover": {
                    bgcolor: "#f8f5ff !important",
                  },
                  "&:hover .class-icon": {
                    bgcolor: "#e9ddff",
                  },
                }}
              >
                {/* CLASS */}
                <TableCell>
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1}
                    sx={{ minWidth: 0 }}
                  >
                    <Box
                      className="class-icon"
                      sx={{
                        width: 32,
                        height: 32,
                        flexShrink: 0,
                        borderRadius: "8px",
                        bgcolor: "#eff4ff",
                        color: "#3563c5",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        transition: "background-color .18s ease",
                      }}
                    >
                      <School sx={{ fontSize: 17 }} />
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        noWrap
                        sx={{
                          fontSize: 12,
                          fontWeight: 750,
                          color: "#263449",
                          lineHeight: 1.35,
                        }}
                      >
                        Class {item?.className || "—"}
                      </Typography>

                      <Typography
                        noWrap
                        sx={{
                          fontSize: 9.5,
                          fontWeight: 500,
                          color: "#94a3b8",
                          mt: 0.2,
                          lineHeight: 1.3,
                        }}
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
                  <Chip
                    icon={
                      item?.hasSections ? (
                        <ViewModuleOutlined />
                      ) : (
                        <ArticleOutlined />
                      )
                    }
                    label={
                      item?.hasSections ? "Sections" : "Single"
                    }
                    size="small"
                    sx={{
                      height: 24,
                      minWidth: 88,
                      borderRadius: "6px",
                      fontWeight: 700,
                      fontSize: 10,
                      bgcolor: item?.hasSections
                        ? "#f3edff"
                        : "#f1f5f9",
                      color: item?.hasSections
                        ? "#7043b5"
                        : "#526174",
                      border: item?.hasSections
                        ? "1px solid #e2d5ff"
                        : "1px solid #e2e8f0",

                      "& .MuiChip-icon": {
                        fontSize: 14,
                        color: "inherit",
                        ml: "6px",
                        mr: "2px",
                      },

                      "& .MuiChip-label": {
                        px: "6px",
                      },
                    }}
                  />
                </TableCell>

                {/* STATUS */}
                <TableCell>
                  <Chip
                    icon={
                      isReady ? (
                        <CheckCircleOutline />
                      ) : (
                        <WarningAmberOutlined />
                      )
                    }
                    label={
                      isReady ? "Ready" : "Needs Teacher"
                    }
                    size="small"
                    sx={{
                      height: 24,
                      minWidth: 106,
                      borderRadius: "6px",
                      fontWeight: 700,
                      fontSize: 10,
                      bgcolor: isReady
                        ? "#eaf6ed"
                        : "#fff5e8",
                      color: isReady
                        ? "#258044"
                        : "#b36a12",
                      border: isReady
                        ? "1px solid #ccebd3"
                        : "1px solid #f7dfbd",

                      "& .MuiChip-icon": {
                        fontSize: 14,
                        color: "inherit",
                        ml: "6px",
                        mr: "2px",
                      },

                      "& .MuiChip-label": {
                        px: "5px",
                      },
                    }}
                  />
                </TableCell>

                {/* ACTIONS */}
           <TableCell align="right">
  <Stack
    direction="row"
    justifyContent="flex-end"
    alignItems="center"
    spacing={0.35}
    sx={{ pr: 0.5 }}
  >
    {item?.hasSections && (
      <Tooltip title="Manage Sections" arrow placement="top">
        <IconButton
          size="small"
          onClick={() => handleManageSections(item)}
          sx={{
            width: 25,
            height: 33,
            color: "#7041b8",
            borderRadius: "7px",
            "&:hover": {
              bgcolor: "#eadfff",
            },
          }}
        >
          <LayersOutlined sx={{ fontSize: 19 }} />
        </IconButton>
      </Tooltip>
    )}

    <Tooltip title="Edit Class" arrow placement="top">
      <IconButton
        size="small"
        onClick={() => handleEdit(item)}
        sx={{
          width: 25,
          height: 33,
          color: "#2563b8",
          borderRadius: "7px",
          "&:hover": {
            bgcolor: "#e4efff",
          },
        }}
      >
        <Edit sx={{ fontSize: 19 }} />
      </IconButton>
    </Tooltip>

    <Tooltip title="Delete Class" arrow placement="top">
      <span>
        <IconButton
          size="small"
          onClick={() => setDeleteCandidate(item)}
          disabled={!item?._id || isDeleting}
          sx={{
            width: 25,
            height: 33,
            color: "#dc4545",
            borderRadius: "7px",
            "&:hover": {
              bgcolor: "#ffe5e5",
            },
            "&.Mui-disabled": {
              color: "#cbd5e1",
            },
          }}
        >
          <Delete sx={{ fontSize: 19 }} />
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
              display: {
                xs: "block",
                md: "none",
              },
              p: {
                xs: 1,
                sm: 1.5,
              },
              bgcolor: "#f8fafc",
            }}
          >
            {isLoading ? (
              <MobileLoadingCards />
            ) : paginatedClasses.length === 0 ? (
              <Box
                sx={{
                  bgcolor: "#fff",
                  borderRadius: 2,
                  border: "1px solid #e2e8f0",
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
            <Box
              sx={{
                borderTop: "1px solid #e2e8f0",
                bgcolor: "#fff",
                overflowX: "auto",
              }}
            >
              <TablePagination
                component="div"
                count={filteredClasses.length}
                page={page}
                onPageChange={handlePageChange}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={handleRowsPerPageChange}
                rowsPerPageOptions={PAGE_SIZE_OPTIONS}
                labelRowsPerPage="Rows:"
                labelDisplayedRows={({ from, to, count }) =>
                  `${from}–${to} of ${count}`
                }
                sx={{
                  minHeight: {
                    xs: 52,
                    sm: 48,
                  },
                  ".MuiTablePagination-toolbar": {
                    minHeight: {
                      xs: 52,
                      sm: 48,
                    },
                    px: {
                      xs: 0.5,
                      sm: 1,
                    },
                  },
                  ".MuiTablePagination-selectLabel": {
                    fontSize: {
                      xs: 9,
                      sm: 10.5,
                    },
                    color: "#64748b",
                  },
                  ".MuiTablePagination-displayedRows": {
                    fontSize: {
                      xs: 9,
                      sm: 10.5,
                    },
                    color: "#64748b",
                    fontWeight: 600,
                  },
                }}
              />
            </Box>
          )}
        </Paper>
      </Box>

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
      />

      {/* DELETE DIALOG */}

      <DeleteClassDialog
        open={Boolean(deleteCandidate)}
        classItem={deleteCandidate}
        loading={isDeleting}
        onClose={() => {
          if (!isDeleting) {
            setDeleteCandidate(null);
          }
        }}
        onConfirm={handleDelete}
      />
    </Box>
  );
}
