import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { projectsLoader } from "./loaders/projects";

const projects = defineCollection({
  loader: projectsLoader(),
  schema: ({ image }) => {
    const block = {
      tags: z.array(z.enum(["noPrint", "printOnly"])).default([]),
      customClasses: z.array(z.string()).default([]),
    };
    const type = z.enum(["dev", "films", "photos", "more"]);

    return z.object({
      legacyId: z.number().optional(),
      name: z.string(),
      type,
      description: z.string().optional(),
      favorite: z.number(),
      url: z.string().optional(),
      link: z
        .object({ icon: image(), text: z.string(), url: z.url() })
        .optional(),
      cover: z.discriminatedUnion("type", [
        z.object({ type: z.literal("image"), value: image() }),
        z.object({ type: z.literal("icon"), value: image() }),
        z.object({ type: z.literal("text"), value: z.string() }),
        z.object({ type: z.literal("favicon") }),
      ]),
      cardFields: z
        .array(
          z.object({
            type: z.enum(["key", "last-commit", "last-release"]),
            key: z.string(),
            value: z.string(),
          }),
        )
        .default([]),
      contentBlocks: z
        .array(
          z.discriminatedUnion("type", [
            z.object({ ...block, type: z.literal("text"), value: z.string() }),
            z.object({ ...block, type: z.literal("quote"), value: z.string() }),
            z.object({ ...block, type: z.literal("image"), value: image() }),
            z.object({
              ...block,
              type: z.literal("images"),
              value: z.array(image()),
            }),
            z.object({
              ...block,
              type: z.literal("youtube"),
              value: z.string(),
            }),
            z.object({
              ...block,
              type: z.literal("related"),
              value: z.object({
                types: z.array(type),
                optIds: z.array(z.string()).default([]),
              }),
            }),
          ]),
        )
        .default([]),
    });
  },
});

export const collections = { projects };
