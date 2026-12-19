"use client";

import { useEffect, useState } from "react";
import * as XLSX from "xlsx";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

import {
  CloudUpload,
  DoneAll,
  Download,
  ErrorOutline,
} from "@mui/icons-material";

import { toast } from "react-toastify";

import {
  useDownloadResultTemplate,
  useBulkEnterResults,
} from "@/hooks/useResult";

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
  danger: "#a32d2d",
  dangerSoft: "#fcebeb",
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
  py: 0.75,
  px: 1.5,
};

/* =========================================================
   HELPERS
========================================================= */

const getComponents = (subject) => {
  if (Array.isArray(subject?.components) && subject.components.length > 0) {
    return subject.components;
  }

  return [
    {
      name: "Marks",
      maxMarks: Number(subject?.maxMarks || 0),
      passingMarks: Number(subject?.passingMarks || 0),
    },
  ];
};

const getSubjectMaxMarks = (subject) => {
  const components = getComponents(subject);

  return components.reduce(
    (total, component) => total + Number(component?.maxMarks || 0),
    0,
  );
};

const normalizeHeader = (value) => {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
};

/* =========================================================
   STRICT MARK PARSER
========================================================= */

const parseMarkValue = (value) => {
  /*
    EMPTY CELL

    Excel blank:
    undefined
    null
    ""

    IMPORTANT:
    Blank is NOT zero.
  */

  if (value === undefined || value === null || String(value).trim() === "") {
    return {
      value: "",
      valid: true,
      empty: true,
    };
  }

  const stringValue = String(value).trim();

  /*
    Allowed:

    0
    10
    10.5
    0.5

    Rejected:

    abc
    10abc
    10/20
    -5
  */

  if (!/^\d+(\.\d+)?$/.test(stringValue)) {
    return {
      value,
      valid: false,
      empty: false,
    };
  }

  const number = Number(stringValue);

  if (!Number.isFinite(number)) {
    return {
      value,
      valid: false,
      empty: false,
    };
  }

  return {
    value: number,
    valid: true,
    empty: false,
  };
};

/* =========================================================
   CLAMP
========================================================= */

const clampMarks = (value, maxMarks) => {
  const number = Number(value);
  const max = Number(maxMarks);

  if (!Number.isFinite(number)) {
    return 0;
  }

  if (!Number.isFinite(max)) {
    return number;
  }

  return Math.min(Math.max(number, 0), max);
};

/* =========================================================
   FIND EXCEL COLUMN
========================================================= */

// "math" ko "maths" se match hone se rokta hai — boundary ke baad
// separator ya bracket hi allowed hai.
const startsWithField = (key, prefix) => {
  if (!key.startsWith(prefix)) {
    return false;
  }

  const rest = key.slice(prefix.length);

  return rest === "" || /^[\s(\-/:_]/.test(rest);
};

const findColumnValue = (row, subjectName, componentName) => {
  const keys = Object.keys(row);

  const subject = normalizeHeader(subjectName);

  const component = normalizeHeader(componentName);

  /*
    SIMPLE SUBJECT
  */

  if (component === "marks") {
    const simpleKey = keys.find((key) => {
      const normalizedKey = normalizeHeader(key);

      return (
        normalizedKey === subject ||
        normalizedKey.startsWith(`${subject} (`) ||
        normalizedKey === `${subject} marks` ||
        normalizedKey === `${subject} - marks`
      );
    });

    if (simpleKey) {
      return row[simpleKey];
    }
  }

  /*
    COMPONENT SUBJECT
  */

  const candidates = [
    `${subject} - ${component}`,
    `${subject}__${component}`,
    `${subject} ${component}`,
    `${subject}-${component}`,
    `${subject}:${component}`,
    `${subject} / ${component}`,
    `${subject} (${component})`,
  ];

  for (const key of keys) {
    const normalizedKey = normalizeHeader(key);

    if (
      candidates.some(
        (candidate) =>
          normalizedKey === candidate ||
          normalizedKey.startsWith(`${candidate} (`) ||
          startsWithField(normalizedKey, candidate),
      )
    ) {
      return row[key];
    }
  }

  /*
    FALLBACK SEARCH
  */

  const found = keys.find((key) => {
    const normalizedKey = normalizeHeader(key);

    return normalizedKey.includes(subject) && normalizedKey.includes(component);
  });

  return found ? row[found] : "";
};

/* =========================================================
   STATUS
========================================================= */

const getStudentSubjectStatus = (row, subjectName) => {
  const subjectStatusKey = Object.keys(row).find(
    (key) => normalizeHeader(key) === normalizeHeader(`${subjectName} Status`),
  );

  if (!subjectStatusKey) {
    return "PRESENT";
  }

  const status = String(row[subjectStatusKey] ?? "")
    .trim()
    .toUpperCase();

  return status === "ABSENT" ? "ABSENT" : "PRESENT";
};

/* =========================================================
   PARSE EXCEL
========================================================= */

function parseResultExcel(file, subjects) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target.result);

        const workbook = XLSX.read(data, {
          type: "array",
          cellDates: false,
          sheetStubs: true,
        });

        if (!workbook.SheetNames.length) {
          throw new Error("No worksheet found in the Excel file.");
        }

        const sheet = workbook.Sheets[workbook.SheetNames[0]];

        /*
            IMPORTANT

            defval: ""
            keeps empty Excel cells as
            empty strings instead of
            dropping them.
          */

        const rows = XLSX.utils.sheet_to_json(sheet, {
          defval: "",
          raw: true,
          blankrows: false,
        });

        if (!rows.length) {
          throw new Error("The Excel worksheet is empty.");
        }

        const records = [];

        rows.forEach((row, rowIndex) => {
          const rawStudentId =
            row["Student ID"] ?? row.studentId ?? row["studentId"];

          /*
                Ignore completely empty rows.
              */

          if (
            rawStudentId === undefined ||
            rawStudentId === null ||
            String(rawStudentId).trim() === ""
          ) {
            return;
          }

          const studentId = String(rawStudentId).trim();

          const studentName =
            row["Student Name"] ?? row.studentName ?? "Unknown Student";

          const rollNumber =
            row["Roll No"] ?? row["Roll Number"] ?? row.rollNumber ?? "";

          const marks = subjects.map((subject) => {
            const components = getComponents(subject);

            const status = getStudentSubjectStatus(row, subject.subjectName);

            const componentMarks = components.map((component) => {
              const rawValue = findColumnValue(
                row,
                subject.subjectName,
                component.name,
              );

              const parsed = parseMarkValue(rawValue);

              return {
                component: component.name,

                /*
                              VERY IMPORTANT

                              Empty:
                              ""

                              Explicit 0:
                              0

                              10:
                              10

                              Invalid:
                              original value
                            */

                marksObtained: parsed.valid ? parsed.value : rawValue,

                _rowNumber: rowIndex + 2,

                _valid: parsed.valid,

                _empty: parsed.empty,
              };
            });

            return {
              subject: subject.subject,

              status,

              components: componentMarks,
            };
          });

          records.push({
            studentId,

            rollNumber,

            studentName: String(studentName).trim(),

            marks,
          });
        });

        resolve(records);
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = () => reject(new Error("Failed to read the Excel file."));

    reader.readAsArrayBuffer(file);
  });
}

/* =========================================================
   VALIDATE MARKS
========================================================= */

function findMarksProblems(records, subjects) {
  const problems = [];

  const seenStudentIds = new Set();

  records.forEach((record) => {
    const studentId = String(record.studentId || "")
      .trim()
      .toLowerCase();

    /*
      DUPLICATE STUDENT ID
    */

    if (studentId) {
      if (seenStudentIds.has(studentId)) {
        problems.push({
          type: "duplicate",

          student: record.studentName || record.studentId,

          studentId: record.studentId,

          message: "Duplicate Student ID found.",
        });
      }

      seenStudentIds.add(studentId);
    }

    /*
      SUBJECT MARKS
    */

    record.marks?.forEach((mark) => {
      const subject = subjects.find((item) => item.subject === mark.subject);

      if (!subject) {
        return;
      }

      const components = getComponents(subject);

      mark.components?.forEach((component) => {
        const definition = components.find(
          (item) => item.name === component.component,
        );

        if (!definition) {
          problems.push({
            type: "component",

            student: record.studentName || record.studentId,

            subject: mark.subject,

            component: component.component,

            value: component.marksObtained,

            max: 0,

            message: "Component does not exist.",
          });

          return;
        }

        const rawValue = component.marksObtained;

        const parsed = parseMarkValue(rawValue);

        /*
              EMPTY IS VALID

              Do NOT convert it to 0.
            */

        if (parsed.empty) {
          return;
        }

        /*
              INVALID VALUE
            */

        if (!parsed.valid) {
          problems.push({
            type: "invalid",

            student: record.studentName || record.studentId,

            subject: mark.subject,

            component: component.component,

            value: rawValue,

            max: Number(definition.maxMarks || 0),

            message: "Marks must be a valid number.",
          });

          return;
        }

        const value = Number(parsed.value);

        const max = Number(definition.maxMarks || 0);

        /*
              NEGATIVE
            */

        if (value < 0) {
          problems.push({
            type: "range",

            student: record.studentName || record.studentId,

            subject: mark.subject,

            component: component.component,

            value,

            max,

            message: "Marks cannot be negative.",
          });

          return;
        }

        /*
              GREATER THAN MAX
            */

        if (value > max) {
          problems.push({
            type: "range",

            student: record.studentName || record.studentId,

            subject: mark.subject,

            component: component.component,

            value,

            max,

            message: "Marks exceed maximum marks.",
          });
        }
      });
    });
  });

  return problems;
}

/* =========================================================
   SANITIZE RECORDS
========================================================= */

function sanitizeRecords(records, subjects) {
  return records.map((record) => ({
    studentId: String(record.studentId).trim(),
    rollNumber: record.rollNumber ? String(record.rollNumber).trim() : "",
    studentName: record.studentName || "",

    marks: subjects.map((subject) => {
      const existing = record.marks?.find(
        (item) => item.subject === subject.subject
      );

      const status = existing?.status === "ABSENT" ? "ABSENT" : "PRESENT";

      const hasRealComponents =
        Array.isArray(subject.components) && subject.components.length > 0;

      const resolvedComponents = getComponents(subject).map((component) => {
        const existingComponent = existing?.components?.find(
          (item) => item.component === component.name
        );

        if (status === "ABSENT") {
          return { component: component.name, marksObtained: 0 };
        }

        const parsed = parseMarkValue(existingComponent?.marksObtained);

        if (parsed.empty) {
          return { component: component.name, marksObtained: "" };
        }

        if (parsed.valid) {
          return {
            component: component.name,
            marksObtained: clampMarks(parsed.value, component.maxMarks),
          };
        }

        return { component: component.name, marksObtained: "" };
      });

      if (hasRealComponents) {
        // Backend expects nested components for real multi-component subjects
        return { subject: subject.subject, status, components: resolvedComponents };
      }

      // Backend expects a FLAT marksObtained for simple (no-component) subjects
      const simpleValue = resolvedComponents[0]?.marksObtained ?? "";

      return {
        subject: subject.subject,
        status,
        ...(status === "ABSENT"
          ? { marksObtained: 0 }
          : simpleValue === ""
            ? {}
            : { marksObtained: simpleValue }),
        // keep components too, so the preview table (which reads mark.components)
        // still works — backend just ignores this extra field for simple subjects
        components: resolvedComponents,
      };
    }),
  }));
}

/* =========================================================
   MARK TAG — preview cell
========================================================= */

function MarkTag({ label, tone }) {
  const styles = {
    absent: { bg: THEME.dangerSoft, color: THEME.danger },
    value: { bg: THEME.primarySoft, color: THEME.primary },
    empty: { bg: "transparent", color: THEME.muted },
  }[tone];

  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minWidth: 46,
        height: "21px",
        px: 0.75,
        borderRadius: "10px",
        bgcolor: styles.bg,
        color: styles.color,
        fontSize: "11.5px",
        fontWeight: 600,
        ...(tone === "empty" && {
          border: "1px solid",
          borderColor: THEME.divider,
        }),
      }}
    >
      {label}
    </Box>
  );
}

/* =========================================================
   COMPONENT
========================================================= */

export default function ExcelResultImportExport({
  examId,
  examName,
  subjects = [],
  onImported,
}) {
  const [records, setRecords] = useState([]);

  const [fileName, setFileName] = useState("");

  const [parseError, setParseError] = useState("");

  const [validationProblems, setValidationProblems] = useState([]);

  // exam badla to purana preview/error le kar mat baitho
  useEffect(() => {
    setRecords([]);
    setValidationProblems([]);
    setParseError("");
    setFileName("");
  }, [examId]);

  const { mutate: downloadTemplate, isPending: isDownloading } =
    useDownloadResultTemplate();

  const { mutate: importResults, isPending: isImporting } =
    useBulkEnterResults();

  /* =======================================================
     UPLOAD
  ======================================================= */

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setParseError("");
    setValidationProblems([]);
    setRecords([]);
    setFileName(file.name);

    try {
      if (!subjects.length) {
        throw new Error("No subjects found for this exam.");
      }

      const validExtensions = ["xlsx", "xls"];

      const extension = file.name.split(".").pop()?.toLowerCase();

      if (!validExtensions.includes(extension)) {
        throw new Error("Please upload an Excel file (.xlsx or .xls).");
      }

      const parsed = await parseResultExcel(file, subjects);

      if (!parsed.length) {
        throw new Error(
          "No valid students found. Make sure the Student ID column is present.",
        );
      }

      /*
        VALIDATE BEFORE SANITIZE

        This prevents:
        120 -> 100
        -5 -> 0
        abc -> 0
      */

      const problems = findMarksProblems(parsed, subjects);

      if (problems.length) {
        setValidationProblems(problems);

        const first = problems[0];

        let message;

        if (first.type === "duplicate") {
          message = `${first.student} — Student ID ${first.studentId} is duplicated.`;
        } else {
          message = `${first.student} — ${first.subject} / ${first.component}: ${first.value}/${first.max}. ${first.message}`;
        }

        toast.error(message);

        setParseError(`Upload rejected. ${message}`);

        return;
      }

      /*
        SANITIZE AFTER VALIDATION
      */

      const safeRecords = sanitizeRecords(parsed, subjects);

      setRecords(safeRecords);

      toast.success(
        `${safeRecords.length} student records loaded successfully.`,
      );
    } catch (error) {
      console.error("Excel import error:", error);

      const message = error?.message || "Could not read Excel file.";

      setParseError(message);

      toast.error(message);
    } finally {
      event.target.value = "";
    }
  };

  /* =======================================================
     CONFIRM IMPORT
  ======================================================= */

  const handleConfirmImport = () => {
    if (!records.length) {
      toast.error("No records available for import.");

      return;
    }

    if (!examId) {
      toast.error("No examination selected.");

      return;
    }

    /*
        Final validation — RAW records par.

        FIX: pehle yahan sanitize karke validate kiya ja raha tha, jisse
        invalid values "" ban jaate the aur validation hamesha pass ho
        jaata tha. Ab pehle check, fir sanitize.
      */

    const problems = findMarksProblems(records, subjects);

    if (problems.length) {
      const first = problems[0];

      toast.error(`${first.student} — ${first.message || "Invalid marks"}`);

      setValidationProblems(problems);

      return;
    }

    const safeRecords = sanitizeRecords(records, subjects);

    /*
        COMPLETE SUBJECT STRUCTURE
      */

    const payloadSubjects = subjects.map((subject) => ({
      subject: subject.subject,

      maxMarks: getSubjectMaxMarks(subject),

      passingMarks: Number(subject.passingMarks || 0),

      components: getComponents(subject).map((component) => ({
        name: component.name,

        maxMarks: Number(component.maxMarks || 0),

        passingMarks: Number(component.passingMarks || 0),
      })),
    }));

    importResults(
      {
        examId,

        records: safeRecords,

        subjects: payloadSubjects,
      },
      {
        onSuccess: () => {
          setRecords([]);
          setValidationProblems([]);
          setParseError("");
          setFileName("");

          toast.success("Results imported successfully.");

          // FIX: import ke baad parent ko refetch karne do, warna table
          // par purana "Pending" hi dikhta rehta tha.
          onImported?.();
        },

        onError: (error) => {
          console.error("Bulk result import error:", error);

          toast.error(
            error?.response?.data?.message || "Failed to import results.",
          );
        },
      },
    );
  };

  /* =======================================================
     RENDER
     ---------------------------------------------------
     Apna Paper / gradient header hata diya — ye component
     ab parent ke box ke andar flat render hota hai, taki
     box-in-box na bane.
  ======================================================= */

  return (
    <Box sx={{ width: "100%" }}>
      {/* ACTIONS */}

      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        alignItems={{ xs: "stretch", sm: "center" }}
        flexWrap="wrap"
        rowGap={1}
      >
        <Button
          variant="outlined"
          onClick={() =>
            downloadTemplate({
              examId,
              examName,
            })
          }
          disabled={isDownloading || !examId}
          sx={{
            ...BTN_SX,
            minWidth: 168,
            color: THEME.primary,
            borderColor: THEME.primary,
            "&:hover": {
              borderColor: THEME.primary,
              backgroundColor: THEME.primarySoft,
            },
          }}
        >
          {isDownloading ? (
            <CircularProgress size={14} sx={{ color: THEME.primary, mr: 0.75 }} />
          ) : (
            <Download sx={ICON_SX} />
          )}
          {isDownloading ? "Preparing..." : "Download Template"}
        </Button>

        <Button
          variant="contained"
          color="inherit"
          component="label"
          disabled={!subjects.length}
          sx={{
            ...BTN_SX,
            minWidth: 168,
            background: `${THEME.primary} !important`,
            color: "#fff",
            "&:hover": { background: `${THEME.primary} !important` },
            "&.Mui-disabled": {
              background: `${THEME.disabledBg} !important`,
              color: THEME.disabledText,
            },
          }}
        >
          <CloudUpload sx={ICON_SX} />
          Upload Filled Excel
          <input hidden type="file" accept=".xlsx,.xls" onChange={handleFileChange} />
        </Button>

        <Typography
          noWrap
          sx={{
            fontSize: "11.5px",
            color: THEME.muted,
            minWidth: 0,
            flex: 1,
          }}
        >
          {fileName || "Template ke same format me marks bharein"}
        </Typography>
      </Stack>

      {/* ERROR */}

      {parseError && (
        <Alert
          severity="error"
          icon={<ErrorOutline sx={{ fontSize: "18px" }} />}
          sx={{
            mt: 1.25,
            borderRadius: "6px",
            fontSize: "12px",
            py: 0.25,
            bgcolor: "#fff",
            border: "1px solid",
            borderColor: THEME.dangerSoft,
          }}
        >
          {parseError}
        </Alert>
      )}

      {/* INVALID DETAILS */}

      {validationProblems.length > 0 && (
        <Paper
          elevation={0}
          sx={{
            mt: 1.25,
            p: 1.25,
            borderRadius: "6px",
            border: "1px solid",
            borderColor: THEME.dangerSoft,
            bgcolor: "#fff",
          }}
        >
          <Typography
            sx={{ fontSize: "12.5px", fontWeight: 600, color: THEME.danger, mb: 0.75 }}
          >
            Invalid Excel data ({validationProblems.length})
          </Typography>

          <Stack spacing={0.25} sx={{ maxHeight: 150, overflow: "auto" }}>
            {validationProblems.slice(0, 20).map((problem, index) => {
              if (problem.type === "duplicate") {
                return (
                  <Typography
                    key={index}
                    sx={{ fontSize: "11.5px", color: THEME.danger }}
                  >
                    {problem.student} — Student ID {problem.studentId} is duplicated.
                  </Typography>
                );
              }

              return (
                <Typography key={index} sx={{ fontSize: "11.5px", color: THEME.danger }}>
                  {problem.student} — {problem.subject}
                  {" / "}
                  {problem.component}: {problem.value}/{problem.max} — {problem.message}
                </Typography>
              );
            })}

            {validationProblems.length > 20 && (
              <Typography sx={{ fontSize: "11px", color: THEME.danger }}>
                +{validationProblems.length - 20} more errors
              </Typography>
            )}
          </Stack>
        </Paper>
      )}

      {/* PREVIEW */}

      {records.length > 0 && (
        <Box sx={{ mt: 1.25 }}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            alignItems={{ xs: "stretch", sm: "center" }}
            justifyContent="space-between"
            spacing={1}
            sx={{ mb: 1.25 }}
          >
            <Stack direction="row" alignItems="center" spacing={0.75}>
              <DoneAll sx={{ fontSize: "16px", color: THEME.success }} />

              <Typography sx={{ fontSize: "12.5px", fontWeight: 500, color: "#111" }}>
                {records.length} student{records.length === 1 ? "" : "s"} ready
              </Typography>

              <Box sx={{ width: 3, height: 3, borderRadius: "50%", bgcolor: THEME.muted }} />

              <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                preview below
              </Typography>
            </Stack>

            <Button
              variant="contained"
              color="inherit"
              onClick={handleConfirmImport}
              disabled={isImporting}
              sx={{
                ...BTN_SX,
                minWidth: 140,
                background: `${THEME.primary} !important`,
                color: "#fff",
                "&:hover": { background: `${THEME.primary} !important` },
                "&.Mui-disabled": {
                  background: `${THEME.disabledBg} !important`,
                  color: THEME.disabledText,
                },
              }}
            >
              {isImporting ? (
                <CircularProgress size={14} color="inherit" sx={{ mr: 0.75 }} />
              ) : (
                <DoneAll sx={ICON_SX} />
              )}
              {isImporting ? "Importing..." : "Confirm Import"}
            </Button>
          </Stack>

          <TableContainer
            sx={{
              maxHeight: 260,
              bgcolor: "#fff",
              border: "1px solid",
              borderColor: THEME.divider,
              borderRadius: "6px",
              overflowX: "auto",

              "&::-webkit-scrollbar": { width: 6, height: 6 },
              "&::-webkit-scrollbar-thumb": {
                bgcolor: THEME.divider,
                borderRadius: 10,
              },
            }}
          >
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ ...TH_SX, minWidth: 190 }}>STUDENT</TableCell>

                  {subjects.map((subject) => {
                    const maxMarks = getSubjectMaxMarks(subject);

                    return (
                      <TableCell key={subject.subject} align="center" sx={TH_SX}>
                        {subject.subjectName}

                        <Typography
                          component="span"
                          sx={{
                            display: "block",
                            fontSize: "10px",
                            fontWeight: 400,
                            opacity: 0.75,
                            letterSpacing: 0,
                          }}
                        >
                          max {maxMarks}
                        </Typography>
                      </TableCell>
                    );
                  })}
                </TableRow>
              </TableHead>

              <TableBody>
                {records.map((record, index) => (
                  <TableRow
                    key={`${record.studentId}-${index}`}
                    sx={{
                      bgcolor: index % 2 === 1 ? THEME.zebra : "#fff",
                      "&:hover": { bgcolor: THEME.primarySoft },
                    }}
                  >
                    <TableCell sx={TD_SX}>
                      <Typography
                        sx={{ fontSize: "13px", fontWeight: 500, color: "#111", lineHeight: 1.3 }}
                      >
                        {record.studentName}
                      </Typography>

                      <Typography sx={{ fontSize: "11px", color: THEME.muted, lineHeight: 1.3 }}>
                        ID: {record.studentId}
                        {record.rollNumber ? ` · Roll: ${record.rollNumber}` : ""}
                      </Typography>
                    </TableCell>

                    {record.marks.map((mark) => {
                      /*
                            Check whether
                            at least one
                            component has
                            actual marks.

                            Blank subject =
                            blank preview.
                          */

                      const hasMarks = mark.components?.some(
                        (component) =>
                          component.marksObtained !== "" &&
                          component.marksObtained !== null &&
                          component.marksObtained !== undefined,
                      );

                      const total = hasMarks
                        ? mark.components.reduce(
                            (sum, component) =>
                              sum + Number(component.marksObtained || 0),
                            0,
                          )
                        : "";

                      const tone =
                        mark.status === "ABSENT"
                          ? "absent"
                          : total === ""
                            ? "empty"
                            : "value";

                      return (
                        <TableCell key={mark.subject} align="center" sx={TD_SX}>
                          <MarkTag
                            tone={tone}
                            label={
                              mark.status === "ABSENT"
                                ? "ABSENT"
                                : total === ""
                                  ? "--"
                                  : total
                            }
                          />
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      )}
    </Box>
  );
}