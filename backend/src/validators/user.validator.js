const { z } = require("zod");

const updateProfileSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").optional(),

  lastName: z.string().trim().min(1, "Last name is required").optional(),

  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .optional(),

  bio: z.string().nullable().optional(),

  phoneNumber: z.preprocess(
    (value) => (value === "" ? null : value),
    z
      .string()
      .regex(/^\+?[1-9]\d{9,14}$/, "Enter a valid phone number.")
      .nullable()
      .optional(),
  ),
});

module.exports = { updateProfileSchema };

module.exports = { updateProfileSchema };
