"use client";

import { useEffect, useState } from "react";

import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { useClasses } from "@/hooks/useClasses";
import { useSectionsByClass } from "@/hooks/useSections";
import { useTransferStudentEnrollment } from "@/hooks/useStudentEnrollments";

// Covers two real cases with the same form: moving a student to a
// different class entirely, and — just as importantly — fixing a
// student who was admitted into a class BEFORE that class had any
// sections, now that sections exist and the student needs one
// assigned. Both are just "transferStudent" with the target class
// equal to (or different from) the current one.
export default function TransferStudentDialog({ open, onClose, enrollment }) {
  const { data: classes = [] } = useClasses();
  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [rollNumber, setRollNumber] = useState("");

  const selectedClass = classes.find((c) => c._id === classId);
  const classNeedsSection = Boolean(selectedClass?.hasSections);

  const { data: sections = [], isLoading: sectionsLoading } = useSectionsByClass(
    classNeedsSection ? classId : undefined,
  );

  useEffect(() => {
    if (open && enrollment) {
      setClassId(enrollment.class?._id || "");
      setSectionId(enrollment.section?._id || "");
      setRollNumber("");
    }
  }, [open, enrollment]);

  // Switching to a different class always clears a section that
  // belonged to the OLD class — never silently carry it over.
  useEffect(() => {
    if (enrollment && classId !== (enrollment.class?._id || "")) {
      setSectionId("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId]);

  const { mutate: transfer, isPending } = useTransferStudentEnrollment();

  if (!enrollment) return null;

  const handleSubmit = () => {
    if (!classId) return;
    if (classNeedsSection && !sectionId) return;

    transfer(
      {
        id: enrollment._id,
        data: {
          class: classId,
          section: classNeedsSection ? sectionId : undefined,
          ...(rollNumber.trim() ? { rollNumber: rollNumber.trim() } : {}),
        },
      },
      { onSuccess: onClose },
    );
  };

  const isSameClassSection =
    classId === (enrollment.class?._id || "") && sectionId === (enrollment.section?._id || "");

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Transfer / Assign Section</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {enrollment.student?.name} — currently{" "}
          {enrollment.class?.className || "no class"}
          {enrollment.section?.name ? ` - ${enrollment.section.name}` : " (no section)"}
        </Typography>

        <Stack spacing={2}>
          <TextField select size="small" label="Class" value={classId} onChange={(e) => setClassId(e.target.value)}>
            {classes.map((c) => (
              <MenuItem key={c._id} value={c._id}>
                {c.className}
              </MenuItem>
            ))}
          </TextField>

          {classNeedsSection && (
            <TextField
              select
              size="small"
              label="Section"
              value={sectionId}
              onChange={(e) => setSectionId(e.target.value)}
              disabled={sectionsLoading}
              helperText={!sections.length && !sectionsLoading ? "This class has no sections yet — create one first" : ""}
            >
              {sections.map((s) => (
                <MenuItem key={s._id} value={s._id}>
                  {s.name}
                </MenuItem>
              ))}
            </TextField>
          )}

          <TextField
            size="small"
            label="Roll Number (optional)"
            value={rollNumber}
            onChange={(e) => setRollNumber(e.target.value)}
            helperText="Leave blank to auto-assign the next roll number in the target class/section"
          />

          {isSameClassSection && (
            <Alert severity="info" sx={{ fontSize: 13 }}>
              Same class and section as today — this only makes sense if you're changing the roll number.
            </Alert>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isPending}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={isPending || !classId || (classNeedsSection && !sectionId)}
        >
          {isPending ? "Transferring..." : "Transfer"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
