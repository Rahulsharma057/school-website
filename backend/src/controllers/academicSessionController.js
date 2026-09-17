const AcademicSession = require("../models/AcademicSession");
const School = require("../models/School");

const asyncHandler = require("../helpers/asyncHandler");
const ApiResponse = require("../helpers/ApiResponse");

// =====================================================
// CREATE SESSION
// =====================================================

exports.createAcademicSession = asyncHandler(
  async (req, res) => {
    const {
      school,
      code,
      name,
      displayName,
      sessionType,
      startDate,
      endDate,
      admissionOpenDate,
      admissionCloseDate,
    } = req.body;

    if (
      !school ||
      !code ||
      !startDate ||
      !endDate
    ) {
      return res.status(400).json(
        new ApiResponse(
          400,
          null,
          "School, code, start date and end date are required"
        )
      );
    }

    const schoolExists = await School.findById(
      school
    );

    if (!schoolExists) {
      return res.status(404).json(
        new ApiResponse(
          404,
          null,
          "School not found"
        )
      );
    }

    if (
      new Date(startDate) >=
      new Date(endDate)
    ) {
      return res.status(400).json(
        new ApiResponse(
          400,
          null,
          "End date must be after start date"
        )
      );
    }

    const existing = await AcademicSession.findOne({
      school,
      code: code.trim(),
    });

    if (existing) {
      return res.status(400).json(
        new ApiResponse(
          400,
          null,
          "Academic session already exists"
        )
      );
    }

    const session =
      await AcademicSession.create({
        school,
        code: code.trim(),
        name,
        displayName,
        sessionType,
        startDate,
        endDate,
        admissionOpenDate,
        admissionCloseDate,
        academicYear: code.trim(),
        createdBy: req.user?._id,
      });

    res.status(201).json(
      new ApiResponse(
        201,
        session,
        "Academic session created successfully"
      )
    );
  }
);

// =====================================================
// GET ALL SESSIONS
// =====================================================

exports.getAllAcademicSessions =
  asyncHandler(async (req, res) => {
    const filter = {};

    if (req.query.school) {
      filter.school = req.query.school;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const sessions =
      await AcademicSession.find(filter)
        .populate("school", "name abbreviation")
        .populate("createdBy", "name email")
        .sort({
          startDate: -1,
        });

    res.json(
      new ApiResponse(
        200,
        sessions,
        "Academic sessions fetched successfully"
      )
    );
  });

// =====================================================
// GET ACTIVE SESSION
// =====================================================

exports.getActiveAcademicSession =
  asyncHandler(async (req, res) => {
    const filter = {
      isActive: true,
      status: "ACTIVE",
    };

    if (req.query.school) {
      filter.school = req.query.school;
    }

    const session =
      await AcademicSession.findOne(filter)
        .populate(
          "school",
          "name abbreviation"
        );

    if (!session) {
      return res.status(404).json(
        new ApiResponse(
          404,
          null,
          "Active academic session not found"
        )
      );
    }

    res.json(
      new ApiResponse(
        200,
        session,
        "Active academic session fetched successfully"
      )
    );
  });

// =====================================================
// GET SINGLE SESSION
// =====================================================

exports.getAcademicSessionById =
  asyncHandler(async (req, res) => {
    const session =
      await AcademicSession.findById(
        req.params.id
      )
        .populate(
          "school",
          "name abbreviation"
        )
        .populate(
          "createdBy",
          "name email"
        );

    if (!session) {
      return res.status(404).json(
        new ApiResponse(
          404,
          null,
          "Academic session not found"
        )
      );
    }

    res.json(
      new ApiResponse(
        200,
        session,
        "Academic session fetched successfully"
      )
    );
  });

// =====================================================
// UPDATE SESSION
// =====================================================
// FIX: if `code` is changed to something that already exists for the
// same school, this used to fall straight into `.save()` and let
// Mongo's E11000 duplicate-key error bubble up as a raw 500 through
// asyncHandler. Now it's pre-checked and returns a clean 400, same as
// createAcademicSession already does.

exports.updateAcademicSession =
  asyncHandler(async (req, res) => {
    const session =
      await AcademicSession.findById(
        req.params.id
      );

    if (!session) {
      return res.status(404).json(
        new ApiResponse(
          404,
          null,
          "Academic session not found"
        )
      );
    }

    if (
      session.status === "ARCHIVED"
    ) {
      return res.status(400).json(
        new ApiResponse(
          400,
          null,
          "Archived session cannot be updated"
        )
      );
    }

    if (
      req.body.code &&
      req.body.code.trim() !== session.code
    ) {
      const duplicate = await AcademicSession.findOne({
        school: session.school,
        code: req.body.code.trim(),
        _id: { $ne: session._id },
      });

      if (duplicate) {
        return res.status(400).json(
          new ApiResponse(
            400,
            null,
            "Another academic session with this code already exists"
          )
        );
      }
    }

    const allowedFields = [
      "code",
      "name",
      "displayName",
      "sessionType",
      "startDate",
      "endDate",
      "admissionOpenDate",
      "admissionCloseDate",
      "totalWeeks",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        session[field] =
          req.body[field];
      }
    });

    if (req.body.code) {
      session.code = req.body.code.trim();
      session.academicYear =
        req.body.code.trim();
    }

    if (
      session.startDate >=
      session.endDate
    ) {
      return res.status(400).json(
        new ApiResponse(
          400,
          null,
          "End date must be after start date"
        )
      );
    }

    await session.save();

    res.json(
      new ApiResponse(
        200,
        session,
        "Academic session updated successfully"
      )
    );
  });

// =====================================================
// ACTIVATE SESSION
// =====================================================
// FIX: `updateAcademicSession` blocks ARCHIVED sessions from being
// edited, but this endpoint had no equivalent guard — an ARCHIVED
// session could be reactivated, breaking the intended
// DRAFT → ACTIVE → CLOSED → ARCHIVED lifecycle (archived should be a
// terminal state).

exports.activateAcademicSession =
  asyncHandler(async (req, res) => {
    const session =
      await AcademicSession.findById(
        req.params.id
      );

    if (!session) {
      return res.status(404).json(
        new ApiResponse(
          404,
          null,
          "Academic session not found"
        )
      );
    }

    if (session.status === "ARCHIVED") {
      return res.status(400).json(
        new ApiResponse(
          400,
          null,
          "Archived session cannot be reactivated"
        )
      );
    }

    // Pehle current active session ko deactivate karo
    await AcademicSession.updateMany(
      {
        school: session.school,
        _id: {
          $ne: session._id,
        },
        isActive: true,
      },
      {
        $set: {
          isActive: false,
          isCurrent: false,
        },
      }
    );

    session.isActive = true;
    session.isCurrent = true;
    session.status = "ACTIVE";

    await session.save();

    res.json(
      new ApiResponse(
        200,
        session,
        "Academic session activated successfully"
      )
    );
  });

// =====================================================
// ARCHIVE SESSION
// =====================================================

exports.archiveAcademicSession =
  asyncHandler(async (req, res) => {
    const session =
      await AcademicSession.findById(
        req.params.id
      );

    if (!session) {
      return res.status(404).json(
        new ApiResponse(
          404,
          null,
          "Academic session not found"
        )
      );
    }

    if (session.isActive) {
      return res.status(400).json(
        new ApiResponse(
          400,
          null,
          "Active session cannot be archived"
        )
      );
    }

    session.status = "ARCHIVED";

    await session.save();

    res.json(
      new ApiResponse(
        200,
        session,
        "Academic session archived successfully"
      )
    );
  });

// =====================================================
// UNARCHIVE SESSION
// =====================================================
// Moves an ARCHIVED session back to CLOSED — NOT directly to ACTIVE.
// Reason: `activateAcademicSession` deliberately blocks ARCHIVED
// sessions to protect the DRAFT → ACTIVE → CLOSED → ARCHIVED
// lifecycle from being casually reversed. Unarchive is the escape
// hatch for "we archived this by mistake" — it restores the session
// to a normal, editable, non-terminal state (CLOSED). If the admin
// then genuinely wants it active again, they use the existing
// Activate action from there, which is a second explicit step.

exports.unarchiveAcademicSession =
  asyncHandler(async (req, res) => {
    const session =
      await AcademicSession.findById(
        req.params.id
      );

    if (!session) {
      return res.status(404).json(
        new ApiResponse(
          404,
          null,
          "Academic session not found"
        )
      );
    }

    if (session.status !== "ARCHIVED") {
      return res.status(400).json(
        new ApiResponse(
          400,
          null,
          "Only archived sessions can be unarchived"
        )
      );
    }

    session.status = "CLOSED";

    await session.save();

    res.json(
      new ApiResponse(
        200,
        session,
        "Academic session unarchived successfully"
      )
    );
  });

// =====================================================
// DELETE SESSION
// =====================================================

exports.deleteAcademicSession =
  asyncHandler(async (req, res) => {
    const session =
      await AcademicSession.findById(
        req.params.id
      );

    if (!session) {
      return res.status(404).json(
        new ApiResponse(
          404,
          null,
          "Academic session not found"
        )
      );
    }

    if (
      session.status !== "DRAFT"
    ) {
      return res.status(400).json(
        new ApiResponse(
          400,
          null,
          "Only draft sessions can be deleted"
        )
      );
    }

    await session.deleteOne();

    res.json(
      new ApiResponse(
        200,
        null,
        "Academic session deleted successfully"
      )
    );
  });