const School = require("../models/School");

const asyncHandler = require("../helpers/asyncHandler");

const ApiResponse = require("../helpers/ApiResponse");

// =====================================================
// GET SCHOOL (admin — full config)
// =====================================================

exports.getSchool = asyncHandler(async (req, res) => {
  const school = await School.findOne({
    status: "ACTIVE",
  });

  if (!school) {
    return res.status(404).json(
      new ApiResponse(
        404,
        null,
        "School configuration not found"
      )
    );
  }

  res.json(
    new ApiResponse(
      200,
      school,
      "School fetched successfully"
    )
  );
});

// =====================================================
// GET SCHOOL PUBLIC INFO (no auth — login screen, public site)
// =====================================================
// FIX: login screen / public pages need to show school name & logo
// BEFORE the user has a session — the old `getSchool` route was
// auth-locked to SUPER_ADMIN/ADMIN/PRINCIPAL, so branding could never
// actually reach the login page it was meant for. This route is
// intentionally public and returns only safe display fields — never
// email, phone, address, or metadata.

exports.getSchoolPublicInfo = asyncHandler(async (req, res) => {
  const school = await School.findOne(
    { status: "ACTIVE" },
    { name: 1, abbreviation: 1, logo: 1, institutionType: 1 }
  );

  if (!school) {
    return res.status(404).json(
      new ApiResponse(
        404,
        null,
        "School configuration not found"
      )
    );
  }

  res.json(
    new ApiResponse(
      200,
      school,
      "School info fetched successfully"
    )
  );
});

// =====================================================
// CREATE SCHOOL
// =====================================================
// Usually only one school configuration is required.

exports.createSchool = asyncHandler(async (req, res) => {
  const existingSchool = await School.findOne();

  if (existingSchool) {
    return res.status(400).json(
      new ApiResponse(
        400,
        null,
        "School configuration already exists"
      )
    );
  }

  const school = await School.create(req.body);

  res.status(201).json(
    new ApiResponse(
      201,
      school,
      "School created successfully"
    )
  );
});

// =====================================================
// UPDATE SCHOOL
// =====================================================
// FIX: `status` was previously an editable field here. Since
// `getSchool`/`getSchoolPublicInfo` both hard-filter on
// `{ status: "ACTIVE" }`, a single accidental `status: "INACTIVE"`
// in a generic update request would make the ENTIRE school config
// disappear from every screen with no warning — effectively a
// self-lockout. Status changes now need a dedicated, explicit
// action (not bundled into the generic field-patch list).

exports.updateSchool = asyncHandler(async (req, res) => {
  const school = await School.findOne();

  if (!school) {
    return res.status(404).json(
      new ApiResponse(
        404,
        null,
        "School configuration not found"
      )
    );
  }

  const allowedFields = [
    "name",
    "abbreviation",
    "email",
    "phone",
    "address",
    "logo",
    "principalName",
    "affiliationNumber",
    "establishedYear",
    "institutionType",
    "academicCalendarStartMonth",
    "weekendDays",
    "defaultCurrency",
    "timezone",
    "metadata",
    // NOTE: "status" intentionally excluded — see comment above.
  ];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      school[field] = req.body[field];
    }
  });

  await school.save();

  res.json(
    new ApiResponse(
      200,
      school,
      "School updated successfully"
    )
  );
});

// =====================================================
// GET SCHOOL METADATA
// =====================================================

exports.getSchoolMetadata = asyncHandler(async (req, res) => {
  const school = await School.findOne(
    {},
    {
      metadata: 1,
    }
  );

  if (!school) {
    return res.status(404).json(
      new ApiResponse(
        404,
        null,
        "School configuration not found"
      )
    );
  }

  res.json(
    new ApiResponse(
      200,
      school.metadata,
      "School metadata fetched successfully"
    )
  );
});

// =====================================================
// UPDATE SCHOOL METADATA
// =====================================================

exports.updateSchoolMetadata = asyncHandler(async (req, res) => {
  const school = await School.findOne();

  if (!school) {
    return res.status(404).json(
      new ApiResponse(
        404,
        null,
        "School configuration not found"
      )
    );
  }

  school.metadata = {
    ...(school.metadata || {}),
    ...req.body,
  };

  await school.save();

  res.json(
    new ApiResponse(
      200,
      school.metadata,
      "School metadata updated successfully"
    )
  );
});