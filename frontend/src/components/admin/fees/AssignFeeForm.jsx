"use client";

import { useEffect, useMemo, useState } from "react";

import { useStudentsByClass } from "@/hooks/useStudent";
import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Divider,
  Grid,
  ListItemText,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";

import { getFeeStructures } from "@/services/feeStructureService";
import { assignFeeToStudent as assignFeeToStudentRaw } from "@/services/studentFeeService";
import {
  useAssignFee,
  useBulkAssignFee,
} from "@/hooks/fees/useStudentFee";

export default function AssignFeeForm({ defaultStructureId }) {
  const [structureId, setStructureId] = useState(
    defaultStructureId || ""
  );

  const [studentId, setStudentId] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [mode, setMode] = useState("bulk");
  const [multiAssigning, setMultiAssigning] = useState(false);
  const queryClient = useQueryClient();

  // Sync structureId when URL query parameter changes
  useEffect(() => {
    if (defaultStructureId) {
      setStructureId(defaultStructureId);
    }
  }, [defaultStructureId]);

  // =========================
  // FEE STRUCTURES
  // =========================

  const {
    data: structuresData,
    isLoading: structuresLoading,
    isError: structuresError,
  } = useQuery({
    queryKey: ["fee-structures-for-assign"],
    queryFn: async () => {
      const response = await getFeeStructures();

      return response?.data?.data || [];
    },
  });

  const structures = Array.isArray(structuresData)
    ? structuresData
    : [];

  // =========================
  // SELECTED STRUCTURE
  // =========================

  const selectedStructure = useMemo(() => {
    if (!structureId) return null;

    return (
      structures.find(
        (structure) => structure?._id === structureId
      ) || null
    );
  }, [structures, structureId]);

  // =========================
  // CLASS / SECTION (from the selected structure's own scope — a
  // section-specific structure must only ever list that section's
  // students as assignable, in "single student" mode)
  // =========================

  const classId =
    selectedStructure?.class?._id ||
    (typeof selectedStructure?.class === "string"
      ? selectedStructure.class
      : null);

  const sectionId =
    selectedStructure?.section?._id ||
    (typeof selectedStructure?.section === "string"
      ? selectedStructure.section
      : null);

  // =========================
  // STUDENTS
  // =========================

  const {
    data: studentsData,
    isLoading: studentsLoading,
  } = useStudentsByClass(classId, { all: true, section: sectionId || undefined });

  const studentsInClass = studentsData?.students || [];

  // =========================
  // MUTATIONS
  // =========================

  const assignFee = useAssignFee();
  const bulkAssign = useBulkAssignFee();

  // =========================
  // STRUCTURE CHANGE
  // =========================

  const handleStructureChange = (event) => {
    const value = event.target.value;

    setStructureId(value);

    // Reset student when structure changes
    setStudentId("");
  };

  // =========================
  // MODE CHANGE
  // =========================

  const handleModeChange = (event) => {
    const value = event.target.value;

    setMode(value);

    // Reset selected student(s) when switching mode
    if (value === "bulk") {
      setStudentId("");
      setSelectedStudentIds([]);
    } else if (value === "single") {
      setSelectedStudentIds([]);
    } else if (value === "multiple") {
      setStudentId("");
    }
  };

  // =========================
  // SUBMIT
  // =========================

  // Assigns to several hand-picked students without needing a new backend
  // endpoint — each student goes through the exact same single-assign
  // call bulk/single already use (enrollment-scope validated server-side
  // the same way either way), just looped here. Toasts/invalidation are
  // collected into one summary instead of one per student so picking 10
  // students doesn't fire 10 separate toasts.
  const handleMultipleAssign = async () => {
    setMultiAssigning(true);
    let succeeded = 0;
    const failures = [];

    for (const id of selectedStudentIds) {
      try {
        await assignFeeToStudentRaw({ studentId: id, feeStructureId: structureId });
        succeeded += 1;
      } catch (err) {
        const student = studentsInClass.find((s) => s._id === id);
        failures.push({
          name: student?.user?.name || "Unknown student",
          reason: err?.response?.data?.message || "Failed",
        });
      }
    }

    setMultiAssigning(false);

    if (succeeded > 0) {
      toast.success(`Fee assigned to ${succeeded} student${succeeded === 1 ? "" : "s"}`);
      queryClient.invalidateQueries({ queryKey: ["class-fee-summary"] });
      queryClient.invalidateQueries({ queryKey: ["due-list"] });
      queryClient.invalidateQueries({ queryKey: ["fee-dashboard"] });
    }

    failures.forEach((f) => toast.error(`${f.name}: ${f.reason}`));

    if (succeeded > 0 && failures.length === 0) {
      setSelectedStudentIds([]);
    }
  };

  const handleSubmit = () => {
    if (!structureId) {
      toast.error("Select a fee structure");
      return;
    }

    // BULK ASSIGN
    if (mode === "bulk") {
      bulkAssign.mutate({
        feeStructureId: structureId,
      });

      return;
    }

    // MULTIPLE HAND-PICKED STUDENTS
    if (mode === "multiple") {
      if (!selectedStudentIds.length) {
        toast.error("Select at least one student");
        return;
      }

      handleMultipleAssign();
      return;
    }

    // SINGLE STUDENT
    if (!studentId) {
      toast.error("Select a student");
      return;
    }

    assignFee.mutate({
      studentId,
      feeStructureId: structureId,
    });
  };

  const pending =
    assignFee.isPending ||
    bulkAssign.isPending ||
    multiAssigning;

  // =========================
  // RENDER
  // =========================

  return (
    <Card
      variant="outlined"
      sx={{
        border: "1px solid #e4e4e7",
        boxShadow: "none",
      }}
    >
      <CardContent
        sx={{
          p: {
            xs: 2,
            md: 3,
          },
        }}
      >
        <Typography
          variant="h5"
          fontWeight={700}
          sx={{
            color: "#18181b",
            mb: 0.5,
          }}
        >
          Assign Fee
        </Typography>

        <Typography
          sx={{
            fontSize: 13,
            color: "#71717a",
            mb: 3,
          }}
        >
          Apply a fee structure to a whole class, a hand-picked group of
          students, or a single student.
        </Typography>

        <Grid container spacing={2} mb={3}>
          {/* =========================
              FEE STRUCTURE
          ========================= */}

          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Fee Structure"
              value={structureId}
              onChange={handleStructureChange}
              disabled={structuresLoading || pending}
              error={structuresError}
              helperText={
                structuresError
                  ? "Unable to load fee structures"
                  : ""
              }
            >
              {structures.length === 0 && !structuresLoading ? (
                <MenuItem disabled value="">
                  No fee structures found
                </MenuItem>
              ) : (
                structures.map((structure) => (
                  <MenuItem
                    key={structure._id}
                    value={structure._id}
                  >
                    {structure.class?.className || "Class"}
                    {structure.section?.name ? ` - ${structure.section.name}` : " (All Sections)"}{" "}
                    — {structure.academicSession?.displayName || structure.academicSession?.code || structure.academicYear || ""}
                  </MenuItem>
                ))
              )}
            </TextField>
          </Grid>

          {/* =========================
              ASSIGN MODE
          ========================= */}

          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Assign To"
              value={mode}
              onChange={handleModeChange}
              disabled={pending}
            >
              <MenuItem value="bulk">
                Entire Class (bulk)
              </MenuItem>

              <MenuItem value="multiple">
                Select Multiple Students
              </MenuItem>

              <MenuItem value="single">
                Single Student
              </MenuItem>
            </TextField>
          </Grid>

          {/* =========================
              STUDENT (single)
          ========================= */}

          {mode === "single" && (
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Student"
                value={studentId}
                onChange={(event) =>
                  setStudentId(event.target.value)
                }
                disabled={!selectedStructure || studentsLoading || pending}
                helperText={
                  !selectedStructure
                    ? "Select a fee structure first"
                    : studentsLoading
                      ? "Loading students..."
                      : studentsInClass.length === 0
                        ? "No students found in this class"
                        : ""
                }
              >
                {studentsInClass.map((student) => (
                  <MenuItem
                    key={student._id}
                    value={student._id}
                  >
                    {student.user?.name || "Unnamed Student"}
                    {" — "}
                    Roll #{student.rollNumber ?? "-"}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          )}

          {/* =========================
              STUDENTS (multiple — checkbox multi-select)
          ========================= */}

          {mode === "multiple" && (
            <Grid size={{ xs: 12 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Students"
                value={selectedStudentIds}
                onChange={(event) => {
                  const { value } = event.target;
                  setSelectedStudentIds(
                    typeof value === "string" ? value.split(",") : value,
                  );
                }}
                disabled={!selectedStructure || studentsLoading || pending}
                helperText={
                  !selectedStructure
                    ? "Select a fee structure first"
                    : studentsLoading
                      ? "Loading students..."
                      : studentsInClass.length === 0
                        ? "No students found in this class"
                        : `${selectedStudentIds.length} selected`
                }
                SelectProps={{
                  multiple: true,
                  renderValue: (selected) => (
                    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}>
                      {selected.map((id) => {
                        const student = studentsInClass.find((s) => s._id === id);
                        return (
                          <Chip
                            key={id}
                            size="small"
                            label={student?.user?.name || "Unnamed Student"}
                          />
                        );
                      })}
                    </Box>
                  ),
                }}
              >
                {studentsInClass.map((student) => (
                  <MenuItem key={student._id} value={student._id}>
                    <Checkbox checked={selectedStudentIds.indexOf(student._id) > -1} size="small" />
                    <ListItemText
                      primary={`${student.user?.name || "Unnamed Student"} — Roll #${student.rollNumber ?? "-"}`}
                    />
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          )}
        </Grid>

        <Divider sx={{ mb: 3 }} />

        {/* =========================
            SUBMIT
        ========================= */}

        <Button
          disabled={
            pending ||
            !structureId ||
            (mode === "single" && !studentId) ||
            (mode === "multiple" && selectedStudentIds.length === 0)
          }
          onClick={handleSubmit}
          disableElevation
          variant="contained"
          sx={{
            px: 5,
            py: 1.3,
            bgcolor: "#18181b",
            color: "#fff",
            borderRadius: "8px",
            fontWeight: 600,
            textTransform: "none",
            "&:hover": {
              bgcolor: "#27272a",
            },
          }}
        >
          {pending
            ? "Assigning..."
            : mode === "bulk"
              ? "Assign to Class"
              : mode === "multiple"
                ? `Assign to ${selectedStudentIds.length || ""} Student${selectedStudentIds.length === 1 ? "" : "s"}`
                : "Assign to Student"}
        </Button>
      </CardContent>
    </Card>
  );
}