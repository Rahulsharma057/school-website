// Single-exam, whole-class result PDF — one file, one row per student.
// Built with jsPDF + jspdf-autotable (vector text/lines, not a canvas
// screenshot), same approach already used and working for
// admin/final-results/download. No new dependency — both libraries are
// already installed and used elsewhere in this app.

import jsPDF from "jspdf";

import {
  LEFT_LOGO_DATA_URL,
  RIGHT_LOGO_DATA_URL,
  LEFT_LOGO_RATIO,
  RIGHT_LOGO_RATIO,
} from "./reportCardLogos";

const SCHOOL_NAME = "Smt Sheela Gautam Inter College";

// ---- Progress-report-card constants (new card layout) ----
const CARD_SCHOOL_NAME = "SMT. SHEELA GAUTAM INTER COLLEGE";
const CARD_SCHOOL_ADDRESS = "VEERPURA, ALIGARH, UTTAR PRADESH";
const CARD_AFFILIATION_LINE =
  "AFFILIATED TO UTTAR PRADESH MADHYAMIK SHIKSHA PARISHAD";
const CARD_AFFILIATION_NO = "1209";
const CARD_PLACE = "Aligarh";

const CARD_TAN = [187, 148, 103];
const CARD_CREAM = [255, 252, 236];
const CARD_INK = [30, 30, 30];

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

      const components = Array.isArray(mark.components) ? mark.components : [];

      // Component subjects (e.g. Theory + Practical): show each
      // component's own entered/max underneath the computed total, so
      // the PDF matches what was actually filled in per component —
      // not just the combined number.
      if (components.length > 0) {
        const breakdown = components
          .map((c) => {
            const value = c.status === "ABSENT" ? "AB" : Number(c.marksObtained ?? 0);
            return `${c.component} ${value}/${c.maxMarks ?? 0}`;
          })
          .join("  ");

        return `${mark.marksObtained ?? 0}\n(${breakdown})`;
      }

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
// SINGLE STUDENT — "Progress Report" card (new layout).
// Layout follows the school's printed Progress Report:
//   header + info grid -> Academic Performance table
//   (Mid Term / Annual Exam / Grand Total / Result)
//   -> CB-Scholastic Areas -> Place / Issue date / signatures.
//
// Data rules (nothing extra is fetched):
//   - One exam only. The table's top heading is the exam's own name
//     (e.g. "HALF YEARLY EXAM 10TH CLASS") and it is filled from `result`.
//   - Theory/Practical come from mark.theoryMarks / mark.practicalMarks
//     (or mark.theory / mark.practical). If the split is not stored,
//     marksObtained is shown under Theory and Practical shows "—".
// ======================================================

const formatCardDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-GB");
};

/**
 * @param {object} opts
 * @param {string} opts.examName
 * @param {string} opts.className
 * @param {string} [opts.sectionName]
 * @param {string} [opts.academicYear]
 * @param {Array}  opts.subjects - exam.subjects (subject, subjectName, maxMarks, passingMarks)
 * @param {object} opts.student  - StudentProfile-shaped (user.name, rollNumber, fatherName ...)
 * @param {object} [opts.result] - legacy: single exam Result (shown as Annual Exam)
 * @param {object} [opts.midTermResult]
 * @param {object} [opts.annualResult]
 * @param {string} [opts.schoolCode]
 * @param {string} [opts.admissionNo]
 * @param {string} [opts.motherName]
 * @param {string} [opts.classTeacher]
 * @param {string|Date} [opts.dob]
 * @param {string} [opts.attendance]
 * @param {object} [opts.scholastic] - { workEducation, artEducation, generalKnowledge, healthPhysicalEducation, discipline }
 * @param {string} [opts.remarks]
 * @param {string|Date} [opts.issueDate]
 * @param {string} [opts.leftLogo]   - optional dataURL override (defaults to Sleepwell logo from reportCardLogos.js)
 * @param {string} [opts.rightLogo]  - optional dataURL override (defaults to school logo from reportCardLogos.js)
 * @param {string} [opts.borderImage] - optional dataURL of a full-page decorative border/background
 */
export async function downloadStudentExamReportCard({
  examName,
  className,
  sectionName,
  academicYear,
  subjects = [],
  student,
  result,
  midTermResult,
  annualResult,
  schoolCode = "",
  admissionNo,
  motherName,
  classTeacher = "",
  dob,
  attendance = "",
  scholastic = {},
  remarks = "",
  issueDate,
  leftLogo = LEFT_LOGO_DATA_URL,
  rightLogo = RIGHT_LOGO_DATA_URL,
  borderImage,
}) {
  const { default: autoTable } = await import("jspdf-autotable");

  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  const LEFT = 14;
  const RIGHT = pageWidth - 14;
  const CONTENT_W = RIGHT - LEFT;

  /* ---------- page frame (cream background + border) ---------- */

  const framedPages = new Set();

  const drawFrame = () => {
    const pageNo = pdf.internal.getNumberOfPages();
    if (framedPages.has(pageNo)) return;
    framedPages.add(pageNo);

    pdf.setFillColor(...CARD_CREAM);
    pdf.rect(0, 0, pageWidth, pageHeight, "F");

    if (borderImage) {
      try {
        pdf.addImage(borderImage, "PNG", 0, 0, pageWidth, pageHeight);
        return;
      } catch (e) {
        // fall back to the plain border below
      }
    }

    pdf.setDrawColor(...CARD_TAN);
    pdf.setLineWidth(1.2);
    pdf.rect(5, 5, pageWidth - 10, pageHeight - 10);
    pdf.setLineWidth(0.3);
    pdf.rect(7.5, 7.5, pageWidth - 15, pageHeight - 15);
  };

  const addCardPage = () => {
    pdf.addPage();
    drawFrame();
    return 16;
  };

  drawFrame();

  /* ---------- data prep ---------- */

  const name = student?.user?.name || student?.name || "Unknown";
  const roll = student?.rollNumber || "";
  const father = student?.fatherName || "";
  const mother = motherName ?? student?.motherName ?? "";
  const admission =
    admissionNo ?? student?.admissionNumber ?? student?.admissionNo ?? "";
  const birth = formatCardDate(dob ?? student?.dateOfBirth ?? student?.dob);
  const classLine = `${className || ""}${sectionName ? ` / ${sectionName}` : ""}`;

  // One exam only: the exam's own Result doc fills the table.
  // (midTermResult / annualResult are still accepted so old calls don't break.)
  const examResult = result || annualResult || midTermResult || null;

  const findMark = (res, subjectDef) =>
    res?.marks?.find(
      (m) => String(m.subject?._id || m.subject) === String(subjectDef.subject),
    );

  // -> [max, theory, practical, total]
  //
  // Theory/Practical never existed as their own fields on Result — a
  // component-based subject's marks live in mark.components (each
  // {component: "Theory"|"Practical"|..., marksObtained}), the same
  // array the admin/portal results entry screens read and write. Match
  // by component name first (so a subject literally named "Theory" /
  // "Practical" lines up with those columns), falling back to plain
  // position (1st component -> Theory column, 2nd -> Practical) for
  // subjects that use different component names (e.g. "Written"/
  // "Oral") — this card's fixed 2-column layout can only show two.
  const buildExamCells = (res, subjectDef) => {
    if (!res) return ["", "", "", ""];

    const max = Number(subjectDef.maxMarks || 0);
    const mark = findMark(res, subjectDef);

    if (!mark) return [max, "—", "—", "—"];
    if (mark.status === "ABSENT") return [max, "AB", "—", "AB"];

    const total = Number(mark.marksObtained ?? 0);
    const components = Array.isArray(mark.components) ? mark.components : [];
    const hasSplit = components.length > 0;

    const findComponent = (label) =>
      components.find(
        (c) => String(c?.component || "").trim().toLowerCase() === label,
      );

    const theoryComp = findComponent("theory") || components[0] || null;
    const practicalComp = findComponent("practical") || components[1] || null;

    const componentValue = (comp) => {
      if (!comp) return "—";
      if (comp.status === "ABSENT") return "AB";
      return Number(comp.marksObtained ?? 0);
    };

    return [
      max,
      hasSplit ? componentValue(theoryComp) : total,
      hasSplit ? componentValue(practicalComp) : "—",
      total,
    ];
  };

  const subjectData = subjects.map((subjectDef) => {
    const cells = buildExamCells(examResult, subjectDef);
    const total = typeof cells[3] === "number" ? cells[3] : null;
    const passing = Number(subjectDef.passingMarks ?? 0);

    let status = "—";
    if (total !== null) {
      status = total >= passing ? "PASS" : "FAIL";
    } else if (cells[3] === "AB") {
      status = "ABSENT";
    }

    return { subjectDef, cells, total, status };
  });

  const sumColumn = (index) =>
    subjectData.reduce(
      (sum, row) => (typeof row.cells[index] === "number" ? sum + row.cells[index] : sum),
      0,
    );

  const hasAnyResult = Boolean(examResult);
  const columnTotals = hasAnyResult
    ? [sumColumn(0), sumColumn(1), sumColumn(2), sumColumn(3)]
    : ["", "", "", ""];

  const grandMax = subjects.reduce((sum, s) => sum + Number(s.maxMarks || 0), 0);
  const grandObtained = subjectData.reduce((sum, row) => sum + (row.total ?? 0), 0);
  const percentage = hasAnyResult && grandMax ? (grandObtained / grandMax) * 100 : 0;

  const overallStatus = examResult?.status || "Not Entered";

  const statusTextColor =
    overallStatus === "PASS"
      ? [21, 128, 61]
      : overallStatus === "FAIL"
        ? [185, 28, 28]
        : CARD_INK;

  const subjectStatusColor = (status) =>
    status === "PASS" ? [21, 128, 61] : status === "FAIL" ? [185, 28, 28] : CARD_INK;

  /* ---------- header ---------- */

  const centerX = pageWidth / 2;
  let y = 19;

  if (leftLogo) {
    try {
      const leftW = 32;
      pdf.addImage(leftLogo, "PNG", LEFT, 14, leftW, leftW / LEFT_LOGO_RATIO);
    } catch (e) {
      /* logo is optional */
    }
  }
  if (rightLogo) {
    try {
      const rightH = 25;
      const rightW = rightH * RIGHT_LOGO_RATIO;
      pdf.addImage(rightLogo, "PNG", RIGHT - rightW, 13, rightW, rightH);
    } catch (e) {
      /* logo is optional */
    }
  }

  pdf.setTextColor(...CARD_INK);
  pdf.setFont("times", "bold");
  pdf.setFontSize(16);
  pdf.text(CARD_SCHOOL_NAME, centerX, y, { align: "center" });

  y += 6.5;
  pdf.setFontSize(8.5);
  pdf.text(CARD_SCHOOL_ADDRESS, centerX, y, { align: "center" });
  const addrHalf = pdf.getTextWidth(CARD_SCHOOL_ADDRESS) / 2;
  pdf.setDrawColor(...CARD_INK);
  pdf.setLineWidth(0.25);
  pdf.line(centerX - addrHalf - 26, y - 1, centerX - addrHalf - 3, y - 1);
  pdf.line(centerX + addrHalf + 3, y - 1, centerX + addrHalf + 26, y - 1);

  y += 6.5;
  pdf.setFontSize(8);
  pdf.text(CARD_AFFILIATION_LINE, centerX, y, { align: "center" });

  y += 7;
  pdf.setFontSize(10.5);
  pdf.text(
    `ACADEMIC SESSION ${academicYear || ""}`.trim(),
    centerX,
    y,
    { align: "center" },
  );

  y += 6.5;
  pdf.setFontSize(11);
  pdf.text(`PROGRESS REPORT - ${examName || "Examination"}`, centerX, y, {
    align: "center",
  });

  y += 8;

  /* ---------- student info grid ---------- */

  const infoCell = (label, value) => ({ content: label, value });

  autoTable(pdf, {
    body: [
      [infoCell("Affiliation No. :", CARD_AFFILIATION_NO), infoCell("SCHOOL CODE :", schoolCode)],
      [infoCell("STUDENT'S NAME :", name), infoCell("ADMISSION NO. :", admission)],
      [infoCell("FATHER'S NAME :", father), infoCell("ROLL NO. :", roll)],
      [infoCell("MOTHER'S NAME :", mother), infoCell("CLASS / SECTION :", classLine)],
      [infoCell("CLASS TEACHER :", classTeacher), infoCell("DATE OF BIRTH :", birth)],
    ],
    startY: y,
    theme: "grid",
    styles: {
      font: "times",
      fontStyle: "bold",
      fontSize: 8.5,
      cellPadding: { top: 1.8, bottom: 1.8, left: 2, right: 2 },
      halign: "left",
      valign: "middle",
      lineColor: CARD_TAN,
      lineWidth: 0.2,
      textColor: CARD_INK,
      fillColor: CARD_CREAM,
    },
    columnStyles: {
      0: { cellWidth: CONTENT_W * 0.6 },
      1: { cellWidth: CONTENT_W * 0.4 },
    },
    margin: { left: LEFT, right: pageWidth - RIGHT },
    willDrawPage: drawFrame,
    didDrawCell: (data) => {
      const value = data.cell.raw?.value;
      if (value === undefined || value === "" || value === null) return;

      pdf.setFont("times", "normal");
      pdf.setFontSize(8.5);
      pdf.setTextColor(...CARD_INK);
      pdf.text(
        String(value),
        data.cell.x + 36,
        data.cell.y + data.cell.height / 2,
        { baseline: "middle" },
      );
    },
  });

  y = pdf.lastAutoTable.finalY;

  /* ---------- academic performance band ---------- */

  const drawBand = (text, rightLabel) => {
    pdf.setFillColor(...CARD_TAN);
    pdf.rect(LEFT, y, CONTENT_W, 7, "F");
    pdf.setTextColor(255, 255, 255);
    pdf.setFont("times", "bold");
    pdf.setFontSize(9.5);

    if (rightLabel) {
      pdf.text(text, LEFT + 2, y + 4.8);
      pdf.text(rightLabel, RIGHT - 14, y + 4.8, { align: "center" });
    } else {
      pdf.text(text, centerX, y + 4.8, { align: "center" });
    }

    pdf.setTextColor(...CARD_INK);
    y += 7;
  };

  if (y + 40 > pageHeight - 14) y = addCardPage();

  const maxSet = new Set(subjects.map((s) => Number(s.maxMarks || 0)));
  const bandTitle =
    maxSet.size === 1
      ? `ACADEMIC PERFORMANCE `
      : "ACADEMIC PERFORMANCE";

  drawBand(bandTitle);

  const cellBase = { halign: "center" };
  const labelCell = (content) => ({
    content,
    styles: { halign: "left", fontStyle: "bold" },
  });

  const bodyRows = subjectData.map((row) => [
    labelCell(String(row.subjectDef.subjectName || "").toUpperCase()),
    ...row.cells,
    {
      content: row.status,
      styles: { fontStyle: "bold", textColor: subjectStatusColor(row.status) },
    },
  ]);

  bodyRows.push([
    labelCell("GRAND TOTAL"),
    ...columnTotals.map((value) => ({ content: value, styles: { fontStyle: "bold" } })),
    {
      content: overallStatus.toUpperCase(),
      styles: { fontStyle: "bold", textColor: statusTextColor },
    },
  ]);

  bodyRows.push([
    {
      content: `PERCENTAGE :  ${hasAnyResult ? `${percentage.toFixed(1)}%` : "—"}`,
      colSpan: 3,
      styles: { halign: "left", fontStyle: "bold" },
    },
    {
      content: `ATTENDANCE :  ${attendance || ""}`,
      colSpan: 3,
      styles: { halign: "left", fontStyle: "bold" },
    },
  ]);

  autoTable(pdf, {
    head: [
      [
        { content: "SUBJECT", rowSpan: 2, styles: { valign: "middle" } },
        { content: String(examName || "EXAM").toUpperCase(), colSpan: 4 },
        { content: "RESULT", rowSpan: 2, styles: { valign: "middle" } },
      ],
      ["MAX", "THEORY", "PRACTICAL", "TOTAL"],
    ],
    body: bodyRows,
    startY: y,
    theme: "grid",
    styles: {
      font: "times",
      fontSize: 9,
      cellPadding: 2,
      ...cellBase,
      valign: "middle",
      lineColor: CARD_TAN,
      lineWidth: 0.2,
      textColor: CARD_INK,
      fillColor: CARD_CREAM,
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: CARD_CREAM,
      textColor: CARD_INK,
      fontStyle: "bold",
      fontSize: 8.5,
      cellPadding: 1.8,
    },
    columnStyles: {
      0: { halign: "left", cellWidth: 54 },
      1: { cellWidth: 18 },
      2: { cellWidth: 24 },
      3: { cellWidth: 24 },
      4: { cellWidth: 24 },
      5: { cellWidth: 38 },
    },
    margin: { left: LEFT, right: pageWidth - RIGHT },
    willDrawPage: drawFrame,
  });

  y = pdf.lastAutoTable.finalY;

  /* ---------- CB-scholastic areas ---------- */

  if (y + 7 + 7 * 7 > pageHeight - 36) y = addCardPage();

  drawBand("CB-SCHOLASTIC AREAS (3-Point Grading)", "GRADE");

  const gradeCell = (value) => ({
    content: value || "",
    styles: { halign: "center", fontStyle: "bold" },
  });

  autoTable(pdf, {
    body: [
      ["WORK EDUCATION", gradeCell(scholastic.workEducation)],
      ["ART EDUCATION", gradeCell(scholastic.artEducation)],
      ["GENERAL KNOWLEDGE", gradeCell(scholastic.generalKnowledge)],
      ["HEALTH & PHYSICAL EDUCATION", gradeCell(scholastic.healthPhysicalEducation)],
      ["DISCIPLINE", gradeCell(scholastic.discipline)],
      [`REMARKS :  ${remarks || ""}`, ""],
      [`RESULT :  ${hasAnyResult ? overallStatus.toUpperCase() : "PASS / FAIL"}`, ""],
    ],
    startY: y,
    theme: "grid",
    styles: {
      font: "times",
      fontStyle: "bold",
      fontSize: 8.5,
      cellPadding: 1.9,
      halign: "left",
      valign: "middle",
      lineColor: CARD_TAN,
      lineWidth: 0.2,
      textColor: CARD_INK,
      fillColor: CARD_CREAM,
    },
    columnStyles: {
      0: { cellWidth: CONTENT_W - 28 },
      1: { cellWidth: 28 },
    },
    margin: { left: LEFT, right: pageWidth - RIGHT },
    willDrawPage: drawFrame,
  });

  y = pdf.lastAutoTable.finalY;

  /* ---------- footer: place, date, signatures ---------- */

  let footerY = Math.max(y + 16, pageHeight - 34);
  if (footerY + 14 > pageHeight - 12) footerY = addCardPage() + 10;

  pdf.setTextColor(...CARD_INK);
  pdf.setFont("times", "bold");
  pdf.setFontSize(9.5);
  pdf.text(`Place : ${CARD_PLACE}`, LEFT + 4, footerY);

  const signatureY = footerY + 10;
  pdf.text(`Issue Date : ${formatCardDate(issueDate)}`, LEFT + 4, signatureY);
  pdf.text("Class Teacher Signature", pageWidth * 0.45, signatureY, { align: "center" });
  pdf.text("Principal Signature", RIGHT - 4, signatureY, { align: "right" });

  const fileName = [
    sanitizeFileNamePart(name),
    sanitizeFileNamePart(examName) || "exam",
    "report_card",
  ]
    .filter(Boolean)
    .join("_");

  pdf.save(`${fileName}.pdf`);
}