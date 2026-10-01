"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import {
  Box,
  Paper,
  Typography,
  Button,
  Grid,
  TextField,
  MenuItem,
  IconButton,
  Chip,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
  Divider,
} from "@mui/material";

import {
  Add,
  Edit,
  Delete,
  Groups,
  School,
  Close,
  LayersOutlined,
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

  const [form, setForm] = useState({
    name: "",
    capacity: 40,
    status: "ACTIVE",
    sectionTeacher: "",
  });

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
    return classes.find(
      (item) => String(item._id) === String(selectedClass)
    );
  }, [classes, selectedClass]);

  const selectedClassSupportsSections = Boolean(
    selectedClassData?.hasSections
  );

  // ======================================================
  // OPEN CREATE
  // ======================================================

  const handleOpenCreate = () => {
    if (!selectedClass || !selectedClassSupportsSections) {
      return;
    }

    setEditingSection(null);

    setForm({
      name: "",
      capacity: 40,
      status: "ACTIVE",
      sectionTeacher: "",
    });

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
      <Box p={3}>
        <Alert severity="error">
          Failed to load classes.
        </Alert>
      </Box>
    );
  }

  // ======================================================
  // PAGE
  // ======================================================

  return (
    <Box
      sx={{
        p: {
          xs: 2,
          sm: 3,
        },
        width: "100%",
        minHeight: "100%",
        backgroundColor: "#f8fafc",
      }}
    >
      {/* ==================================================
          HEADER
      ================================================== */}

      <Box
        sx={{
          display: "flex",
          flexDirection: {
            xs: "column",
            md: "row",
          },
          justifyContent: "space-between",
          alignItems: {
            xs: "stretch",
            md: "center",
          },
          gap: 2,
          mb: 3,
        }}
      >
        <Box>
          <Typography
            variant="h5"
            fontWeight={700}
            sx={{
              color: "#111827",
            }}
          >
            Sections
          </Typography>

          <Typography
            variant="body2"
            sx={{
              color: "#6b7280",
              mt: 0.5,
            }}
          >
            Manage sections for classes that have sections enabled
          </Typography>
        </Box>

        <Button
          variant="contained"
          startIcon={<Add />}
          disabled={
            !selectedClass ||
            !selectedClassSupportsSections
          }
          onClick={handleOpenCreate}
          sx={{
            minHeight: 42,
            px: 2.5,
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 2,
          }}
        >
          Add Section
        </Button>
      </Box>

      {/* ==================================================
          CLASS SELECTOR
      ================================================== */}

      <Paper
        elevation={0}
        sx={{
          p: 2.5,
          mb: 3,
          border: "1px solid #e5e7eb",
          borderRadius: 2,
          backgroundColor: "#ffffff",
        }}
      >
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={5}>
            <TextField
              select
              fullWidth
              label="Select Class"
              value={selectedClass}
              onChange={(e) =>
                setSelectedClass(e.target.value)
              }
              helperText={
                !classesLoading &&
                sectionEnabledClasses.length === 0
                  ? "No classes have sections enabled yet — turn on sections for a class first."
                  : "Only classes with sections enabled are listed here"
              }
            >
              <MenuItem value="">
                Select a class
              </MenuItem>

              {sectionEnabledClasses.map((item) => (
                <MenuItem
                  key={item._id}
                  value={item._id}
                >
                  Class {item.className}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid item xs={12} md={7}>
            {selectedClassData && (
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.5,
                  minHeight: 56,
                  px: 2,
                  borderRadius: 2,
                  backgroundColor: "#f8fafc",
                  border: "1px solid #e5e7eb",
                }}
              >
                <School
                  sx={{
                    color: "#6b7280",
                  }}
                />

                <Box>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                  >
                    Selected Class
                  </Typography>

                  <Typography fontWeight={700}>
                    Class {selectedClassData.className}
                  </Typography>
                </Box>
              </Box>
            )}
          </Grid>
        </Grid>
      </Paper>

      {/* ==================================================
          SELECTED CLASS DOES NOT SUPPORT SECTIONS
      ================================================== */}

      {selectedClass &&
        selectedClassData &&
        !selectedClassSupportsSections && (
          <Paper
            elevation={0}
            sx={{
              minHeight: 220,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              border: "1px solid #e5e7eb",
              borderRadius: 2,
              p: 3,
            }}
          >
            <Box>
              <LayersOutlined
                sx={{
                  fontSize: 48,
                  color: "#9ca3af",
                  mb: 1,
                }}
              />

              <Typography
                variant="h6"
                fontWeight={600}
              >
                Sections aren't enabled for this class
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.5 }}
              >
                Class {selectedClassData.className} uses a
                single class teacher instead. Enable sections
                for it from the Classes page to manage
                sections here.
              </Typography>
            </Box>
          </Paper>
        )}

      {/* ==================================================
          NO CLASS SELECTED
      ================================================== */}

      {!selectedClass && (
        <Paper
          elevation={0}
          sx={{
            minHeight: 300,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            border: "1px solid #e5e7eb",
            borderRadius: 2,
            p: 3,
          }}
        >
          <Box>
            <Groups
              sx={{
                fontSize: 55,
                color: "#9ca3af",
                mb: 1,
              }}
            />

            <Typography
              variant="h6"
              fontWeight={600}
            >
              Select a class
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.5 }}
            >
              Select a class above to view and manage its
              sections.
            </Typography>
          </Box>
        </Paper>
      )}

      {/* ==================================================
          LOADING
      ================================================== */}

      {selectedClass &&
        selectedClassSupportsSections &&
        sectionsLoading && (
          <Box
            sx={{
              minHeight: 300,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <CircularProgress />
          </Box>
        )}

      {/* ==================================================
          SECTION ERROR
      ================================================== */}

      {selectedClass &&
        selectedClassSupportsSections &&
        sectionsError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {sectionsErrorObject?.response?.data?.message ||
              "Failed to load sections."}
          </Alert>
        )}

      {/* ==================================================
          NO SECTIONS
      ================================================== */}

      {selectedClass &&
        selectedClassSupportsSections &&
        !sectionsLoading &&
        !sectionsError &&
        classSections.length === 0 && (
          <Paper
            elevation={0}
            sx={{
              minHeight: 300,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              border: "1px solid #e5e7eb",
              borderRadius: 2,
              p: 3,
            }}
          >
            <Box>
              <Groups
                sx={{
                  fontSize: 55,
                  color: "#9ca3af",
                  mb: 1,
                }}
              />

              <Typography
                variant="h6"
                fontWeight={600}
              >
                No sections found
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  mt: 0.5,
                  mb: 2,
                }}
              >
                This class does not have any sections yet.
              </Typography>

              <Button
                variant="contained"
                startIcon={<Add />}
                onClick={handleOpenCreate}
                sx={{
                  textTransform: "none",
                  borderRadius: 2,
                }}
              >
                Create First Section
              </Button>
            </Box>
          </Paper>
        )}

      {/* ==================================================
          SECTION LIST
      ================================================== */}

      {selectedClass &&
        selectedClassSupportsSections &&
        !sectionsLoading &&
        !sectionsError &&
        classSections.length > 0 && (
          <Grid container spacing={2}>
            {classSections.map((section) => (
              <Grid
                item
                xs={12}
                sm={6}
                md={4}
                lg={3}
                key={section._id}
              >
                <Paper
                  elevation={0}
                  sx={{
                    p: 2.5,
                    height: "100%",
                    border: "1px solid #e5e7eb",
                    borderRadius: 2,
                    backgroundColor: "#ffffff",
                    transition:
                      "box-shadow 0.2s ease, transform 0.2s ease",

                    "&:hover": {
                      boxShadow:
                        "0 8px 25px rgba(0,0,0,0.07)",
                      transform: "translateY(-2px)",
                    },
                  }}
                >
                  {/* Section Header */}

                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      mb: 2,
                    }}
                  >
                    <Box
                      sx={{
                        width: 44,
                        height: 44,
                        borderRadius: 2,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: "#f3f4f6",
                      }}
                    >
                      <Groups
                        sx={{
                          color: "#374151",
                        }}
                      />
                    </Box>

                    <Chip
                      size="small"
                      label={
                        section.status || "ACTIVE"
                      }
                      color={
                        section.status === "ACTIVE"
                          ? "success"
                          : "default"
                      }
                    />
                  </Box>

                  {/* Section Name */}

                  <Typography
                    variant="h6"
                    fontWeight={700}
                  >
                    Section {section.name}
                  </Typography>

                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 0.5 }}
                  >
                    Class{" "}
                    {selectedClassData?.className || ""}
                  </Typography>

                  <Divider sx={{ my: 2 }} />

                  {/* Capacity */}

                  <Box sx={{ mb: 1.5 }}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Capacity
                    </Typography>

                    <Typography
                      variant="body2"
                      fontWeight={600}
                    >
                      {section.capacity || 40} Students
                    </Typography>
                  </Box>

                  {/* Teacher */}

                  <Box sx={{ mb: 2 }}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                    >
                      Section Teacher
                    </Typography>

                    <Typography
                      variant="body2"
                      fontWeight={600}
                    >
                {section?.sectionTeacher?.name ||
  section?.sectionTeacher?.user?.name ||
  section?.sectionTeacher?.email ||
  section?.sectionTeacher?.user?.email ||
  "Not Assigned"}
                    </Typography>
                  </Box>

                  {/* Actions */}

                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "flex-end",
                      gap: 0.5,
                    }}
                  >
                    <Tooltip title="Edit">
                      <IconButton
                        size="small"
                        onClick={() =>
                          handleOpenEdit(section)
                        }
                      >
                        <Edit fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip title="Delete">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() =>
                          handleOpenDelete(section)
                        }
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Paper>
              </Grid>
            ))}
          </Grid>
        )}

      {/* ==================================================
          CREATE / UPDATE DIALOG
      ================================================== */}

      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Typography
              variant="h6"
              fontWeight={700}
            >
              {editingSection
                ? "Edit Section"
                : "Create Section"}
            </Typography>

            <IconButton
              onClick={handleCloseDialog}
            >
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>

        <DialogContent dividers>
          <Box
            component="form"
            id="section-form"
            onSubmit={handleSubmit}
            sx={{
              pt: 1,
              display: "flex",
              flexDirection: "column",
              gap: 2,
            }}
          >
            <TextField
              fullWidth
              label="Class"
              value={
                selectedClassData
                  ? `Class ${selectedClassData.className}`
                  : ""
              }
              disabled
            />

            <TextField
              fullWidth
              required
              label="Section Name"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Example: A"
            />

            <TextField
              fullWidth
              required
              type="number"
              label="Capacity"
              name="capacity"
              value={form.capacity}
              onChange={handleChange}
              slotProps={{
                htmlInput: {
                  min: 1,
                },
              }}
            />

            <TextField
              select
              fullWidth
              label="Status"
              name="status"
              value={form.status}
              onChange={handleChange}
            >
              <MenuItem value="ACTIVE">
                ACTIVE
              </MenuItem>

              <MenuItem value="INACTIVE">
                INACTIVE
              </MenuItem>
            </TextField>
<TextField
  select
  fullWidth
  label="Section Teacher"
  name="sectionTeacher"
  value={form.sectionTeacher}
  onChange={handleChange}
  disabled={teachersLoading}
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
  <MenuItem value="">
    No Teacher
  </MenuItem>

  {teachersLoading ? (
    <MenuItem disabled>
      Loading teachers...
    </MenuItem>
  ) : teachersError ? (
    <MenuItem disabled>
      Failed to load teachers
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
        teacher?._id ||
        teacher?.id;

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
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={handleCloseDialog}
            disabled={
              createMutation.isPending ||
              updateMutation.isPending
            }
            sx={{
              textTransform: "none",
            }}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            form="section-form"
            variant="contained"
            disabled={
              createMutation.isPending ||
              updateMutation.isPending ||
              !form.name.trim()
            }
            sx={{
              textTransform: "none",
              minWidth: 120,
            }}
          >
            {createMutation.isPending ||
            updateMutation.isPending ? (
              <CircularProgress
                size={22}
                color="inherit"
              />
            ) : editingSection ? (
              "Update"
            ) : (
              "Create"
            )}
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
      >
        <DialogTitle>
          Delete Section?
        </DialogTitle>

        <DialogContent>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            Are you sure you want to delete Section{" "}
            <strong>
              {sectionToDelete?.name}
            </strong>
            ? This action cannot be undone.
          </Typography>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={handleCloseDelete}
            disabled={deleteMutation.isPending}
            sx={{
              textTransform: "none",
            }}
          >
            Cancel
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            sx={{
              textTransform: "none",
            }}
          >
            {deleteMutation.isPending ? (
              <CircularProgress
                size={22}
                color="inherit"
              />
            ) : (
              "Delete"
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}