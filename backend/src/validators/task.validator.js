const { z } = require("zod");

const taskSchema = z.object({
  messageId: z.number().int().positive().optional(),

  content: z.string().trim().min(1).optional(),
  deadline: z.iso.datetime().optional().nullable(),
});

module.exports = taskSchema;
