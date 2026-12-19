"use client";

import { Fragment, useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  IconButton,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  Download,
  Print,
  School,
  Refresh,
  AutoAwesome,
  TableChart,
  FilterAlt,
  CheckCircle,
  Cancel,
  PendingActions,
  Groups,
} from "@mui/icons-material";

import jsPDF from "jspdf";
// npm install exceljs
import ExcelJS from "exceljs";

import PortalGuard from "@/components/PortalGuard";

import { useClasses } from "@/hooks/useClasses";
import { useAcademicSessions } from "@/hooks/useAcademicSessions";

import {
  useClassFinalResults,
  useGenerateSchoolFinalResult,
} from "@/hooks/useFinalResult";

/* =========================================================
   THEME — baaki ERP pages wali same theme
========================================================= */

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  divider: "#e5e7eb",
  zebra: "#fafafa",
  headerText: "#fff",
  muted: "#6b7280",
  disabledBg: "#b0b3b8",
  disabledText: "#e0e0e0",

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

function SummaryCard({ icon, label, value, color, bg }) {
  return (
    <Paper elevation={0} sx={{ ...CARD_SX, px: 1.25, py: 1 }}>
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
              color: THEME.muted,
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
              color: value === "--" ? THEME.muted : "#111",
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

export default function FinalResultDownloadPage() {
  // =====================================================
  // SCHOOL IDENTITY — shared by the on-screen/print header and Excel export
  // =====================================================

  const SCHOOL_NAME = "Smt Sheela Gautam Inter College";
  // =====================================================
  // STATE
  // =====================================================

  const [classId, setClassId] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingExcel, setIsDownloadingExcel] = useState(false);

  // =====================================================
  // CLASSES
  // =====================================================

  const { data: classes = [], isLoading: classesLoading } = useClasses();

  // =====================================================
  // FINAL RESULTS
  // =====================================================

  const {
    data: results = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useClassFinalResults({ classId, academicYear });

  // =====================================================
  // GENERATE FINAL RESULT
  // =====================================================

  const {
    mutate: generateSchoolFinalResult,
    isPending: isGenerating,
  } = useGenerateSchoolFinalResult();

  // =====================================================
  // SOURCE EXAMS (e.g. "Half Yearly", "Annual")
  // These become the sub-columns under every subject, in the
  // same order as they were configured to contribute to the
  // final result.
  // =====================================================

  const examColumns = useMemo(() => {
    const first = results.find(
      (item) =>
        Array.isArray(item.sourceExams) &&
        item.sourceExams.length > 0
    );

    return first?.sourceExams || [];
  }, [results]);

  // =====================================================
  // SUBJECT NAME HELPER
  // =====================================================

const getSubjectName = (subject) =>
  subject?.subjectName ||
  subject?.subjectDetails?.name ||
  (typeof subject?.subject === "object"
    ? subject.subject?.name || subject.subject?.subjectName
    : subject?.subject) ||
  "Subject";
  // =====================================================
  // EXAM NAME ABBREVIATION — the header columns are too narrow
  // for full exam names ("Half Yearly", "Annual"), so shorten
  // them to fixed 3-4 letter tags for both screen and print.
  // =====================================================

  const EXAM_NAME_ABBREVIATIONS = {
    "half yearly": "Half",
    "half-yearly": "Half",
    "halfyearly": "Half",
    annual: "Anu",
    "final exam": "Fin",
    final: "Fin",
    "unit test": "UT",
    quarterly: "Qtr",
    "pre-board": "PreB",
    preboard: "PreB",
    "term 1": "T1",
    "term 2": "T2",
  };

  const abbreviateExamName = (name) => {
    const key = String(name || "").trim().toLowerCase();
    if (EXAM_NAME_ABBREVIATIONS[key]) return EXAM_NAME_ABBREVIATIONS[key];
    return String(name || "").trim().slice(0, 4);
  };

  // =====================================================
  // SUBJECT COLUMNS — pivoted from exam-wise data.
  // Report-card format needs SUBJECT as the primary column
  // group (Hindi, English, Maths ...), with one sub-column per
  // exam (Half Yearly, Annual ...) plus a Total and % for that
  // subject — mirroring the uploaded Excel mark-sheet.
  //
  // ASSUMPTION: each result.examResults[i].subjects[j] carries
  // { subject, marksObtained, maxMarks } and result.examResults[i]
  // carries an examId matching sourceExams[i]._id. Subjects are
  // matched across exams by name. Adjust the matching key below
  // if your backend instead exposes a stable subjectId.
  // =====================================================

  const subjectColumns = useMemo(() => {
    const order = [];
    const byName = new Map();

    results.forEach((result) => {
      (result.examResults || []).forEach((examResult) => {
        (examResult.subjects || []).forEach((subject) => {
          const name = getSubjectName(subject);

          if (!byName.has(name)) {
            byName.set(name, { name, examMax: {} });
            order.push(name);
          }

          const entry = byName.get(name);

          if (entry.examMax[examResult.examId] == null) {
            entry.examMax[examResult.examId] =
              Number(subject.maxMarks) || 0;
          }
        });
      });
    });

    return order.map((name) => {
      const entry = byName.get(name);
      const totalMax = examColumns.reduce(
        (sum, exam) => sum + (entry.examMax[exam._id] || 0),
        0
      );
      return { ...entry, totalMax };
    });
  }, [results, examColumns]);

  // =====================================================
  // PER-STUDENT SUBJECT MARKS LOOKUP
  // Returns, for a given result + subject, the marks obtained
  // per exam plus the subject total/max/percentage.
  // =====================================================

  const getSubjectMarks = (result, subjectColumn) => {
    const perExam = examColumns.map((exam) => {
      const examResult = result.examResults?.find(
        (item) => String(item.examId) === String(exam._id)
      );

      const subject = examResult?.subjects?.find(
        (item) => getSubjectName(item) === subjectColumn.name
      );

      return {
        examId: exam._id,
        obtained: subject ? Number(subject.marksObtained) || 0 : null,
        max:
          subject && subject.maxMarks != null
            ? Number(subject.maxMarks) || 0
            : subjectColumn.examMax[exam._id] || 0,
      };
    });

    const obtainedTotal = perExam.reduce(
      (sum, item) => sum + (item.obtained ?? 0),
      0
    );

    const maxTotal =
      subjectColumn.totalMax ||
      perExam.reduce((sum, item) => sum + item.max, 0);

    const percentage = maxTotal > 0 ? (obtainedTotal / maxTotal) * 100 : 0;

    return { perExam, obtainedTotal, maxTotal, percentage };
  };

  // =====================================================
  // RANK — use backend-provided rank if present, otherwise
  // compute a dense rank client-side from percentage (ties
  // share the same rank, matching typical mark-sheet convention).
  // =====================================================

  const rankByResultKey = useMemo(() => {
    const keyOf = (r) => r._id || r.student?._id;

    const hasBackendRank = results.some((r) => r.rank != null);
    if (hasBackendRank) {
      const map = new Map();
      results.forEach((r) => map.set(keyOf(r), r.rank));
      return map;
    }

    const sorted = [...results].sort(
      (a, b) => (Number(b.percentage) || 0) - (Number(a.percentage) || 0)
    );

    const map = new Map();
    let rank = 0;
    let prevPercentage = null;
    let position = 0;

    sorted.forEach((r) => {
      position += 1;
      const pct = Number(r.percentage) || 0;
      if (pct !== prevPercentage) {
        rank = position;
        prevPercentage = pct;
      }
      map.set(keyOf(r), rank);
    });

    return map;
  }, [results]);

  // =====================================================
  // ACADEMIC YEARS — ab hardcoded list nahi, jo academic sessions
  // real mein bane hain unhi se aate hain; jo abhi ACTIVE hai wahi
  // default select hota hai (admin/exams page jaisa pattern).
  // =====================================================

  const { data: academicSessions = [] } = useAcademicSessions();

  const activeSession = academicSessions.find((s) => s.isActive);

  useEffect(() => {
    if (!academicYear && activeSession?.code) {
      setAcademicYear(activeSession.code);
    }
  }, [activeSession, academicYear]);

  // =====================================================
  // SELECTED CLASS
  // =====================================================

  const selectedClass = useMemo(() => {
    return classes.find((item) => String(item._id) === String(classId));
  }, [classes, classId]);

  // =====================================================
  // COMBINED EXAMS
  // =====================================================

  const combinedExamNames = useMemo(() => {
    const firstWithExams = results.find(
      (item) => Array.isArray(item.sourceExams) && item.sourceExams.length
    );

    if (!firstWithExams) return "";

    return firstWithExams.sourceExams
      .map((exam) => exam.examName)
      .filter(Boolean)
      .join(" + ");
  }, [results]);

  // =====================================================
  // GENERATE
  // =====================================================

  const handleGenerate = () => {
    if (!classId) return;
    if (!academicYear) return;

    generateSchoolFinalResult(
      { classId, academicYear },
      {
        onSuccess: () => {
          refetch();
        },
      }
    );
  };

  // =====================================================
  // BUILD MARK-SHEET FILE NAME — shared by PDF / Excel
  // =====================================================

  const buildFileName = (ext) =>
    `final-result-${selectedClass?.className || "class"}-${academicYear}.${ext}`;

  // =====================================================
  // DIRECT PDF DOWNLOAD — built natively with jsPDF-AutoTable (vector
  // text + lines), NOT a canvas screenshot. A screenshot-based PDF has to
  // rasterize the whole wide mark-sheet into one giant canvas, which hits
  // browser canvas size limits as soon as there are many subjects/exams
  // (that's what caused the earlier "wrong PNG signature" errors). AutoTable
  // has no such limit — however wide the table gets, it just keeps adding
  // page breaks, and can even auto-split columns across pages while
  // repeating the Sr/Name/Father columns on every continuation page (like
  // frozen columns in Excel). Text stays crisp and selectable too.
  // npm install jspdf-autotable
  // =====================================================

  const drawPdfReportHeader = (pdf, pageWidth) => {
    let y = 10;
    pdf.setTextColor(0, 0, 0);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(15);
    pdf.text(SCHOOL_NAME, pageWidth / 2, y, { align: "center" });

    y += 5.5;
    pdf.setFontSize(10.5);
    pdf.text("FINAL RESULT REPORT", pageWidth / 2, y, { align: "center" });

    y += 5;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.5);
    const classLine = `${selectedClass?.className || "Class"}   |   Academic Year: ${academicYear}`;
    pdf.text(classLine, pageWidth / 2, y, { align: "center" });

    if (combinedExamNames) {
      y += 4;
      pdf.setFontSize(7.5);
      pdf.text(`Examinations: ${combinedExamNames}`, pageWidth / 2, y, { align: "center" });
    }

    return y + 3;
  };

  const handleDownload = async () => {
    if (!results.length) return;

    setIsDownloadingPdf(true);

    try {
      const { default: autoTable } = await import("jspdf-autotable");

      const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const startY = drawPdfReportHeader(pdf, pageWidth);

      const blockWidth = examColumns.length + 1;

      // ---- Colors mirrored from the on-screen table
      const C = {
        headerGray: [243, 244, 246],
        subjectHeader: [237, 233, 254],
        examSubHeader: [245, 243, 255],
        trailHeader: [220, 252, 231],
        subjectTotalBody: [250, 245, 255],
        trailBody: [240, 253, 244],
        pass: [220, 252, 231],
        compartment: [254, 249, 195],
        fail: [254, 226, 226],
      };

      // ---- 3-row header, using colSpan/rowSpan just like the on-screen table
      const head = [
        [
          { content: "Sr.", rowSpan: 3, styles: { fillColor: C.headerGray, halign: "center" } },
          { content: "Student Name", rowSpan: 3, styles: { fillColor: C.headerGray, halign: "left" } },
          { content: "Father Name", rowSpan: 3, styles: { fillColor: C.headerGray, halign: "left" } },
          ...subjectColumns.map((subject) => ({
            content: subject.name,
            colSpan: blockWidth,
            styles: { fillColor: C.subjectHeader, halign: "center" },
          })),
          { content: "Total", rowSpan: 3, styles: { fillColor: C.trailHeader } },
          { content: "%", rowSpan: 3, styles: { fillColor: C.trailHeader } },
          { content: "Grade", rowSpan: 3, styles: { fillColor: C.trailHeader } },
          { content: "Status", rowSpan: 3, styles: { fillColor: C.trailHeader } },
        ],
        [
          ...subjectColumns.flatMap(() => [
            ...examColumns.map((exam) => ({
              content: abbreviateExamName(exam.examName),
              styles: { fillColor: C.examSubHeader, fontSize: 6.5 },
            })),
            { content: "Total", styles: { fillColor: C.subjectHeader, fontSize: 6.5 } },
          ]),
        ],
        [
          ...subjectColumns.flatMap((subject) => [
            ...examColumns.map((exam) => ({
              content: String(subject.examMax[exam._id] ?? ""),
              styles: { fillColor: C.examSubHeader, fontSize: 6, textColor: [110, 110, 110] },
            })),
            {
              content: String(subject.totalMax || ""),
              styles: { fillColor: C.subjectHeader, fontSize: 6, textColor: [110, 110, 110] },
            },
          ]),
        ],
      ];

      // ---- Body rows
      const body = results.map((result, index) => {
        const status = String(result.status || "").toUpperCase();
        const statusColor =
          status === "PASS"
            ? C.pass
            : status === "COMPARTMENT"
            ? C.compartment
            : status === "FAIL"
            ? C.fail
            : C.trailBody;

        const row = [
          index + 1,
          `${result.student?.name || "Student"}${
            result.student?.rollNumber ? ` (Roll: ${result.student.rollNumber})` : ""
          }`,
          result.fatherName || result.student?.fatherName || "—",
        ];

        subjectColumns.forEach((subject) => {
          const { perExam, obtainedTotal } = getSubjectMarks(result, subject);
          perExam.forEach((item) => row.push(item.obtained != null ? item.obtained : "—"));
          row.push({ content: obtainedTotal, styles: { fillColor: C.subjectTotalBody, fontStyle: "bold" } });
        });

        row.push(
          { content: `${result.totalObtained ?? 0}/${result.totalMax ?? 0}`, styles: { fillColor: C.trailBody, fontStyle: "bold" } },
          { content: `${Number(result.percentage || 0).toFixed(1)}%`, styles: { fillColor: C.trailBody, fontStyle: "bold" } },
          { content: result.overallGrade || "—", styles: { fillColor: C.trailBody, fontStyle: "bold" } },
          { content: status || "—", styles: { fillColor: statusColor, fontStyle: "bold" } }
        );

        return row;
      });

      autoTable(pdf, {
        head,
        body,
        startY,
        theme: "grid",
        styles: {
          font: "helvetica",
          fontSize: 6.5,
          cellPadding: 0.9,
          lineColor: [0, 0, 0],
          lineWidth: 0.1,
          valign: "middle",
          halign: "center",
          textColor: [0, 0, 0],
          overflow: "linebreak",
        },
        headStyles: { fontStyle: "bold", halign: "center" },
        columnStyles: {
          1: { halign: "left", cellWidth: 30 },
          2: { halign: "left", cellWidth: 24 },
        },
        // FIX ("how to download PDF of such a big table"): this is the key
        // option — instead of trying to cram every column onto one page (or
        // rasterizing it, which breaks on very wide tables), AutoTable
        // splits the columns themselves across as many pages as needed.
        horizontalPageBreak: true,
        horizontalPageBreakRepeat: [0, 1, 2], // repeat Sr / Name / Father columns on every continuation page
        margin: { top: startY, left: 6, right: 6, bottom: 8 },
        didDrawPage: (data) => {
          // Re-draw the school header on every new page (first page already
          // has it from startY; continuation pages start fresh at the top).
          if (data.pageNumber > 1) {
            drawPdfReportHeader(pdf, pageWidth);
          }
          const pageCount = pdf.internal.getNumberOfPages();
          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(7);
          pdf.setTextColor(120, 120, 120);
          pdf.text(
            `Page ${data.pageNumber} of ${pageCount}`,
            pageWidth - 6,
            pdf.internal.pageSize.getHeight() - 4,
            { align: "right" }
          );
        },
      });

      pdf.save(buildFileName("pdf"));
    } catch (err) {
      console.error("PDF generation failed:", err);
      alert("PDF banane mein dikkat aa gayi. Console check karein.");
    } finally {
      setIsDownloadingPdf(false);
    }
  };


  // =====================================================
  // EXCEL DOWNLOAD — mirrors the exact same subject/exam
  // pivoted mark-sheet layout shown on screen (3 header rows +
  // one data row per student), built with SheetJS (xlsx).
  // =====================================================

  // Colors mirrored 1:1 from the on-screen table's sx backgroundColors.
  const XLSX_COLOR = {
    headerGray: "FFF3F4F6",
    subjectHeader: "FFEDE9FE",
    examSubHeader: "FFF5F3FF",
    trailHeader: "FFDCFCE7",
    subjectTotalBody: "FFFAF5FF",
    trailBody: "FFF0FDF4",
    purpleBorder: "FF6B12B7",
    pass: "FFDCFCE7",
    compartment: "FFFEF9C3",
    fail: "FFFEE2E2",
  };

  const handleDownloadExcel = async () => {
    if (!results.length) return;

    setIsDownloadingExcel(true);

    try {
      const workbook = new ExcelJS.Workbook();
      const ws = workbook.addWorksheet("Final Result");

      const FIXED_COLS = ["Sr.", "Student Name", "Father Name"];
      const TRAIL_COLS = ["Total", "%", "Grade", "Status"];
      const fixedColCount = FIXED_COLS.length;
      const blockWidth = examColumns.length + 1;
      const totalCols =
        fixedColCount + subjectColumns.length * blockWidth + TRAIL_COLS.length;

      const subjectColsEnd = fixedColCount + subjectColumns.length * blockWidth; // exclusive, 0-indexed
      ws.columns = Array.from({ length: totalCols }, (_, c) => {
        if (c === 0) return { width: 6 };
        if (c === 1) return { width: 17 };
        if (c === 2) return { width: 15 };
        if (c < subjectColsEnd) return { width: 5 }; // Half/Anu/Total per subject — kept narrow
        return { width: 7 }; // Total / % / Grade / Status
      });

      // ---- School / report info block — mirrors the print header exactly
      const infoLines = [
        { text: SCHOOL_NAME, bold: true, size: 16 },
        { text: "FINAL RESULT REPORT", bold: true, size: 12 },
        {
          text: `${selectedClass?.className || "Class"}   |   Academic Year: ${academicYear}`,
          bold: true,
          size: 10,
        },
        combinedExamNames ? { text: `Examinations: ${combinedExamNames}`, size: 9 } : null,
      ].filter(Boolean);

      infoLines.forEach((line) => {
        const infoRow = ws.addRow([line.text]);
        infoRow.height = line.size >= 14 ? 26 : 18;
        const cell = infoRow.getCell(1);
        cell.font = { bold: !!line.bold, size: line.size, color: { argb: "FF1A1A1A" } };
        cell.alignment = { vertical: "middle", horizontal: "center" };
        ws.mergeCells(infoRow.number, 1, infoRow.number, totalCols);
      });

      // Blank spacer row before the table
      const spacerRow = ws.addRow([]);
      spacerRow.height = 6;

      const thinBorder = { style: "thin", color: { argb: "FFBBBBBB" } };
      const purpleBorder = { style: "medium", color: { argb: XLSX_COLOR.purpleBorder } };

      const styleCell = (row, col, value, opts = {}) => {
        const cell = row.getCell(col);
        cell.value = value;
        cell.alignment = {
          vertical: "middle",
          horizontal: opts.align || "center",
          wrapText: !!opts.wrap,
        };
        cell.font = {
          bold: !!opts.bold,
          size: opts.fontSize || 10,
          color: { argb: opts.fontColor || "FF000000" },
        };
        if (opts.fill) {
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: opts.fill } };
        }
        cell.border = {
          top: thinBorder,
          bottom: thinBorder,
          left: opts.leftBorder || thinBorder,
          right: thinBorder,
        };
        return cell;
      };

      // ---- Header row 1 — Sr / Name / Father + one merged cell per subject
      const row1 = ws.addRow([]);
      row1.height = 22;
      styleCell(row1, 1, "Sr.", { bold: true, fill: XLSX_COLOR.headerGray });
      styleCell(row1, 2, "Student Name", { bold: true, fill: XLSX_COLOR.headerGray, align: "left" });
      styleCell(row1, 3, "Father Name", { bold: true, fill: XLSX_COLOR.headerGray, align: "left" });

      let colCursor = fixedColCount + 1;
      subjectColumns.forEach((subject) => {
        styleCell(row1, colCursor, subject.name, {
          bold: true,
          fill: XLSX_COLOR.subjectHeader,
          leftBorder: purpleBorder,
        });
        ws.mergeCells(row1.number, colCursor, row1.number, colCursor + blockWidth - 1);
        colCursor += blockWidth;
      });

      TRAIL_COLS.forEach((label) => {
        styleCell(row1, colCursor, label, { bold: true, fill: XLSX_COLOR.trailHeader });
        colCursor += 1;
      });

      // ---- Header row 2 — exam abbreviations + "Total" per subject
      const row2 = ws.addRow([]);
      row2.height = 18;
      colCursor = fixedColCount + 1;
      subjectColumns.forEach(() => {
        examColumns.forEach((exam, i) => {
          styleCell(row2, colCursor, abbreviateExamName(exam.examName), {
            bold: true,
            fill: XLSX_COLOR.examSubHeader,
            fontSize: 9,
            leftBorder: i === 0 ? purpleBorder : thinBorder,
          });
          colCursor += 1;
        });
        styleCell(row2, colCursor, "Total", {
          bold: true,
          fill: XLSX_COLOR.subjectHeader,
          fontSize: 9,
        });
        colCursor += 1;
      });

      // ---- Header row 3 — max marks per exam + subject total max
      const row3 = ws.addRow([]);
      row3.height = 18;
      colCursor = fixedColCount + 1;
      subjectColumns.forEach((subject) => {
        examColumns.forEach((exam, i) => {
          styleCell(row3, colCursor, subject.examMax[exam._id] ?? "", {
            fill: XLSX_COLOR.examSubHeader,
            fontSize: 9,
            fontColor: "FF666666",
            leftBorder: i === 0 ? purpleBorder : thinBorder,
          });
          colCursor += 1;
        });
        styleCell(row3, colCursor, subject.totalMax || "", {
          bold: true,
          fill: XLSX_COLOR.subjectHeader,
          fontSize: 9,
          fontColor: "FF666666",
        });
        colCursor += 1;
      });

      // ---- Vertical merges for fixed + trailing columns across the 3 header rows
      for (let c = 1; c <= fixedColCount; c++) ws.mergeCells(row1.number, c, row3.number, c);
      const trailStart = fixedColCount + subjectColumns.length * blockWidth + 1;
      for (let i = 0; i < TRAIL_COLS.length; i++) {
        ws.mergeCells(row1.number, trailStart + i, row3.number, trailStart + i);
      }

      ws.views = [{ state: "frozen", ySplit: row3.number }];

      // ---- Data rows
      results.forEach((result, index) => {
        const status = String(result.status || "").toUpperCase();
        const row = ws.addRow([]);

        styleCell(row, 1, index + 1);
        styleCell(
          row,
          2,
          `${result.student?.name || "Student"}${
            result.student?.rollNumber ? ` (Roll: ${result.student.rollNumber})` : ""
          }`,
          { bold: true, align: "left", wrap: true }
        );
        styleCell(row, 3, result.fatherName || result.student?.fatherName || "—", {
          align: "left",
          wrap: true,
        });

        let c = fixedColCount + 1;
        subjectColumns.forEach((subject) => {
          const { perExam, obtainedTotal } = getSubjectMarks(result, subject);
          perExam.forEach((item, i) => {
            styleCell(row, c, item.obtained != null ? item.obtained : "—", {
              leftBorder: i === 0 ? purpleBorder : thinBorder,
            });
            c += 1;
          });
          styleCell(row, c, obtainedTotal, { bold: true, fill: XLSX_COLOR.subjectTotalBody });
          c += 1;
        });

        styleCell(row, c, `${result.totalObtained ?? 0}/${result.totalMax ?? 0}`, {
          bold: true,
          fill: XLSX_COLOR.trailBody,
        });
        c += 1;
        styleCell(row, c, `${Number(result.percentage || 0).toFixed(1)}%`, {
          bold: true,
          fill: XLSX_COLOR.trailBody,
        });
        c += 1;
        styleCell(row, c, result.overallGrade || "—", { bold: true, fill: XLSX_COLOR.trailBody });
        c += 1;

        const statusFill =
          status === "PASS"
            ? XLSX_COLOR.pass
            : status === "COMPARTMENT"
            ? XLSX_COLOR.compartment
            : status === "FAIL"
            ? XLSX_COLOR.fail
            : XLSX_COLOR.trailBody;
        styleCell(row, c, status || "—", { bold: true, fill: statusFill });
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = buildFileName("xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Excel generation failed:", err);
      alert("Excel banane mein dikkat aa gayi. Console check karein.");
    } finally {
      setIsDownloadingExcel(false);
    }
  };

  // =====================================================
  // ACTUAL PRINT (printer dialog — kept separate from download)
  // =====================================================

  const handlePrint = () => {
    window.print();
  };

  // =====================================================
  // REFRESH
  // =====================================================

  const handleRefresh = () => {
    if (!classId || !academicYear) return;
    refetch();
  };

  // =====================================================
  // CLASS CHANGE
  // =====================================================

  const handleClassChange = (event) => {
    setClassId(event.target.value);
  };

  // =====================================================
  // ACADEMIC YEAR CHANGE
  // =====================================================

  const handleAcademicYearChange = (event) => {
    setAcademicYear(event.target.value);
  };

  // =====================================================
  // SUMMARY COUNTS
  // =====================================================

  const passCount = results.filter((item) => item.status === "PASS").length;
  const failCount = results.filter((item) => item.status === "FAIL").length;
  const compartmentCount = results.filter(
    (item) => item.status === "COMPARTMENT"
  ).length;

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <PortalGuard>
      <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
        {/* =================================================
            SUMMARY — sabse upar
        ================================================= */}

        <Box
          className="no-print"
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              md: "repeat(4, minmax(0, 1fr))",
            },
            gap: 1,
            mb: 1.25,
          }}
        >
          <SummaryCard
            icon={<Groups />}
            label="Students"
            value={results.length ? results.length : "--"}
            color={THEME.info}
            bg={THEME.infoSoft}
          />

          <SummaryCard
            icon={<CheckCircle />}
            label="Passed"
            value={results.length ? passCount : "--"}
            color={THEME.success}
            bg={THEME.successSoft}
          />

          <SummaryCard
            icon={<PendingActions />}
            label="Compartment"
            value={results.length ? compartmentCount : "--"}
            color={THEME.warning}
            bg={THEME.warningSoft}
          />

          <SummaryCard
            icon={<Cancel />}
            label="Failed"
            value={results.length ? failCount : "--"}
            color={THEME.danger}
            bg={THEME.dangerSoft}
          />
        </Box>

        {/* =================================================
            CONTROL BOX — actions + filters
        ================================================= */}

        <Paper elevation={0} className="no-print" sx={{ ...CARD_SX, mb: 1.5 }}>
          {/* ROW 1 — actions */}
          <Stack
            direction="row"
            justifyContent="flex-end"
            alignItems="center"
            spacing={0.75}
            flexWrap="wrap"
            rowGap={0.75}
            sx={{
              px: 2,
              py: 1,
              borderBottom: "1px solid",
              borderColor: THEME.divider,
              bgcolor: "#fcfcfd",
            }}
          >
            <Button
              size="small"
              variant="outlined"
              color="inherit"
              onClick={handlePrint}
              disabled={!results.length}
              sx={{
                ...BTN_SX,
                minWidth: 96,
                color: THEME.muted,
                borderColor: THEME.divider,
                bgcolor: "#fff",
                "&:hover": {
                  borderColor: THEME.primary,
                  backgroundColor: THEME.primarySoft,
                  color: THEME.primary,
                },
                "&.Mui-disabled": {
                  borderColor: THEME.divider,
                  color: THEME.disabledBg,
                  bgcolor: "#fff",
                },
              }}
            >
              <Print sx={ICON_SX} />
              Print
            </Button>

            <Button
              size="small"
              variant="outlined"
              color="inherit"
              onClick={handleDownloadExcel}
              disabled={isDownloadingExcel || !results.length}
              sx={{
                ...BTN_SX,
                minWidth: 136,
                color: THEME.success,
                borderColor: "#a9ddc9",
                bgcolor: THEME.successSoft,
                "&:hover": {
                  borderColor: THEME.success,
                  backgroundColor: "#d2eee4",
                  color: THEME.success,
                },
                "&.Mui-disabled": {
                  borderColor: THEME.divider,
                  color: THEME.disabledBg,
                  bgcolor: "#fff",
                },
              }}
            >
              {isDownloadingExcel ? (
                <CircularProgress size={14} sx={{ color: THEME.success, mr: 0.75 }} />
              ) : (
                <TableChart sx={ICON_SX} />
              )}
              {isDownloadingExcel ? "Preparing..." : "Export Excel"}
            </Button>

            <Button
              size="small"
              variant="outlined"
              color="inherit"
              onClick={handleDownload}
              disabled={isDownloadingPdf || !results.length}
              sx={{
                ...BTN_SX,
                minWidth: 124,
                color: THEME.warning,
                borderColor: "#f0d9a8",
                bgcolor: THEME.warningSoft,
                "&:hover": {
                  borderColor: THEME.warning,
                  backgroundColor: "#f5e2bf",
                  color: THEME.warning,
                },
                "&.Mui-disabled": {
                  borderColor: THEME.divider,
                  color: THEME.disabledBg,
                  bgcolor: "#fff",
                },
              }}
            >
              {isDownloadingPdf ? (
                <CircularProgress size={14} sx={{ color: THEME.warning, mr: 0.75 }} />
              ) : (
                <Download sx={ICON_SX} />
              )}
              {isDownloadingPdf ? "Preparing..." : "Export PDF"}
            </Button>

            <Button
              size="small"
              variant="contained"
              color="inherit"
              onClick={handleGenerate}
              disabled={!classId || !academicYear || isGenerating}
              sx={{
                ...BTN_SX,
                minWidth: 150,
                background: `${THEME.primary} !important`,
                color: "#fff",
                "&:hover": { background: `${THEME.primary} !important` },
                "&.Mui-disabled": {
                  background: `${THEME.disabledBg} !important`,
                  color: THEME.disabledText,
                },
              }}
            >
              {isGenerating ? (
                <CircularProgress size={14} color="inherit" sx={{ mr: 0.75 }} />
              ) : (
                <AutoAwesome sx={ICON_SX} />
              )}
              {isGenerating ? "Generating..." : "Generate Result"}
            </Button>
          </Stack>

          {/* ROW 2 — title + filters */}
          <Stack
            direction={{ xs: "column", md: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "stretch", md: "center" }}
            spacing={1}
            sx={{ px: 2, py: 1.25, bgcolor: "#fff" }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography
                noWrap
                sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}
              >
                Final Result Download
              </Typography>

              <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.25 }}>
                <Typography noWrap sx={{ fontSize: "11.5px", color: THEME.muted }}>
                  {classId
                    ? selectedClass?.className || "Selected class"
                    : "No class selected"}
                </Typography>

                {academicYear && (
                  <>
                    <Dot />
                    <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                      {academicYear}
                    </Typography>
                  </>
                )}

                {combinedExamNames && (
                  <>
                    <Dot />
                    <Typography noWrap sx={{ fontSize: "11.5px", color: THEME.muted }}>
                      {combinedExamNames}
                    </Typography>
                  </>
                )}

                {isFetching && !isLoading && (
                  <>
                    <Dot />
                    <Typography sx={{ fontSize: "11.5px", color: THEME.primary }}>
                      refreshing
                    </Typography>
                  </>
                )}
              </Stack>
            </Box>

            {/* FILTERS */}
            <Stack
              direction={{ xs: "column", sm: "row" }}
              alignItems={{ xs: "stretch", sm: "center" }}
              spacing={0.75}
              sx={{ flexShrink: 0 }}
            >
              <FilterAlt
                sx={{
                  fontSize: "16px",
                  color: THEME.muted,
                  display: { xs: "none", sm: "block" },
                }}
              />

              <Select
                displayEmpty
                size="small"
                value={classId}
                onChange={handleClassChange}
                disabled={classesLoading}
                sx={{ ...selectSx, width: { xs: "100%", sm: 160 }, flexShrink: 0 }}
              >
                <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                  {classesLoading ? "Loading classes..." : "Select class"}
                </MenuItem>

                {classes.map((item) => (
                  <MenuItem key={item._id} value={item._id} sx={{ fontSize: "13px" }}>
                    {item.className}
                    {item.section ? ` - ${item.section}` : ""}
                  </MenuItem>
                ))}
              </Select>

              <Select
                displayEmpty
                size="small"
                value={academicYear}
                onChange={handleAcademicYearChange}
                sx={{ ...selectSx, width: { xs: "100%", sm: 170 }, flexShrink: 0 }}
              >
                <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                  Select academic year
                </MenuItem>

                {academicSessions.map((session) => (
                  <MenuItem key={session._id} value={session.code} sx={{ fontSize: "13px" }}>
                    {session.displayName || session.code}
                    {session.isActive ? " (Active)" : ""}
                  </MenuItem>
                ))}
              </Select>

              <Tooltip title="Refresh">
                <span>
                  <IconButton
                    onClick={handleRefresh}
                    disabled={!classId || !academicYear || isFetching}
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
                      "&.Mui-disabled": {
                        borderColor: THEME.divider,
                        color: THEME.disabledBg,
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
            </Stack>
          </Stack>

          {/* STATES — isi box ke andar */}

          {isError && !isLoading && (
            <Box sx={{ p: 2, borderTop: "1px solid", borderColor: THEME.divider }}>
              <Alert severity="error" sx={{ borderRadius: "6px", fontSize: "12.5px" }}>
                {error?.response?.data?.message ||
                  error?.message ||
                  "Failed to load final results"}
              </Alert>
            </Box>
          )}

          {(!classId || !academicYear) && (
            <Box sx={{ borderTop: "1px solid", borderColor: THEME.divider }}>
              <StatePanel
                icon={<School />}
                title="Select class & academic year"
                description="Select both options above to view and download the final result sheet."
              />
            </Box>
          )}

          {isLoading && (
            <Stack
              alignItems="center"
              sx={{ py: 6, borderTop: "1px solid", borderColor: THEME.divider }}
            >
              <CircularProgress size={26} sx={{ color: THEME.primary }} />
            </Stack>
          )}

          {!isLoading && !isError && classId && academicYear && results.length === 0 && (
            <Box sx={{ borderTop: "1px solid", borderColor: THEME.divider }}>
              <StatePanel
                icon={<AutoAwesome />}
                title="No final results found"
                description={`Nothing generated for ${
                  selectedClass?.className || "this class"
                } in ${academicYear}. Click Generate Result — the system combines every exam configured to contribute to the final result.`}
              />
            </Box>
          )}
        </Paper>

        {/* =================================================
            RESULT — subject-wise mark-sheet layout
        ================================================= */}

        {!isLoading && results.length > 0 && (
          <Box
            id="final-result-print"
            sx={{
              mb: 2,
              backgroundColor: "#fff",
              p: { xs: 2, md: 3 },
              border: "1px solid",
              borderColor: THEME.divider,
              borderRadius: "8px",
            }}
          >
            {/* =================================================
                REPORT HEADER
            ================================================= */}

            <Box textAlign="center" mb={2}>
              <Typography
                sx={{ fontSize: { xs: "18px", md: "22px" }, fontWeight: 600, color: "#111" }}
              >
                {SCHOOL_NAME}
              </Typography>

              <Typography
                sx={{
                  mt: 0.5,
                  fontSize: "13px",
                  fontWeight: 600,
                  letterSpacing: "0.6px",
                  color: THEME.primary,
                }}
              >
                FINAL RESULT REPORT
              </Typography>

              <Typography sx={{ mt: 0.75, fontSize: "12.5px", color: THEME.muted }}>
                {selectedClass?.className || "Class"} · Academic Year {academicYear}
                {combinedExamNames ? ` · ${combinedExamNames}` : ""}
              </Typography>
            </Box>

            <Divider sx={{ mb: 2, borderColor: THEME.divider }} />

            {/* =================================================
                MARK-SHEET TABLE — Sr.No / Name / Father, then one
                column-group per SUBJECT (Half Yearly, Annual, Total,
                %), then Grand Total, Percentage, Grade, Status, Rank.
            ================================================= */}

            <TableContainer
              sx={{
                overflowX: "auto",
                "& table": { borderCollapse: "collapse" },
                // Dense sizing applied to every cell in this table so the
                // whole mark-sheet takes up as little width as possible —
                // makes it much easier to fit on a printed A4 landscape page.
                "& .MuiTableCell-root": {
                  padding: "1px 2px",
                  fontSize: "0.6rem",
                  lineHeight: 1.05,
                },
              }}
            >
              <Table sx={{ minWidth: "auto", tableLayout: "fixed" }} size="small">
                <TableHead>
                  {/* =========================
                      ROW 1 — SUBJECT NAME
                      e.g. "Hindi" spanning its Half Yearly / Annual /
                      Total / % sub-columns — matches the report card.
                  ========================= */}

                  <TableRow>
                    <TableCell
                      rowSpan={3}
                      align="center"
                      sx={{ fontWeight: 800, width: 18, backgroundColor: "#f1f2f4" }}
                    >
                      Sr.
                    </TableCell>

                    <TableCell
                      rowSpan={3}
                      sx={{ fontWeight: 800, width: 50, backgroundColor: "#f1f2f4" }}
                    >
                      Student Name
                    </TableCell>

                    <TableCell
                      rowSpan={3}
                      sx={{ fontWeight: 800, width: 66, backgroundColor: "#f1f2f4" }}
                    >
                      Father Name
                    </TableCell>

                    {subjectColumns.map((subject) => (
                      <TableCell
                        key={subject.name}
                        align="center"
                        colSpan={examColumns.length + 1}
                        sx={{
                          fontWeight: 800,
                          backgroundColor: "#ece3f7",
                          borderLeft: "2px solid #6B12B7",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {subject.name}
                      </TableCell>
                    ))}

                    <TableCell
                      rowSpan={3}
                      align="center"
                      sx={{ fontWeight: 800, width: 36, backgroundColor: "#e1f5ee" }}
                    >
                      Total
                    </TableCell>

                    <TableCell
                      rowSpan={3}
                      align="center"
                      sx={{ fontWeight: 800, width: 28, backgroundColor: "#e1f5ee" }}
                    >
                      %
                    </TableCell>

                    <TableCell
                      rowSpan={3}
                      align="center"
                      sx={{ fontWeight: 800, width: 26, backgroundColor: "#e1f5ee" }}
                    >
                      Grade
                    </TableCell>

                    <TableCell
                      rowSpan={3}
                      align="center"
                      sx={{ fontWeight: 800, width: 38, backgroundColor: "#e1f5ee" }}
                    >
                      Status
                    </TableCell>
                  </TableRow>

                  {/* =========================
                      ROW 2 — Half Yearly / Annual / Total / % LABELS
                  ========================= */}

                  <TableRow>
                    {subjectColumns.map((subject) => (
                      <Fragment key={`labels-${subject.name}`}>
                        {examColumns.map((exam) => (
                          <TableCell
                            key={`${subject.name}-${exam._id}-label`}
                            align="center"
                            sx={{
                              fontWeight: 700,
                              backgroundColor: "#f6f1fc",
                              width: 12,
                              whiteSpace: "nowrap",
                              fontSize: "0.5rem",
                            }}
                          >
                            {abbreviateExamName(exam.examName)}
                          </TableCell>
                        ))}

                        <TableCell
                          key={`${subject.name}-total-label`}
                          align="center"
                          sx={{ fontWeight: 700, backgroundColor: "#ece3f7", width: 20, fontSize: "0.5rem" }}
                        >
                          Total
                        </TableCell>
                      </Fragment>
                    ))}
                  </TableRow>

                  {/* =========================
                      ROW 3 — MAX MARKS (e.g. 100 / 100 / 200)
                  ========================= */}

                  <TableRow>
                    {subjectColumns.map((subject) => (
                      <Fragment key={`max-${subject.name}`}>
                        {examColumns.map((exam) => (
                          <TableCell
                            key={`${subject.name}-${exam._id}-max`}
                            align="center"
                            sx={{
                              fontWeight: 600,
                              backgroundColor: "#f6f1fc",
                              width: 12,
                              color: "text.secondary",
                              fontSize: "0.5rem",
                            }}
                          >
                            {subject.examMax[exam._id] ?? ""}
                          </TableCell>
                        ))}

                        <TableCell
                          key={`${subject.name}-total-max`}
                          align="center"
                          sx={{
                            fontWeight: 700,
                            backgroundColor: "#ece3f7",
                            width: 20,
                            fontSize: "0.5rem",
                            color: "text.secondary",
                          }}
                        >
                          {subject.totalMax || ""}
                        </TableCell>
                      </Fragment>
                    ))}
                  </TableRow>
                </TableHead>

                {/* =================================================
                    TABLE BODY
                ================================================= */}

                <TableBody>
                  {results.map((result, index) => {
                    const status = String(result.status || "").toUpperCase();
                    const resultKey = result._id || result.student?._id || index;

                    return (
                      <TableRow key={resultKey} sx={{ pageBreakInside: "avoid" }}>
                        <TableCell align="center">{index + 1}</TableCell>

                        <TableCell sx={{ whiteSpace: "normal" }}>
                          <Box component="div" sx={{ fontSize: "0.62rem", fontWeight: 700 }}>
                            {result.student?.name || "Student"}
                          </Box>

                          {result.student?.rollNumber && (
                            <Box component="div" sx={{ fontSize: "0.54rem", color: "text.secondary" }}>
                              Roll: {result.student.rollNumber}
                            </Box>
                          )}
                        </TableCell>

                        <TableCell sx={{ whiteSpace: "normal", fontSize: "0.6rem" }}>
                          {result.fatherName || result.student?.fatherName || "—"}
                        </TableCell>

                        {subjectColumns.map((subject) => {
                          const { perExam, obtainedTotal } = getSubjectMarks(result, subject);

                          return (
                            <Fragment key={`${resultKey}-${subject.name}`}>
                              {perExam.map((item) => (
                                <TableCell
                                  key={`${resultKey}-${subject.name}-${item.examId}`}
                                  align="center"
                                  sx={{ borderLeft: "1px solid #eee", width: 12, fontSize: "0.55rem" }}
                                >
                                  {item.obtained != null ? item.obtained : "—"}
                                </TableCell>
                              ))}

                              <TableCell
                                key={`${resultKey}-${subject.name}-total`}
                                align="center"
                                sx={{ fontWeight: 700, backgroundColor: "#f8f4fd", width: 20, fontSize: "0.55rem" }}
                              >
                                {obtainedTotal}
                              </TableCell>
                            </Fragment>
                          );
                        })}

                        <TableCell align="center" sx={{ backgroundColor: "#eef7f3", fontWeight: 800 }}>
                          {result.totalObtained ?? 0}/{result.totalMax ?? 0}
                        </TableCell>

                        <TableCell align="center" sx={{ backgroundColor: "#eef7f3", fontWeight: 800 }}>
                          {Number(result.percentage || 0).toFixed(1)}%
                        </TableCell>

                        <TableCell align="center" sx={{ backgroundColor: "#eef7f3", fontWeight: 800 }}>
                          {result.overallGrade || "—"}
                        </TableCell>

                        <TableCell
                          align="center"
                          sx={{
                            backgroundColor:
                              status === "PASS"
                                ? "#dcfce7"
                                : status === "COMPARTMENT"
                                ? "#fef9c3"
                                : status === "FAIL"
                                ? "#fee2e2"
                                : "#f0fdf4",
                            fontWeight: 800,
                          }}
                        >
                          {status || "—"}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>

            {/* =================================================
                REPORT FOOTER
            ================================================= */}

            <Divider sx={{ mt: 2, mb: 1.25, borderColor: THEME.divider }} />

            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              spacing={0.5}
            >
              <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                Total students: <b>{results.length}</b>
              </Typography>

              <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                Passed: <b>{passCount}</b>
              </Typography>

              <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                Compartment: <b>{compartmentCount}</b>
              </Typography>

              <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                Failed: <b>{failCount}</b>
              </Typography>

              <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                Generated on: <b>{new Date().toLocaleDateString("en-IN")}</b>
              </Typography>
            </Stack>
          </Box>
        )}

        <style jsx global>{`
          @media print {
            body {
              background: white !important;
              margin: 0 !important;
            }

            /* Hide EVERYTHING on the page by default — this covers
               sidebars/navbars/headers coming from parent layouts
               that this component has no direct control over. */
            body * {
              visibility: hidden !important;
            }

            /* ...then reveal only the report card and everything
               inside it — this is exactly what's on screen, nothing
               added or removed, so print always matches the UI. */
            #final-result-print,
            #final-result-print * {
              visibility: visible !important;
            }

            /* Pull the report out of the page flow so it isn't
               pushed aside by the (now invisible, but still
               occupying no space thanks to display:none below on
               its siblings) sidebar/layout wrappers. */
            #final-result-print {
              position: absolute !important;
              top: 0 !important;
              left: 0 !important;
              width: 100% !important;
              margin: 0 !important;
              padding: 6px !important;
              box-shadow: none !important;
              border-radius: 0 !important;
            }

            /* Explicitly-marked non-print elements (e.g. summary
               chips inside the report) stay fully removed, not just
               invisible, so they don't leave blank gaps. */
            .no-print {
              display: none !important;
            }

            @page {
              size: A4 landscape;
              margin: 6mm;
            }

            table {
              width: 100% !important;
              border-collapse: collapse !important;
              table-layout: fixed !important;
            }

            /* Columns as small/tight as possible while printing —
               shrink padding + font further than the on-screen size. */
            th,
            td {
              border: 1px solid #000 !important;
              padding: 0.5px 1.5px !important;
              color: #000 !important;
              font-size: 5.5px !important;
              line-height: 1 !important;
              overflow: visible !important;
            }

            /* Name / Father columns need to wrap instead of being
               cut off with an ellipsis — that's what caused text to
               go missing in print compared to what's visible on screen. */
            #final-result-print td:nth-child(2),
            #final-result-print td:nth-child(3),
            #final-result-print th:nth-child(2),
            #final-result-print th:nth-child(3) {
              white-space: normal !important;
              word-break: break-word !important;
            }

            /* All other (numeric/short) cells stay single-line. */
            #final-result-print td:not(:nth-child(2)):not(:nth-child(3)),
            #final-result-print th:not(:nth-child(2)):not(:nth-child(3)) {
              white-space: nowrap !important;
            }

            .MuiChip-root {
              border: none !important;
            }
          }
        `}</style>
      </Box>
    </PortalGuard>
  );
}