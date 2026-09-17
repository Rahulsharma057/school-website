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
  String(value ?? "")
    .trim()
    .toLowerCase();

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
        borderRadius: { xs: 2, sm: 2.25 },
        background: "#fff",
        transition: "all .2s ease",
        "&:hover": {
          borderColor: "#cbd5e1",
          boxShadow: "0 8px 24px rgba(15,23,42,.06)",
        },
      }}
    >
      <CardContent
        sx={{
          p: { xs: 1.25, sm: 1.5, md: 1.75 },
          "&:last-child": {
            pb: { xs: 1.25, sm: 1.5, md: 1.75 },
          },
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          gap={1}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontSize: { xs: 9, sm: 10 },
                fontWeight: 800,
                color: "#64748b",
                textTransform: "uppercase",
                letterSpacing: ".04em",
                whiteSpace: "nowrap",
              }}
            >
              {title}
            </Typography>

            <Typography
              sx={{
                mt: 0.25,
                fontSize: { xs: 20, sm: 23 },
                lineHeight: 1,
                fontWeight: 800,
                color: "#0f172a",
              }}
            >
              {value}
            </Typography>

            <Typography
              sx={{
                mt: 0.4,
                fontSize: { xs: 9, sm: 10 },
                color: "#94a3b8",
                whiteSpace: "nowrap",
              }}
            >
              {subtitle}
            </Typography>
          </Box>

          <Box
            sx={{
              width: { xs: 34, sm: 38 },
              height: { xs: 34, sm: 38 },
              flexShrink: 0,
              borderRadius: 1.5,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: background,
              color,
            }}
          >
            {icon}
          </Box>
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
          <TableCell>
            <Skeleton width={120} />
          </TableCell>

          <TableCell>
            <Skeleton width={90} height={24} />
          </TableCell>

          <TableCell>
            <Stack direction="row" spacing={1} alignItems="center">
              <Skeleton variant="circular" width={32} height={32} />

              <Box>
                <Skeleton width={110} />
                <Skeleton width={70} />
              </Box>
            </Stack>
          </TableCell>

          <TableCell>
            <Skeleton width={90} height={24} />
          </TableCell>

          <TableCell align="right">
            <Stack
              direction="row"
              justifyContent="flex-end"
              spacing={0.5}
            >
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
              <Skeleton
                variant="rounded"
                width={40}
                height={40}
              />

              <Box sx={{ flex: 1 }}>
                <Skeleton width="55%" />
                <Skeleton width="75%" />
              </Box>

              <Skeleton
                variant="rounded"
                width={65}
                height={24}
              />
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
      >
        <Avatar
          sx={{
            width: dense ? 32 : 34,
            height: dense ? 32 : 34,
            bgcolor: "#f5f3ff",
            color: "#7c3aed",
          }}
        >
          <LayersOutlined sx={{ fontSize: 17 }} />
        </Avatar>

        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontSize: 11.5,
              fontWeight: 700,
              color: "#334155",
            }}
          >
            {sectionCount}{" "}
            {sectionCount === 1 ? "section" : "sections"}
          </Typography>

          <Typography
            sx={{
              fontSize: 9,
              color: "#94a3b8",
            }}
          >
            Teacher set per section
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
    >
      <Avatar
        sx={{
          width: dense ? 32 : 34,
          height: dense ? 32 : 34,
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
          <PersonOutline sx={{ fontSize: 17 }} />
        )}
      </Avatar>

      <Box sx={{ minWidth: 0 }}>
        <Typography
          noWrap
          sx={{
            maxWidth: 200,
            fontSize: 11.5,
            fontWeight: 700,
            color: hasTeacher
              ? "#334155"
              : "#94a3b8",
          }}
        >
          {hasTeacher ? teacherName : "Not assigned"}
        </Typography>

        <Typography
          sx={{
            fontSize: 9,
            color: "#94a3b8",
          }}
        >
          {hasTeacher
            ? "Class Teacher"
            : "Teacher required"}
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

          <Box
            sx={{
              minWidth: 0,
              flex: 1,
            }}
          >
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
                label={
                  hasSections
                    ? "Sections"
                    : "No sections"
                }
                size="small"
                sx={{
                  height: 21,
                  borderRadius: 1,
                  bgcolor: hasSections
                    ? "#f5f3ff"
                    : "#f1f5f9",
                  color: hasSections
                    ? "#7c3aed"
                    : "#475569",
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
              {item?.status === "INACTIVE"
                ? "Inactive"
                : "Active"}
            </Typography>
          </Box>

          {isReady ? (
            <Chip
              icon={
                <CheckCircleOutline
                  sx={{
                    fontSize:
                      "13px !important",
                  }}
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
                  sx={{
                    fontSize:
                      "13px !important",
                  }}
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
          <Box
            sx={{
              minWidth: 0,
              flex: 1,
            }}
          >
            <ClassOwnerInfo
              item={item}
              dense
            />
          </Box>

          <Stack
            direction="row"
            spacing={0.5}
            flexShrink={0}
          >
            {hasSections && (
              <IconButton
                onClick={() =>
                  onManageSections(item)
                }
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: 1.25,
                  border:
                    "1px solid #e2e8f0",
                  color: "#7c3aed",
                }}
              >
                <LayersOutlined
                  sx={{ fontSize: 18 }}
                />
              </IconButton>
            )}

            <IconButton
              onClick={() => onEdit(item)}
              sx={{
                width: 38,
                height: 38,
                borderRadius: 1.25,
                border:
                  "1px solid #e2e8f0",
                color: "#64748b",
              }}
            >
              <Edit sx={{ fontSize: 18 }} />
            </IconButton>

            <IconButton
              onClick={() => onDelete(item)}
              sx={{
                width: 38,
                height: 38,
                borderRadius: 1.25,
                border:
                  "1px solid #e2e8f0",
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
          borderRadius: {
            xs: 2.5,
            sm: 3,
          },
          m: {
            xs: 1.5,
            sm: 2,
          },
        },
      }}
    >
      <DialogTitle
        sx={{
          px: {
            xs: 1.75,
            sm: 2.25,
          },
          py: 1.5,
          borderBottom:
            "1px solid #eef2f7",
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          spacing={1}
        >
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
            {isEdit ? (
              <Edit fontSize="small" />
            ) : (
              <Add fontSize="small" />
            )}
          </Box>

          <Box sx={{ flex: 1 }}>
            <Typography
              sx={{
                fontSize: 15,
                fontWeight: 800,
                color: "#0f172a",
              }}
            >
              {isEdit
                ? "Edit Class"
                : "Create New Class"}
            </Typography>

            <Typography
              sx={{
                fontSize: 10.5,
                color: "#94a3b8",
              }}
            >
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
          px: {
            xs: 1.75,
            sm: 2.25,
          },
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
              border:
                "1px solid #e2e8f0",
              borderRadius: 1.5,
              px: 1.5,
              py: 1,
            }}
          >
            <FormControlLabel
              sx={{
                m: 0,
                width: "100%",
                justifyContent:
                  "space-between",
              }}
              labelPlacement="start"
              control={
                <Switch
                  checked={form.hasSections}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      hasSections:
                        e.target.checked,
                      classTeacher:
                        e.target.checked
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

                  <Typography
                    sx={{
                      fontSize: 10,
                      color: "#94a3b8",
                    }}
                  >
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
  <MenuItem value="">
    No teacher
  </MenuItem>

  {teachersLoading ? (
    <MenuItem disabled>
      Loading teachers...
    </MenuItem>
  ) : teachers.length === 0 ? (
    <MenuItem disabled>
      No teachers found
    </MenuItem>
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
        <MenuItem
          key={teacherId}
          value={teacherId}
        >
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
          px: {
            xs: 1.75,
            sm: 2.25,
          },
          py: 1.25,
          borderTop:
            "1px solid #eef2f7",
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
          disabled={
            loading ||
            !form.className.trim()
          }
          startIcon={
            loading ? (
              <CircularProgress
                size={15}
                color="inherit"
              />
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
          m: {
            xs: 1.5,
            sm: 2,
          },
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
          <strong>
            Class {classItem.className}
          </strong>
          ?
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
            This class has sections attached.
            You'll need to delete all of its
            sections first.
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
              <CircularProgress
                size={15}
                color="inherit"
              />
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
          {loading
            ? "Deleting..."
            : "Delete"}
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

  /*
   * Depending on your backend response, school can be:
   *
   * schoolData._id
   * schoolData.id
   * schoolData.school._id
   * schoolData.school
   */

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
    schoolId
      ? { school: schoolId }
      : undefined
  );

  /* =======================================================
     TEACHERS
  ======================================================= */

  const {
    data: teachersData = [],
    isLoading: teachersLoading,
  } = useAllTeachers();

  /*
   * useAllTeachers already normalizes most possible
   * API response structures, but keep this defensive.
   */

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

  const [typeFilter, setTypeFilter] =
    useState("ALL");

  const [page, setPage] = useState(0);

  const [rowsPerPage, setRowsPerPage] =
    useState(10);

  const [createOpen, setCreateOpen] =
    useState(false);

  const [editDialog, setEditDialog] =
    useState(null);

  const [deleteCandidate, setDeleteCandidate] =
    useState(null);

  const [form, setForm] =
    useState(EMPTY_FORM);

  /* =======================================================
     FILTER
  ======================================================= */

  const filteredClasses = useMemo(() => {
    const query = normalize(search);

    return classes.filter((item) => {
      const teacherName =
        item?.classTeacher?.name || "";

      const matchesSearch =
        !query ||
        normalize(item?.className).includes(
          query
        ) ||
        normalize(teacherName).includes(query);

      const matchesType =
        typeFilter === "ALL" ||
        (typeFilter === "WITH_SECTIONS" &&
          item?.hasSections) ||
        (typeFilter ===
          "WITHOUT_SECTIONS" &&
          !item?.hasSections);

      return matchesSearch && matchesType;
    });
  }, [classes, search, typeFilter]);

  /* =======================================================
     PAGINATION
  ======================================================= */

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredClasses.length /
        rowsPerPage
    )
  );

  const paginatedClasses = useMemo(() => {
    const start = page * rowsPerPage;

    return filteredClasses.slice(
      start,
      start + rowsPerPage
    );
  }, [
    filteredClasses,
    page,
    rowsPerPage,
  ]);

  useEffect(() => {
    setPage(0);
  }, [search, typeFilter]);

  useEffect(() => {
    if (
      page > 0 &&
      page >= totalPages
    ) {
      setPage(totalPages - 1);
    }
  }, [page, totalPages]);

  /* =======================================================
     STATS
  ======================================================= */

  const stats = useMemo(() => {
    const withSections =
      classes.filter(
        (item) => item?.hasSections
      ).length;

    const withoutSections =
      classes.length - withSections;

    const unassigned =
      classes.filter(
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
    setForm({
      ...EMPTY_FORM,
    });

    setCreateOpen(true);
  };

  const closeCreate = () => {
    if (isCreating) return;

    setCreateOpen(false);

    setForm({
      ...EMPTY_FORM,
    });
  };

  const handleCreate = () => {
    const className =
      form.className.trim();

    /*
     * IMPORTANT:
     * school is required by your Class schema.
     */

    if (!className) return;

    if (!schoolId) {
      return;
    }

    const payload = {
      school: schoolId,
      className,
      hasSections: Boolean(
        form.hasSections
      ),
      classTeacher: form.hasSections
        ? null
        : form.classTeacher || null,
    };

    createClass(payload, {
      onSuccess: () => {
        setCreateOpen(false);

        setForm({
          ...EMPTY_FORM,
        });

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
      hasSections: Boolean(
        item.hasSections
      ),
      classTeacher: teacherId,

      originalHasSections: Boolean(
        item.hasSections
      ),

      originalClassTeacher: teacherId,
    });

    setEditDialog(item);
  };

  const handleUpdate = () => {
    if (!editDialog?._id) return;

    const className =
      form.className.trim();

    if (!className) return;

    const payload = {
      className,
      hasSections: Boolean(
        form.hasSections
      ),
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

          setForm({
            ...EMPTY_FORM,
          });

          refetch();
        },
      }
    );
  };

  const closeEdit = () => {
    if (isUpdating) return;

    setEditDialog(null);

    setForm({
      ...EMPTY_FORM,
    });
  };

  /* =======================================================
     DELETE
  ======================================================= */

  const handleDelete = () => {
    if (!deleteCandidate?._id) return;

    deleteClass(
      deleteCandidate._id,
      {
        onSuccess: () => {
          setDeleteCandidate(null);
          refetch();
        },
      }
    );
  };

  /* =======================================================
     SECTIONS
  ======================================================= */

  const handleManageSections = (
    item
  ) => {
    if (!item?._id) return;

    router.push(
      `/sections?classId=${item._id}`
    );
  };

  /* =======================================================
     FILTERS
  ======================================================= */

  const hasFilters =
    Boolean(search) ||
    typeFilter !== "ALL";

  const clearFilters = () => {
    setSearch("");
    setTypeFilter("ALL");
    setPage(0);
  };

  const handlePageChange = (
    _,
    newPage
  ) => {
    setPage(newPage);
  };

  const handleRowsPerPageChange = (
    event
  ) => {
    setRowsPerPage(
      Number(event.target.value)
    );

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
        p: {
          xs: 1,
          sm: 1.5,
          md: 1,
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
        {/* =================================================
            STATS
        ================================================= */}

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs:
                "repeat(2, minmax(0, 1fr))",
              sm:
                "repeat(2, minmax(0, 1fr))",
              md:
                "repeat(4, minmax(0, 1fr))",
            },
            gap: {
              xs: 0.75,
              sm: 1,
              md: 1.25,
            },
            mb: {
              xs: 1,
              sm: 1.5,
            },
          }}
        >
          <StatCard
            title="Classes"
            value={stats.total}
            subtitle="Total classes"
            icon={
              <School fontSize="small" />
            }
            color="#2563eb"
            background="#eff6ff"
          />

          <StatCard
            title="With Sections"
            value={stats.withSections}
            subtitle="Split into sections"
            icon={
              <LayersOutlined fontSize="small" />
            }
            color="#7c3aed"
            background="#f5f3ff"
          />

          <StatCard
            title="Single Class"
            value={stats.withoutSections}
            subtitle="One class teacher"
            icon={
              <Groups fontSize="small" />
            }
            color="#059669"
            background="#ecfdf5"
          />

          <StatCard
            title="Unassigned"
            value={stats.unassigned}
            subtitle="Need a class teacher"
            icon={
              <WarningAmberOutlined fontSize="small" />
            }
            color="#d97706"
            background="#fffbeb"
          />
        </Box>

        {/* =================================================
            SCHOOL WARNING
        ================================================= */}

        {!schoolLoading && !schoolId && (
          <Alert
            severity="warning"
            sx={{
              mb: 1.5,
              borderRadius: 1.5,
            }}
          >
            Unable to determine the current
            school. Please make sure your
            school configuration exists and
            your account has access to it.
            {schoolError
              ? " Failed to load school information."
              : ""}
          </Alert>
        )}

        {/* =================================================
            MAIN CARD
        ================================================= */}

        <Paper
          elevation={0}
          sx={{
            width: "100%",
            borderRadius: {
              xs: 2,
              sm: 2.5,
            },
            border:
              "1px solid #e2e8f0",
            overflow: "hidden",
            bgcolor: "#fff",
          }}
        >
          {/* =================================================
              TOOLBAR
          ================================================= */}

          <Box
            sx={{
              px: {
                xs: 1.25,
                sm: 1.5,
                md: 1.75,
              },
              py: {
                xs: 1.25,
                sm: 1.5,
              },
              borderBottom:
                "1px solid #e2e8f0",
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                width: "100%",
                flexDirection: {
                  xs: "column",
                  sm: "row",
                },
                flexWrap: {
                  xs: "wrap",
                  sm: "nowrap",
                },
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                spacing={0.75}
                sx={{
                  flexShrink: 0,
                  minWidth: {
                    xs: "100%",
                    sm: "auto",
                  },
                }}
              >
                <Box
                  sx={{
                    width: 34,
                    height: 34,
                    flexShrink: 0,
                    borderRadius: 1.25,
                    bgcolor: "#eff6ff",
                    color: "#2563eb",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <School
                    sx={{ fontSize: 18 }}
                  />
                </Box>

                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={0.75}
                >
                  <Typography
                    sx={{
                      fontSize: {
                        xs: 13,
                        sm: 14,
                      },
                      fontWeight: 800,
                      color: "#0f172a",
                      whiteSpace:
                        "nowrap",
                    }}
                  >
                    Classes
                  </Typography>

                  <Chip
                    size="small"
                    label={
                      filteredClasses.length
                    }
                    sx={{
                      height: 21,
                      minWidth: 25,
                      px: 0.25,
                      fontSize: 10,
                      fontWeight: 800,
                      bgcolor:
                        "#f1f5f9",
                      color:
                        "#475569",
                      borderRadius: 1,
                    }}
                  />
                </Stack>
              </Stack>

              <TextField
                fullWidth
                size="small"
                value={search}
                onChange={(e) =>
                  setSearch(
                    e.target.value
                  )
                }
                placeholder="Search class or teacher..."
                sx={{
                  flex: 1,
                  minWidth: 0,
                  "& .MuiOutlinedInput-root":
                    {
                      height: 36,
                      fontSize: 11.5,
                      borderRadius: 1.25,
                      bgcolor: "#fff",
                      "& fieldset": {
                        borderColor:
                          "#e2e8f0",
                      },
                    },
                  width: {
                    xs: "100%",
                    sm: "auto",
                  },
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search
                        sx={{
                          fontSize: 18,
                          color:
                            "#94a3b8",
                        }}
                      />
                    </InputAdornment>
                  ),
                  endAdornment: search ? (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() =>
                          setSearch("")
                        }
                        sx={{
                          width: 26,
                          height: 26,
                        }}
                      >
                        <Close
                          sx={{
                            fontSize: 16,
                          }}
                        />
                      </IconButton>
                    </InputAdornment>
                  ) : null,
                }}
              />

              <TextField
                select
                size="small"
                value={typeFilter}
                onChange={(e) =>
                  setTypeFilter(
                    e.target.value
                  )
                }
                sx={{
                  flexShrink: 0,
                  width: {
                    xs: "100%",
                    sm: 165,
                    md: 175,
                  },
                  "& .MuiOutlinedInput-root":
                    {
                      height: 36,
                      fontSize: 11.5,
                      borderRadius: 1.25,
                    },
                }}
              >
                <MenuItem value="ALL">
                  All Classes
                </MenuItem>

                <MenuItem value="WITH_SECTIONS">
                  With Sections
                </MenuItem>

                <MenuItem value="WITHOUT_SECTIONS">
                  Without Sections
                </MenuItem>
              </TextField>

              <Tooltip title="Refresh">
                <span>
                  <IconButton
                    onClick={() =>
                      refetch()
                    }
                    disabled={isFetching}
                    sx={{
                      width: 36,
                      height: 36,
                      flexShrink: 0,
                      border:
                        "1px solid #e2e8f0",
                      borderRadius: 1.25,
                      color: "#64748b",
                    }}
                  >
                    {isFetching ? (
                      <CircularProgress
                        size={16}
                      />
                    ) : (
                      <Refresh fontSize="small" />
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
                  height: 36,
                  minWidth: 110,
                  flexShrink: 0,
                  px: 1.5,
                  borderRadius: 1.25,
                  textTransform:
                    "none",
                  fontSize: 11.5,
                  fontWeight: 700,
                  boxShadow: "none",
                  whiteSpace:
                    "nowrap",
                  width: {
                    xs: "100%",
                    sm: "auto",
                  },
                }}
              >
                Add Class
              </Button>
            </Box>
          </Box>

          {/* =================================================
              DESKTOP TABLE
          ================================================= */}

          <Box
            sx={{
              display: {
                xs: "none",
                md: "block",
              },
            }}
          >
            <TableContainer>
              <Table
                stickyHeader
                size="small"
                sx={{
                  minWidth: 760,
                  "& .MuiTableCell-root":
                    {
                      px: 1.75,
                      py: 1,
                      borderBottom:
                        "1px solid #f1f5f9",
                    },
                }}
              >
                <TableHead>
                  <TableRow
                    sx={{
                      "& th": {
                        backgroundColor:
                          "#4f1da5 !important",
                        color:
                          "#ffffff !important",
                        height: 42,
                        px: 1.5,
                        py: 0.5,
                        verticalAlign:
                          "middle",
                        borderBottom:
                          "none",
                      },
                    }}
                  >
                    {[
                      ["Class", "24%"],
                      ["Status", "14%"],
                      [
                        "Sections / Teacher",
                        "32%",
                      ],
                      ["Type", "14%"],
                      ["Actions", "16%"],
                    ].map(
                      ([label, width], index) => (
                        <TableCell
                          key={label}
                          align={
                            index === 4
                              ? "right"
                              : "left"
                          }
                          sx={{
                            width,
                            px: 1.5,
                            py: 0.5,
                            fontSize:
                              "10px",
                            fontWeight: 700,
                            lineHeight: 1.1,
                            color:
                              "#ffffff !important",
                            textTransform:
                              "uppercase",
                            letterSpacing:
                              "0.04em",
                            whiteSpace:
                              "nowrap",
                          }}
                        >
                          {label}
                        </TableCell>
                      )
                    )}
                  </TableRow>
                </TableHead>

                <TableBody>
                  {isLoading ? (
                    <LoadingRows />
                  ) : paginatedClasses.length ===
                    0 ? (
                    <TableRow>
                      <TableCell colSpan={5}>
                        <EmptyState
                          search={search}
                          hasFilters={
                            hasFilters
                          }
                          onClear={
                            clearFilters
                          }
                          onAdd={
                            openCreate
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedClasses.map(
                      (item) => {
                        const isReady =
                          item?.hasSections
                            ? true
                            : Boolean(
                                item
                                  ?.classTeacher
                                  ?.name
                              );

                        return (
                          <TableRow
                            key={item?._id}
                            hover
                          >
                            <TableCell>
                              <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1}
                              >
                                <Box
                                  sx={{
                                    width: 34,
                                    height: 34,
                                    flexShrink: 0,
                                    borderRadius: 1.25,
                                    bgcolor:
                                      "#eff6ff",
                                    color:
                                      "#2563eb",
                                    display:
                                      "flex",
                                    alignItems:
                                      "center",
                                    justifyContent:
                                      "center",
                                  }}
                                >
                                  <School
                                    sx={{
                                      fontSize: 18,
                                    }}
                                  />
                                </Box>

                                <Box>
                                  <Typography
                                    sx={{
                                      fontSize: 12,
                                      fontWeight: 800,
                                      color:
                                        "#1e293b",
                                    }}
                                  >
                                    Class{" "}
                                    {item?.className ||
                                      "—"}
                                  </Typography>

                                  <Typography
                                    sx={{
                                      fontSize: 9,
                                      color:
                                        "#94a3b8",
                                    }}
                                  >
                                    Academic class
                                  </Typography>
                                </Box>
                              </Stack>
                            </TableCell>

                            <TableCell>
                              {isReady ? (
                                <Chip
                                  icon={
                                    <CheckCircleOutline
                                      sx={{
                                        fontSize:
                                          "14px !important",
                                      }}
                                    />
                                  }
                                  label="Ready"
                                  size="small"
                                  color="success"
                                  sx={{
                                    height: 24,
                                    borderRadius: 1,
                                    fontWeight: 700,
                                    fontSize: 9.5,
                                  }}
                                />
                              ) : (
                                <Chip
                                  icon={
                                    <WarningAmberOutlined
                                      sx={{
                                        fontSize:
                                          "14px !important",
                                      }}
                                    />
                                  }
                                  label="Needs Teacher"
                                  size="small"
                                  color="warning"
                                  variant="outlined"
                                  sx={{
                                    height: 24,
                                    borderRadius: 1,
                                    fontWeight: 700,
                                    fontSize: 9.5,
                                  }}
                                />
                              )}
                            </TableCell>

                            <TableCell>
                              <ClassOwnerInfo
                                item={item}
                              />
                            </TableCell>

                            <TableCell>
                              <Chip
                                label={
                                  item?.hasSections
                                    ? "Sections"
                                    : "Single"
                                }
                                size="small"
                                sx={{
                                  height: 24,
                                  borderRadius: 1,
                                  fontWeight: 700,
                                  fontSize: 9.5,
                                  bgcolor:
                                    item?.hasSections
                                      ? "#f5f3ff"
                                      : "#f1f5f9",
                                  color:
                                    item?.hasSections
                                      ? "#7c3aed"
                                      : "#475569",
                                }}
                              />
                            </TableCell>

                            <TableCell align="right">
                              <Stack
                                direction="row"
                                justifyContent="flex-end"
                                spacing={0.5}
                              >
                                {item?.hasSections && (
                                  <Tooltip title="Manage Sections">
                                    <IconButton
                                      size="small"
                                      onClick={() =>
                                        handleManageSections(
                                          item
                                        )
                                      }
                                      sx={{
                                        width: 32,
                                        height: 32,
                                        color:
                                          "#7c3aed",
                                        borderRadius: 1,
                                      }}
                                    >
                                      <LayersOutlined
                                        sx={{
                                          fontSize: 17,
                                        }}
                                      />
                                    </IconButton>
                                  </Tooltip>
                                )}

                                <Tooltip title="Edit">
                                  <IconButton
                                    size="small"
                                    onClick={() =>
                                      handleEdit(
                                        item
                                      )
                                    }
                                    sx={{
                                      width: 32,
                                      height: 32,
                                      color:
                                        "#64748b",
                                      borderRadius: 1,
                                    }}
                                  >
                                    <Edit
                                      sx={{
                                        fontSize: 17,
                                      }}
                                    />
                                  </IconButton>
                                </Tooltip>

                                <Tooltip title="Delete">
                                  <IconButton
                                    size="small"
                                    onClick={() =>
                                      setDeleteCandidate(
                                        item
                                      )
                                    }
                                    disabled={
                                      !item?._id ||
                                      isDeleting
                                    }
                                    sx={{
                                      width: 32,
                                      height: 32,
                                      color:
                                        "#64748b",
                                      borderRadius: 1,
                                    }}
                                  >
                                    <Delete
                                      sx={{
                                        fontSize: 17,
                                      }}
                                    />
                                  </IconButton>
                                </Tooltip>
                              </Stack>
                            </TableCell>
                          </TableRow>
                        );
                      }
                    )
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>

          {/* =================================================
              MOBILE
          ================================================= */}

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
            ) : paginatedClasses.length ===
              0 ? (
              <Box
                sx={{
                  bgcolor: "#fff",
                  borderRadius: 2,
                  border:
                    "1px solid #e2e8f0",
                }}
              >
                <EmptyState
                  search={search}
                  hasFilters={
                    hasFilters
                  }
                  onClear={clearFilters}
                  onAdd={openCreate}
                />
              </Box>
            ) : (
              <Stack spacing={1}>
                {paginatedClasses.map(
                  (item) => (
                    <MobileClassCard
                      key={item?._id}
                      item={item}
                      onEdit={handleEdit}
                      onDelete={
                        setDeleteCandidate
                      }
                      onManageSections={
                        handleManageSections
                      }
                    />
                  )
                )}
              </Stack>
            )}
          </Box>

          {/* =================================================
              PAGINATION
          ================================================= */}

          {!isLoading &&
            filteredClasses.length > 0 && (
              <Box
                sx={{
                  borderTop:
                    "1px solid #e2e8f0",
                  bgcolor: "#fff",
                  overflowX: "auto",
                }}
              >
                <TablePagination
                  component="div"
                  count={
                    filteredClasses.length
                  }
                  page={page}
                  onPageChange={
                    handlePageChange
                  }
                  rowsPerPage={
                    rowsPerPage
                  }
                  onRowsPerPageChange={
                    handleRowsPerPageChange
                  }
                  rowsPerPageOptions={
                    PAGE_SIZE_OPTIONS
                  }
                  labelRowsPerPage="Rows:"
                  labelDisplayedRows={({
                    from,
                    to,
                    count,
                  }) =>
                    `${from}–${to} of ${count}`
                  }
                  sx={{
                    minHeight: {
                      xs: 52,
                      sm: 48,
                    },
                    ".MuiTablePagination-toolbar":
                      {
                        minHeight: {
                          xs: 52,
                          sm: 48,
                        },
                        px: {
                          xs: 0.5,
                          sm: 1,
                        },
                      },
                    ".MuiTablePagination-selectLabel":
                      {
                        fontSize: {
                          xs: 9,
                          sm: 10.5,
                        },
                        color:
                          "#64748b",
                      },
                    ".MuiTablePagination-displayedRows":
                      {
                        fontSize: {
                          xs: 9,
                          sm: 10.5,
                        },
                        color:
                          "#64748b",
                        fontWeight: 600,
                      },
                  }}
                />
              </Box>
            )}
        </Paper>
      </Box>

      {/* =====================================================
          CREATE DIALOG
      ===================================================== */}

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

      {/* =====================================================
          EDIT DIALOG
      ===================================================== */}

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

      {/* =====================================================
          DELETE DIALOG
      ===================================================== */}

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