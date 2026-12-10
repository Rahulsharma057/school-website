// Single-exam, whole-class result PDF — one file, one row per student.
// Built with jsPDF + jspdf-autotable (vector text/lines, not a canvas
// screenshot), same approach already used and working for
// admin/final-results/download. No new dependency — both libraries are
// already installed and used elsewhere in this app.

import jsPDF from "jspdf";

const SCHOOL_NAME = "Smt Sheela Gautam Inter College";

// Display-only grade band — mirrors finalResultController.js's getGrade()
// exactly, but Result (single-exam) never stores a letter grade server
// side, so this is computed here purely for this printout. It is never
// saved anywhere.
const getGrade = (percentage) => {
  const value = Number(percentage) || 0;
  if (value >= 90) return "A+";
  if (value >= 80) return "A";
  if (value >= 70) return "B+";
  if (value >= 60) return "B";
  if (value >= 50) return "C";
  if (value >= 40) return "D";
  return "F";
};

const sanitizeFileNamePart = (value) =>
  String(value || "")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "");

/**
 * @param {object} opts
 * @param {string} opts.examName
 * @param {string} opts.className
 * @param {string} [opts.sectionName]
 * @param {string} [opts.academicYear]
 * @param {Array}  opts.subjects - exam.subjects (subject, subjectName, maxMarks)
 * @param {Array}  opts.students - class roster (StudentProfile-shaped: user.name/_id, rollNumber, fatherName)
 * @param {Array}  opts.results  - Result docs for this exam (student, marks[], totalObtained, totalMax, percentage, status)
 */
export async function downloadExamResultPdf({
  examName,
  className,
  sectionName,
  academicYear,
  subjects = [],
  students = [],
  results = [],
}) {
  const { default: autoTable } = await import("jspdf-autotable");

  const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();

  const drawHeader = () => {
    let y = 10;
    pdf.setTextColor(0, 0, 0);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(15);
    pdf.text(SCHOOL_NAME, pageWidth / 2, y, { align: "center" });

    y += 5.5;
    pdf.setFontSize(10.5);
    pdf.text("EXAMINATION RESULT", pageWidth / 2, y, { align: "center" });

    y += 5;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.5);
    const line = [
      examName || "Exam",
      `Class: ${className || "-"}${sectionName ? ` - ${sectionName}` : ""}`,
      academicYear || null,
    ]
      .filter(Boolean)
      .join("   |   ");
    pdf.text(line, pageWidth / 2, y, { align: "center" });

    return y + 3;
  };

  const startY = drawHeader();

  const resultByStudentId = new Map(
    results.map((result) => [
      String(result.student?._id || result.student),
      result,
    ]),
  );

  const head = [
    [
      "Sr.",
      "Student Name",
      "Roll No",
      "Father Name",
      ...subjects.map((subject) => `${subject.subjectName} (${subject.maxMarks})`),
      "Total",
      "%",
      "Grade",
      "Status",
    ],
  ];

  const body = students.map((student, index) => {
    const studentId = student.user?._id || student._id;
    const result = resultByStudentId.get(String(studentId));

    const name = student.user?.name || student.name || "Unknown";
    const roll = student.rollNumber || "—";
    const father = student.fatherName || "—";

    const subjectCells = subjects.map((subjectDef) => {
      const mark = result?.marks?.find(
        (m) => String(m.subject?._id || m.subject) === String(subjectDef.subject),
      );

      if (!mark) return "—";
      if (mark.status === "ABSENT") return "AB";
      return String(mark.marksObtained ?? 0);
    });

    const total = result ? `${result.totalObtained ?? 0}/${result.totalMax ?? 0}` : "—";
    const pct = result ? `${Number(result.percentage || 0).toFixed(1)}%` : "—";
    const grade = result && result.status !== "ABSENT" ? getGrade(result.percentage) : "—";
    const status = result?.status || "Not Entered";

    const statusColor =
      status === "PASS"
        ? [220, 252, 231]
        : status === "FAIL"
          ? [254, 226, 226]
          : status === "ABSENT"
            ? [254, 249, 195]
            : [243, 244, 246];

    return [
      index + 1,
      name,
      roll,
      father,
      ...subjectCells,
      { content: total, styles: { fontStyle: "bold" } },
      { content: pct, styles: { fontStyle: "bold" } },
      grade,
      { content: status, styles: { fillColor: statusColor, fontStyle: "bold" } },
    ];
  });

  autoTable(pdf, {
    head,
    body,
    startY,
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 7.5,
      cellPadding: 1.2,
      halign: "center",
      valign: "middle",
      lineColor: [0, 0, 0],
      lineWidth: 0.1,
      textColor: [0, 0, 0],
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: [243, 244, 246],
      textColor: [0, 0, 0],
      fontStyle: "bold",
    },
    columnStyles: {
      1: { halign: "left", cellWidth: 32 },
      3: { halign: "left", cellWidth: 28 },
    },
    horizontalPageBreak: true,
    horizontalPageBreakRepeat: [0, 1, 2, 3],
    margin: { top: startY, left: 6, right: 6, bottom: 8 },
    didDrawPage: (data) => {
      if (data.pageNumber > 1) {
        drawHeader();
      }

      const pageCount = pdf.internal.getNumberOfPages();
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(7);
      pdf.setTextColor(120, 120, 120);
      pdf.text(
        `Page ${data.pageNumber} of ${pageCount}`,
        pageWidth - 6,
        pdf.internal.pageSize.getHeight() - 4,
        { align: "right" },
      );
    },
  });

  const fileName = [
    sanitizeFileNamePart(examName) || "exam",
    sanitizeFileNamePart(className) || "class",
    sanitizeFileNamePart(sectionName),
    "result",
  ]
    .filter(Boolean)
    .join("_");

  pdf.save(`${fileName}.pdf`);
}

// ======================================================
// SINGLE STUDENT, SINGLE EXAM — "report card" style, one page.
// Same idea as the final-result report card students already get, but
// for any regular exam instead of the combined Half-Yearly+Annual one.
// Reuses already-loaded data (no extra API call) — just the one
// student's row + their Result doc for this exam.
// ======================================================

/**
 * @param {object} opts
 * @param {string} opts.examName
 * @param {string} opts.className
 * @param {string} [opts.sectionName]
 * @param {string} [opts.academicYear]
 * @param {Array}  opts.subjects - exam.subjects (subject, subjectName, maxMarks)
 * @param {object} opts.student  - StudentProfile-shaped (user.name, rollNumber, fatherName)
 * @param {object} [opts.result] - this student's Result doc for this exam (may be undefined — "Not Entered")
 */
export async function downloadStudentExamReportCard({
  examName,
  className,
  sectionName,
  academicYear,
  subjects = [],
  student,
  result,
}) {
  const { default: autoTable } = await import("jspdf-autotable");

  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();

  let y = 16;
  pdf.setTextColor(0, 0, 0);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(17);
  pdf.text(SCHOOL_NAME, pageWidth / 2, y, { align: "center" });

  y += 7;
  pdf.setFontSize(12.5);
  pdf.text("EXAMINATION REPORT CARD", pageWidth / 2, y, { align: "center" });

  y += 6;
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  const subtitle = [examName || "Exam", academicYear || null].filter(Boolean).join("   |   ");
  pdf.text(subtitle, pageWidth / 2, y, { align: "center" });

  y += 3;
  pdf.setLineWidth(0.4);
  pdf.line(14, y, pageWidth - 14, y);

  const name = student?.user?.name || student?.name || "Unknown";
  const roll = student?.rollNumber || "—";
  const father = student?.fatherName || "—";
  const classLine = `${className || "-"}${sectionName ? ` - ${sectionName}` : ""}`;

  y += 8;
  pdf.setFontSize(10.5);
  const col2X = pageWidth / 2 + 4;

  const infoRow = (label, value, x) => {
    pdf.setFont("helvetica", "bold");
    pdf.text(`${label}:`, x, y);
    pdf.setFont("helvetica", "normal");
    pdf.text(String(value), x + 28, y);
  };

  infoRow("Student Name", name, 14);
  infoRow("Class", classLine, col2X);
  y += 7;
  infoRow("Father Name", father, 14);
  infoRow("Roll No", roll, col2X);

  y += 8;

  const subjectRows = subjects.map((subjectDef) => {
    const mark = result?.marks?.find(
      (m) => String(m.subject?._id || m.subject) === String(subjectDef.subject),
    );

    const maxMarks = Number(subjectDef.maxMarks || 0);

    if (!mark) {
      return [subjectDef.subjectName, maxMarks, "—", "—", "Not Entered"];
    }

    if (mark.status === "ABSENT") {
      return [subjectDef.subjectName, maxMarks, "AB", "—", "ABSENT"];
    }

    const obtained = Number(mark.marksObtained ?? 0);
    const pct = maxMarks ? (obtained / maxMarks) * 100 : 0;

    return [
      subjectDef.subjectName,
      maxMarks,
      obtained,
      getGrade(pct),
      obtained >= Number(subjectDef.passingMarks ?? 0) ? "PASS" : "FAIL",
    ];
  });

  autoTable(pdf, {
    head: [["Subject", "Max Marks", "Marks Obtained", "Grade", "Status"]],
    body: subjectRows,
    startY: y,
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 10,
      cellPadding: 2.4,
      halign: "center",
      valign: "middle",
      lineColor: [0, 0, 0],
      lineWidth: 0.1,
      textColor: [0, 0, 0],
    },
    headStyles: { fillColor: [243, 244, 246], textColor: [0, 0, 0], fontStyle: "bold" },
    columnStyles: { 0: { halign: "left", cellWidth: 55 } },
    margin: { left: 14, right: 14 },
  });

  let afterTableY = pdf.lastAutoTable.finalY + 10;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);

  const totalMax = result?.totalMax ?? subjects.reduce((sum, s) => sum + Number(s.maxMarks || 0), 0);
  const totalObtained = result?.totalObtained ?? "—";
  const percentage = result ? `${Number(result.percentage || 0).toFixed(1)}%` : "—";
  const overallGrade = result && result.status !== "ABSENT" ? getGrade(result.percentage) : "—";
  const overallStatus = result?.status || "Not Entered";

  pdf.text(`Total: ${totalObtained} / ${totalMax}`, 14, afterTableY);
  pdf.text(`Percentage: ${percentage}`, pageWidth / 2, afterTableY, { align: "center" });
  pdf.text(`Grade: ${overallGrade}`, pageWidth - 14, afterTableY, { align: "right" });

  afterTableY += 9;
  pdf.setFontSize(13);
  const statusColor =
    overallStatus === "PASS" ? [21, 128, 61] : overallStatus === "FAIL" ? [185, 28, 28] : [0, 0, 0];
  pdf.setTextColor(...statusColor);
  pdf.text(`Overall Result: ${overallStatus}`, pageWidth / 2, afterTableY, { align: "center" });
  pdf.setTextColor(0, 0, 0);

  const pageHeight = pdf.internal.pageSize.getHeight();
  const signatureY = pageHeight - 24;
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.text("_______________________", 14, signatureY);
  pdf.text("Class Teacher Signature", 14, signatureY + 5);
  pdf.text("_______________________", pageWidth - 14, signatureY, { align: "right" });
  pdf.text("Principal Signature", pageWidth - 14, signatureY + 5, { align: "right" });

  const fileName = [
    sanitizeFileNamePart(name),
    sanitizeFileNamePart(examName) || "exam",
    "report_card",
  ]
    .filter(Boolean)
    .join("_");

  pdf.save(`${fileName}.pdf`);
}
