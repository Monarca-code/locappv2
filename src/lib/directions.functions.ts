import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const point = z.tuple([z.number().min(-90).max(90), z.number().min(-180).max(180)]);
const routeInput = z.object({ from: point, to: point, mode: z.enum(["foot", "driving"]) });

export const getDirections = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => routeInput.parse(input))
  .handler(async ({ data }) => {
    const { calculateDirections } = await import("./directions.server");
    return calculateDirections(data);
  });
