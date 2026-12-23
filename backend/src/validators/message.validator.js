const { z } = require("zod");
const { MessageCategory } = require("../../generated/prisma");

const messageSchema = z.object({
  content: z.string().trim().min(1),
  category: z.enum(MessageCategory).optional(),
  deadline: z.iso.datetime().optional().nullable(),
});

module.exports = messageSchema;
