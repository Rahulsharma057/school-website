/**
 * ONE-OFF: backfill TeacherAssignment rows for every Class/Section that
 * already has a classTeacher/sectionTeacher set directly (via the
 * Classes/Sections admin pages), but never got a matching
 * TeacherAssignment row — which is the only thing a teacher's own
 * portal (attendance marking, result entry, "Class Teacher Of" on
 * their profile) actually reads.
 *
 * Going forward classController/sectionController create this row
 * automatically (see utils/syncClassTeacherAssignment.js); this script
 * only needs to run once to fix data that already existed before that
 * fix shipped.
 *
 * Run:  node src/scripts/backfillClassTeacherAssignments.js
 */

const mongoose = require("mongoose");
require("dotenv").config();

const Class = require("../models/Class");
const Section = require("../models/Section");
const syncClassTeacherAssignment = require("../utils/syncClassTeacherAssignment");

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connected: ${mongoose.connection.name}`);

  let classesSynced = 0;
  let sectionsSynced = 0;
  let skippedNoActiveSession = false;

  const classes = await Class.find({
    hasSections: false,
    classTeacher: { $ne: null },
  }).select("_id classTeacher");

  for (const classDoc of classes) {
    await syncClassTeacherAssignment({
      classId: classDoc._id,
      sectionId: null,
      teacherId: classDoc.classTeacher,
      assignedBy: null,
    });
    classesSynced += 1;
  }

  const sections = await Section.find({
    sectionTeacher: { $ne: null },
  }).select("_id class sectionTeacher");

  for (const section of sections) {
    await syncClassTeacherAssignment({
      classId: section.class,
      sectionId: section._id,
      teacherId: section.sectionTeacher,
      assignedBy: null,
    });
    sectionsSynced += 1;
  }

  console.log(`Classes synced: ${classesSynced}`);
  console.log(`Sections synced: ${sectionsSynced}`);

  await mongoose.disconnect();
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
