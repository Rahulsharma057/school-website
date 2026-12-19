"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import {
  Box,
  Paper,
  Typography,
  Button,
  TextField,
  MenuItem,
  IconButton,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
  Divider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import {
  Add,
  Edit,
  Delete,
  Groups,
  Close,
  LayersOutlined,
  PersonOutline,
} from "@mui/icons-material";

import { useClasses } from "@/hooks/useClasses";

import {
  useSectionsByClass,
  useCreateSection,
  useUpdateSection,
  useDeleteSection,
} from "@/hooks/useSections";

// ======================================================
// TEACHERS
// ======================================================
// useTeacher.js exports useAllTeachers(), not useTeachers()
// ======================================================

import { useAllTeachers } from "@/hooks/useTeacher";

/* =========================================================
   THEME — baaki ERP pages wali same theme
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

const TOOLBAR_FIELD_SX = {
  "& .MuiOutlinedInput-root": {
    height: `${CONTROL_H}px`,
    borderRadius: "6px",
    bgcolor: "#fff",
    fontSize: "12.5px",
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

const TH_SX = {
  bgcolor: THEME.primary,
  color: THEME.headerText,
  fontWeight: 600,
  fontSize: "11.5px",
  letterSpacing: "0.5px",
  borderBottom: "none",
  height: 40,
  py: 1,
  px: 1.75,
  whiteSpace: "nowrap",
};

const TD_SX = {
  fontSize: "12.5px",
  borderBottom: "1px solid",
  borderColor: THEME.divider,
  py: 0.9,
  px: 1.75,
};

const PAGE_SIZE_OPTIONS = [10, 20, 30, 50];

const EMPTY_FORM = {
  name: "",
  capacity: 40,
  status: "ACTIVE",
  sectionTeacher: "",
};

/* =========================================================
   STATUS TAG
========================================================= */

function StatusTag({ status }) {
  const active = (status || "ACTIVE") === "ACTIVE";

  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: "5px",
        height: "21px",
        px: 1,
        borderRadius: "10px",
        bgcolor: active ? THEME.successSoft : "#f1f2f4",
        color: active ? THEME.success : "#4b5563",
        fontSize: "11px",
        fontWeight: 600,
        letterSpacing: "0.3px",
      }}
    >
      <Box
        sx={{
          width: 5,
          height: 5,
          borderRadius: "50%",
          bgcolor: active ? THEME.success : THEME.disabledBg,
        }}
      />
      {active ? "ACTIVE" : "INACTIVE"}
    </Box>
  );
}

/* =========================================================
   STATE PANEL — empty / info states, ek jaisa look
========================================================= */

function StatePanel({ icon, title, description, action }) {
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

      {action}
    </Stack>
  );
}

export default function SectionsPage() {
  return (
    <Suspense fallback={null}>
      <SectionsPageContent />
    </Suspense>
  );
}

// useSearchParams() requires a Suspense boundary above it during static
// export — split out so the boundary wraps only what needs it.
function SectionsPageContent() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  // ======================================================
  // PRESELECT CLASS FROM URL
  // ======================================================

  const searchParams = useSearchParams();
  const classIdFromUrl = searchParams.get("classId") || "";

  // ======================================================
  // STATE
  // ======================================================

  const [selectedClass, setSelectedClass] = useState(classIdFromUrl);

  const [openDialog, setOpenDialog] = useState(false);

  const [editingSection, setEditingSection] = useState(null);

  const [deleteDialog, setDeleteDialog] = useState(false);

  const [sectionToDelete, setSectionToDelete] = useState(null);

  const [form, setForm] = useState(EMPTY_FORM);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // ======================================================
  // URL CLASS SYNC
  // ======================================================

  useEffect(() => {
    if (classIdFromUrl) {
      setSelectedClass(classIdFromUrl);
    }
  }, [classIdFromUrl]);

  // ======================================================
  // CLASSES
  // ======================================================

  const {
    data: classes = [],
    isLoading: classesLoading,
    isError: classesError,
  } = useClasses();

  // ======================================================
  // ONLY CLASSES WITH SECTIONS ENABLED
  // ======================================================

  const sectionEnabledClasses = useMemo(
    () => classes.filter((item) => item?.hasSections),
    [classes]
  );

  // ======================================================
  // TEACHERS
  // ======================================================

  const {
    data: teachersData = [],
    isLoading: teachersLoading,
    isError: teachersError,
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

  // ======================================================
  // SECTIONS
  // ======================================================

  const {
    data: classSections = [],
    isLoading: sectionsLoading,
    isError: sectionsError,
    error: sectionsErrorObject,
  } = useSectionsByClass(selectedClass);

  // ======================================================
  // MUTATIONS
  // ======================================================

  const createMutation = useCreateSection();

  const updateMutation = useUpdateSection();

  const deleteMutation = useDeleteSection();

  // ======================================================
  // SELECTED CLASS
  // ======================================================

  const selectedClassData = useMemo(() => {
    return classes.find((item) => String(item._id) === String(selectedClass));
  }, [classes, selectedClass]);

  const selectedClassSupportsSections = Boolean(selectedClassData?.hasSections);

  // ======================================================
  // PAGINATION
  // ======================================================

  const totalSections = classSections.length;

  const pagedSections = useMemo(() => {
    const start = page * rowsPerPage;
    return classSections.slice(start, start + rowsPerPage);
  }, [classSections, page, rowsPerPage]);

  useEffect(() => {
    setPage(0);
  }, [selectedClass, totalSections]);

  // ======================================================
  // OPEN CREATE
  // ======================================================

  const handleOpenCreate = () => {
    if (!selectedClass || !selectedClassSupportsSections) {
      return;
    }

    setEditingSection(null);

    setForm(EMPTY_FORM);

    setOpenDialog(true);
  };

  // ======================================================
  // OPEN EDIT
  // ======================================================

  const handleOpenEdit = (section) => {
    setEditingSection(section);

    setForm({
      name: section?.name || "",
      capacity: section?.capacity || 40,
      status: section?.status || "ACTIVE",
      sectionTeacher:
        section?.sectionTeacher?._id ||
        section?.sectionTeacher?.id ||
        section?.sectionTeacher ||
        "",
    });

    setOpenDialog(true);
  };

  // ======================================================
  // CLOSE DIALOG
  // ======================================================

  const handleCloseDialog = () => {
    if (createMutation.isPending || updateMutation.isPending) {
      return;
    }

    setOpenDialog(false);
    setEditingSection(null);
  };

  // ======================================================
  // FORM CHANGE
  // ======================================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ======================================================
  // SUBMIT
  // ======================================================

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!selectedClass || !selectedClassSupportsSections) {
      return;
    }

    const payload = {
      class: selectedClass,
      name: form.name.trim(),
      capacity: Number(form.capacity),
      status: form.status,
      sectionTeacher: form.sectionTeacher || null,
    };

    if (!payload.name) {
      return;
    }

    if (editingSection) {
      updateMutation.mutate(
        {
          id: editingSection._id,
          data: payload,
        },
        {
          onSuccess: () => {
            setOpenDialog(false);
            setEditingSection(null);
          },
        }
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          setOpenDialog(false);
          setEditingSection(null);
        },
      });
    }
  };

  // ======================================================
  // DELETE
  // ======================================================

  const handleOpenDelete = (section) => {
    setSectionToDelete(section);
    setDeleteDialog(true);
  };

  const handleCloseDelete = () => {
    if (deleteMutation.isPending) {
      return;
    }

    setDeleteDialog(false);
    setSectionToDelete(null);
  };

  const handleDelete = () => {
    if (!sectionToDelete?._id) {
      return;
    }

    deleteMutation.mutate(sectionToDelete._id, {
      onSuccess: () => {
        setDeleteDialog(false);
        setSectionToDelete(null);
      },
    });
  };

  // ======================================================
  // CLASS ERROR
  // ======================================================

  if (classesError) {
    return (
      <Box sx={{ px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
        <Alert severity="error" sx={{ borderRadius: "6px", fontSize: "12.5px" }}>
          Failed to load classes.
        </Alert>
      </Box>
    );
  }

  const canAddSection = Boolean(selectedClass && selectedClassSupportsSections);

  const showTable =
    canAddSection && !sectionsLoading && !sectionsError && totalSections > 0;

  // ======================================================
  // PAGE
  // ======================================================

  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      {/* ONE BOX — header + class selector + table + pagination */}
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
              Sections
            </Typography>

            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.25 }}>
              <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                {canAddSection ? `${totalSections} records` : "No class selected"}
              </Typography>

              {selectedClassData && (
                <>
                  <Box sx={{ width: 3, height: 3, borderRadius: "50%", bgcolor: THEME.muted }} />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.primary, fontWeight: 500 }}>
                    Class {selectedClassData.className}
                  </Typography>
                </>
              )}
            </Stack>
          </Box>

          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" rowGap={1}>
            <TextField
              select
              size="small"
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              sx={{ ...TOOLBAR_FIELD_SX, width: { xs: "100%", sm: 200 } }}
            >
              <MenuItem value="" sx={{ fontSize: "13px" }}>
                Select a class
              </MenuItem>

              {sectionEnabledClasses.map((item) => (
                <MenuItem key={item._id} value={item._id} sx={{ fontSize: "13px" }}>
                  Class {item.className}
                </MenuItem>
              ))}
            </TextField>

            <Button
              variant="contained"
              color="inherit"
              size="small"
              onClick={handleOpenCreate}
              disabled={!canAddSection}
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
              Add Section
            </Button>
          </Stack>
        </Stack>

        {/* NO SECTION-ENABLED CLASSES HINT */}
        {!classesLoading && sectionEnabledClasses.length === 0 && (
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
              No classes have sections enabled yet — turn on sections for a class from the
              Classes page first.
            </Typography>
          </Box>
        )}

        {/* SECTION LOAD ERROR */}
        {canAddSection && sectionsError && (
          <Box sx={{ p: 2 }}>
            <Alert severity="error" sx={{ borderRadius: "6px", fontSize: "12.5px" }}>
              {sectionsErrorObject?.response?.data?.message || "Failed to load sections."}
            </Alert>
          </Box>
        )}

        {/* NO CLASS SELECTED */}
        {!selectedClass && (
          <StatePanel
            icon={<Groups />}
            title="Select a class"
            description="Select a class above to view and manage its sections."
          />
        )}

        {/* CLASS DOESN'T SUPPORT SECTIONS */}
        {selectedClass && selectedClassData && !selectedClassSupportsSections && (
          <StatePanel
            icon={<LayersOutlined />}
            title="Sections aren't enabled for this class"
            description={`Class ${selectedClassData.className} uses a single class teacher instead. Enable sections for it from the Classes page to manage sections here.`}
          />
        )}

        {/* LOADING */}
        {canAddSection && sectionsLoading && (
          <Stack alignItems="center" justifyContent="center" sx={{ py: 6 }}>
            <CircularProgress size={26} sx={{ color: THEME.primary }} />
          </Stack>
        )}

        {/* NO SECTIONS */}
        {canAddSection && !sectionsLoading && !sectionsError && totalSections === 0 && (
          <StatePanel
            icon={<Groups />}
            title="No sections found"
            description="This class does not have any sections yet."
            action={
              <Button
                variant="contained"
                color="inherit"
                size="small"
                onClick={handleOpenCreate}
                sx={{
                  ...BTN_SX,
                  mt: 1,
                  background: `${THEME.primary} !important`,
                  color: "#fff",
                  "&:hover": { background: `${THEME.primary} !important` },
                }}
              >
                <Add sx={ICON_SX} />
                Create First Section
              </Button>
            }
          />
        )}

        {/* SECTION TABLE */}
        {showTable && (
          <>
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
              <Table size="small" sx={{ minWidth: 760 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ ...TH_SX, width: 160 }}>SECTION</TableCell>
                    <TableCell sx={TH_SX}>SECTION TEACHER</TableCell>
                    <TableCell sx={{ ...TH_SX, width: 130 }}>CAPACITY</TableCell>
                    <TableCell sx={{ ...TH_SX, width: 140 }}>STATUS</TableCell>
                    <TableCell align="center" sx={{ ...TH_SX, width: 110 }}>
                      ACTION
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {pagedSections.map((section, index) => {
                    const teacherName =
                      section?.sectionTeacher?.name ||
                      section?.sectionTeacher?.user?.name ||
                      section?.sectionTeacher?.email ||
                      section?.sectionTeacher?.user?.email ||
                      "";

                    const hasTeacher = Boolean(teacherName);

                    return (
                      <TableRow
                        key={section._id}
                        sx={{
                          bgcolor: index % 2 === 1 ? THEME.zebra : "#fff",
                          "&:hover": { bgcolor: THEME.primarySoft },
                        }}
                      >
                        {/* SECTION */}
                        <TableCell sx={TD_SX}>
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <Box
                              sx={{
                                width: 26,
                                height: 26,
                                flexShrink: 0,
                                borderRadius: "6px",
                                bgcolor: THEME.primarySoft,
                                color: THEME.primary,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "11px",
                                fontWeight: 600,
                              }}
                            >
                              {String(section.name || "?").slice(0, 2).toUpperCase()}
                            </Box>

                            <Box sx={{ minWidth: 0 }}>
                              <Typography
                                sx={{ fontSize: "13px", fontWeight: 500, color: "#111", lineHeight: 1.3 }}
                              >
                                Section {section.name}
                              </Typography>

                              <Typography
                                sx={{ fontSize: "11px", color: THEME.muted, lineHeight: 1.3 }}
                              >
                                Class {selectedClassData?.className || ""}
                              </Typography>
                            </Box>
                          </Stack>
                        </TableCell>

                        {/* TEACHER */}
                        <TableCell sx={TD_SX}>
                          <Stack direction="row" alignItems="center" spacing={0.75}>
                            <PersonOutline
                              sx={{ fontSize: "15px", color: hasTeacher ? THEME.primary : THEME.muted }}
                            />

                            <Typography
                              sx={{
                                fontSize: "12.5px",
                                fontWeight: hasTeacher ? 500 : 400,
                                color: hasTeacher ? "#111" : THEME.muted,
                              }}
                            >
                              {hasTeacher ? teacherName : "Not Assigned"}
                            </Typography>
                          </Stack>
                        </TableCell>

                        {/* CAPACITY */}
                        <TableCell sx={{ ...TD_SX, color: THEME.muted }}>
                          {section.capacity || 40} students
                        </TableCell>

                        {/* STATUS */}
                        <TableCell sx={TD_SX}>
                          <StatusTag status={section.status} />
                        </TableCell>

                        {/* ACTION */}
                        <TableCell align="center" sx={TD_SX}>
                          <Stack
                            direction="row"
                            justifyContent="center"
                            alignItems="center"
                            spacing={0.5}
                          >
                            <Tooltip title="Edit section">
                              <span>
                                <IconButton
                                  size="small"
                                  onClick={() => handleOpenEdit(section)}
                                  sx={{
                                    color: THEME.primary,
                                    "&:hover": { bgcolor: THEME.primarySoft },
                                  }}
                                >
                                  <Edit sx={{ fontSize: "17px" }} />
                                </IconButton>
                              </span>
                            </Tooltip>

                            <Tooltip title="Delete section">
                              <span>
                                <IconButton
                                  size="small"
                                  disabled={deleteMutation.isPending}
                                  onClick={() => handleOpenDelete(section)}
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
                  })}
                </TableBody>
              </Table>
            </TableContainer>

            {/* PAGINATION */}
            <TablePagination
              component="div"
              count={totalSections}
              page={page}
              onPageChange={(e, newPage) => setPage(newPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setPage(0);
              }}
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
          </>
        )}
      </Paper>

      {/* ==================================================
          CREATE / UPDATE DIALOG
      ================================================== */}

      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        fullWidth
        maxWidth="sm"
        fullScreen={isMobile}
        PaperProps={{ sx: { borderRadius: isMobile ? 0 : "8px" } }}
      >
        <DialogTitle sx={{ pb: 1, pt: 2 }}>
          <Stack direction="row" alignItems="flex-start" spacing={1}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}>
                {editingSection ? "Edit Section" : "Create Section"}
              </Typography>

              <Typography sx={{ fontSize: "12.5px", color: THEME.muted }}>
                {selectedClassData
                  ? `Class ${selectedClassData.className}`
                  : "Section details"}
              </Typography>
            </Box>

            <IconButton
              size="small"
              onClick={handleCloseDialog}
              disabled={createMutation.isPending || updateMutation.isPending}
              sx={{ mt: -0.5 }}
            >
              <Close sx={{ fontSize: "18px" }} />
            </IconButton>
          </Stack>
        </DialogTitle>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogContent sx={{ pt: 2.5 }}>
          <Box
            component="form"
            id="section-form"
            onSubmit={handleSubmit}
            sx={{ display: "flex", flexDirection: "column", gap: 2 }}
          >
            <TextField
              fullWidth
              size="small"
              label="Class"
              value={selectedClassData ? `Class ${selectedClassData.className}` : ""}
              disabled
              sx={FIELD_SX}
            />

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                fullWidth
                size="small"
                required
                label="Section Name"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Example: A"
                sx={FIELD_SX}
              />

              <TextField
                fullWidth
                size="small"
                required
                type="number"
                label="Capacity"
                name="capacity"
                value={form.capacity}
                onChange={handleChange}
                slotProps={{ htmlInput: { min: 1 } }}
                sx={FIELD_SX}
              />
            </Stack>

            <TextField
              select
              fullWidth
              size="small"
              label="Status"
              name="status"
              value={form.status}
              onChange={handleChange}
              sx={FIELD_SX}
            >
              <MenuItem value="ACTIVE" sx={{ fontSize: "13px" }}>
                ACTIVE
              </MenuItem>

              <MenuItem value="INACTIVE" sx={{ fontSize: "13px" }}>
                INACTIVE
              </MenuItem>
            </TextField>

            <TextField
              select
              fullWidth
              size="small"
              label="Section Teacher"
              name="sectionTeacher"
              value={form.sectionTeacher}
              onChange={handleChange}
              disabled={teachersLoading}
              sx={FIELD_SX}
              helperText={
                teachersError
                  ? "Failed to load teachers."
                  : teachersLoading
                    ? "Loading teachers..."
                    : teachers.length === 0
                      ? "No teachers found."
                      : "Select a teacher for this section"
              }
            >
              <MenuItem value="" sx={{ fontSize: "13px" }}>
                No Teacher
              </MenuItem>

              {teachersLoading ? (
                <MenuItem disabled sx={{ fontSize: "13px" }}>
                  Loading teachers...
                </MenuItem>
              ) : teachersError ? (
                <MenuItem disabled sx={{ fontSize: "13px" }}>
                  Failed to load teachers
                </MenuItem>
              ) : teachers.length === 0 ? (
                <MenuItem disabled sx={{ fontSize: "13px" }}>
                  No teachers found
                </MenuItem>
              ) : (
                teachers.map((teacher) => {
                  const teacherId =
                    teacher?.user?._id || teacher?.user?.id || teacher?._id || teacher?.id;

                  const teacherName =
                    teacher?.user?.name ||
                    teacher?.name ||
                    teacher?.user?.email ||
                    teacher?.email ||
                    "Teacher";

                  if (!teacherId) {
                    return null;
                  }

                  return (
                    <MenuItem key={teacherId} value={teacherId} sx={{ fontSize: "13px" }}>
                      {teacherName}
                    </MenuItem>
                  );
                })
              )}
            </TextField>
          </Box>
        </DialogContent>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogActions sx={{ px: 2.5, py: 1.5 }}>
          <Button
            onClick={handleCloseDialog}
            disabled={createMutation.isPending || updateMutation.isPending}
            sx={{ ...BTN_SX, color: THEME.muted }}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            form="section-form"
            variant="contained"
            color="inherit"
            disabled={
              createMutation.isPending || updateMutation.isPending || !form.name.trim()
            }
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
            {(createMutation.isPending || updateMutation.isPending) && (
              <CircularProgress size={14} color="inherit" sx={{ mr: 0.75 }} />
            )}
            {createMutation.isPending || updateMutation.isPending
              ? editingSection
                ? "Updating..."
                : "Creating..."
              : editingSection
                ? "Update"
                : "Create"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ==================================================
          DELETE CONFIRMATION
      ================================================== */}

      <Dialog
        open={deleteDialog}
        onClose={handleCloseDelete}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: "8px" } }}
      >
        <DialogTitle sx={{ pb: 1, pt: 2 }}>
          <Typography sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}>
            Delete Section?
          </Typography>

          <Typography sx={{ fontSize: "12.5px", color: THEME.muted }}>
            Section {sectionToDelete?.name}
          </Typography>
        </DialogTitle>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogContent sx={{ pt: 2.5 }}>
          <Typography sx={{ fontSize: "12.5px", color: "#111", lineHeight: 1.6 }}>
            Are you sure you want to delete Section <strong>{sectionToDelete?.name}</strong>?
            This action cannot be undone.
          </Typography>
        </DialogContent>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogActions sx={{ px: 2.5, py: 1.5 }}>
          <Button
            onClick={handleCloseDelete}
            disabled={deleteMutation.isPending}
            sx={{ ...BTN_SX, color: THEME.muted }}
          >
            Cancel
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            sx={{ ...BTN_SX, "&:hover": { backgroundColor: THEME.errorHover } }}
          >
            {deleteMutation.isPending && (
              <CircularProgress size={14} color="inherit" sx={{ mr: 0.75 }} />
            )}
            {deleteMutation.isPending ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}