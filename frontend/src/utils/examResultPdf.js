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
