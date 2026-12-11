"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { Box, Chip, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import { toast } from "react-toastify";

import { useClasses } from "@/hooks/useClasses";
import { useSectionsByClass } from "@/hooks/useSections";
import { useAcademicSessions } from "@/hooks/useAcademicSessions";
import { useStudentsByClass } from "@/hooks/useStudent";
import { useClassFeeSummary } from "@/hooks/fees/useStudentFee";

import LoadingSkeleton from "@/components/common/LoadingSkeleton";
import EmptyState from "@/components/common/EmptyState";

const STATUS_STYLES = {
  PAID: { bg: "#dcfce7", color: "#15803d" },
  PARTIAL: { bg: "#fef3c7", color: "#b45309" },
  PENDING: { bg: "#f4f4f5", color: "#71717a" },
};

const getSessionLabel = (session) =>
  session?.displayName || session?.code || session?.name || "Untitled Session";

export default function CollectFeeStudentList() {
  const router = useRouter();
  const [academicSessionId, setAcademicSessionId] = useState("");
  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [search, setSearch] = useState("");

  // FIX: this screen used to source its "Class" dropdown from the
  // separate, unrelated SchoolClass model (a Syllabus-only catalog —
  // see classController.js/schoolClassController.js), so every
  // selection here produced an id that matched no actual student. It
  // now uses the same Class model StudentEnrollment itself references.
  const { data: classes = [] } = useClasses();
  const { data: academicSessions = [] } = useAcademicSessions();

  const selectedClass = classes.find((c) => c._id === classId) || null;
  const classHasSections = Boolean(selectedClass?.hasSections);

  const { data: sections = [], isLoading: sectionsLoading } = useSectionsByClass(
    classHasSections ? classId : undefined,
  );

  const handleClassChange = (value) => {
    setClassId(value);
    setSectionId(""); // changing class must never keep a stale section selected
  };

  const { data: studentsData, isLoading: loadingStudents } = useStudentsByClass(
    classId,
    { all: true, section: classHasSections ? sectionId : undefined },
    { enabled: Boolean(classId) && (!classHasSections || Boolean(sectionId)) },
  );
  const students = studentsData?.students || [];

  const { data: feeSummary, isLoading: loadingSummary } = useClassFeeSummary({
    classId: classId || undefined,
    academicSession: academicSessionId || undefined,
    sectionId: classHasSections ? sectionId || undefined : undefined,
  });

  // Merge the class roster with fee records (if a session is selected)
  // so every student shows up — including those with NO fee assigned
  // yet — rather than only the ones getClassFeeSummary already knows about.
  const rows = useMemo(() => {
    if (!students.length) return [];

    const feeByStudentId = new Map((feeSummary || []).map((f) => [String(f.student?._id), f]));

    return students
      .map((s) => {
        const fee = feeByStudentId.get(String(s._id));
        return {
          id: s._id,
          studentId: s._id,
          feeId: fee?._id || null,
          name: s.user?.name || "—",
          email: s.user?.email || "",
          rollNumber: s.rollNumber,
          admissionNumber: s.admissionNumber,
          hasFee: Boolean(fee),
          totalAmount: fee?.totalAmount ?? null,
          totalPaid: fee?.totalPaid ?? null,
          totalDue: fee?.totalDue ?? null,
          status: fee?.status || null,
        };
      })
      .filter((r) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        // rollNumber/admissionNumber can come back as a Number from the
        // API — coerce to string before calling string methods.
        return (
          r.name.toLowerCase().includes(q) ||
          String(r.rollNumber ?? "").toLowerCase().includes(q) ||
          String(r.admissionNumber ?? "").toLowerCase().includes(q)
        );
      });
  }, [students, feeSummary, search]);

  const columns = [
    {
      field: "name",
      headerName: "Student",
      flex: 1,
      minWidth: 200,
      renderCell: ({ row }) => (
        <Box>
          <Typography sx={{ fontSize: 14, fontWeight: 600 }}>{row.name}</Typography>
          <Typography sx={{ fontSize: 12, color: "#a1a1aa" }}>Roll #{row.rollNumber}</Typography>
        </Box>
      ),
    },
    {
      field: "totalAmount",
      headerName: "Total",
      width: 110,
      renderCell: ({ row }) => (row.hasFee ? `₹${row.totalAmount.toLocaleString("en-IN")}` : "—"),
    },
    {
      field: "totalPaid",
      headerName: "Paid",
      width: 110,
      renderCell: ({ row }) => (row.hasFee ? `₹${row.totalPaid.toLocaleString("en-IN")}` : "—"),
    },
    {
      field: "totalDue",
      headerName: "Due",
      width: 120,
      renderCell: ({ row }) =>
        row.hasFee ? (
          <Typography sx={{ fontWeight: 700, color: row.totalDue > 0 ? "#dc2626" : "#15803d" }}>
            ₹{row.totalDue.toLocaleString("en-IN")}
          </Typography>
        ) : (
          "—"
        ),
    },
    {
      field: "status",
      headerName: "Status",
      width: 150,
      sortable: false,
      renderCell: ({ row }) =>
        row.hasFee ? (
          <Chip
            label={row.status}
            size="small"
            sx={{ fontWeight: 600, bgcolor: STATUS_STYLES[row.status]?.bg, color: STATUS_STYLES[row.status]?.color }}
          />
        ) : (
          <Chip label="Not Assigned" size="small" sx={{ fontWeight: 600, bgcolor: "#fee2e2", color: "#b91c1c" }} />
        ),
    },
  ];

  const classReady = Boolean(classId) && (!classHasSections || Boolean(sectionId));

  return (
    <Box>
      <Stack direction="row" flexWrap="wrap" gap={2} mb={3}>
        <TextField
          select
          size="small"
          label="Academic Session"
          value={academicSessionId}
          onChange={(e) => setAcademicSessionId(e.target.value)}
          sx={{ width: 200 }}
          helperText="Needed to show fee totals"
        >
          <MenuItem value="">
            <em>Select Session</em>
          </MenuItem>
          {academicSessions.map((session) => (
            <MenuItem key={session._id} value={session._id}>
              {getSessionLabel(session)}
              {session.isActive ? " (Active)" : ""}
            </MenuItem>
          ))}
        </TextField>

        <TextField select size="small" label="Class" value={classId} onChange={(e) => handleClassChange(e.target.value)} sx={{ width: 180 }}>
          <MenuItem value="">
            <em>Select Class</em>
          </MenuItem>
          {classes.map((c) => (
            <MenuItem key={c._id} value={c._id}>{c.className}</MenuItem>
          ))}
        </TextField>

        {classHasSections && (
          <TextField
            select
            size="small"
            label="Section"
            value={sectionId}
            onChange={(e) => setSectionId(e.target.value)}
            disabled={sectionsLoading}
            sx={{ width: 140 }}
          >
            <MenuItem value="">
              <em>{sectionsLoading ? "Loading..." : "Select Section"}</em>
            </MenuItem>
            {sections.map((section) => (
              <MenuItem key={section._id} value={section._id}>{section.name}</MenuItem>
            ))}
          </TextField>
        )}

        <TextField size="small" label="Search name / roll / admission no." value={search} onChange={(e) => setSearch(e.target.value)} sx={{ width: 240 }} />
      </Stack>

      {!classReady ? (
        <EmptyState
          title={!classId ? "Select a class to begin" : "Select a section"}
          description={!classId ? "Pick a class above to see its students." : "This class has sections — pick one to continue."}
        />
      ) : loadingStudents || (academicSessionId && loadingSummary) ? (
        <LoadingSkeleton />
      ) : rows.length === 0 ? (
        <EmptyState title="No students found" description="This class/section has no active students, or none match your search." />
      ) : (
        <Box sx={{ border: "1px solid #e4e4e7", borderRadius: 2, bgcolor: "#fff", overflow: "hidden" }}>
          <DataGrid
            autoHeight
            rows={rows}
            columns={columns}
            disableRowSelectionOnClick
            onRowClick={(params) => {
              // FIX: this used to push to /admin/fees/collect/:studentId, a
              // route that doesn't exist — every click 404'd. The actual
              // fee detail page lives at /admin/fees/students/:id and takes
              // the StudentFee document's own id, not the student's.
              if (!params.row.hasFee || !params.row.feeId) {
                toast.info("No fee assigned to this student yet — use Assign Fee first.");
                return;
              }
              router.push(`/admin/fees/students/${params.row.feeId}`);
            }}
            getRowHeight={() => 48}
            sx={{
              border: "none",
              cursor: "pointer",
              "& .MuiDataGrid-columnHeaders": { bgcolor: "#fafafa", borderBottom: "1px solid #e4e4e7" },
              "& .MuiDataGrid-cell": { borderBottom: "1px solid #f4f4f5" },
            }}
          />
        </Box>
      )}
    </Box>
  );
}
