import { existsSync, readdirSync } from "node:fs";
import { join, parse } from "node:path";
import { fileURLToPath } from "node:url";
import { glob, type Loader } from "astro/loaders";

const ASSETS = "../../assets/projects";
const IMAGE = /\.(avif|gif|jpe?g|png|svg|webp)$/i;

const listImages = (dir: string) =>
    existsSync(dir)
        ? readdirSync(dir)
              .filter((file) => IMAGE.test(file))
              .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
        : [];

export function projectsLoader(): Loader {
    const loader = glob({ base: "./src/content/projects", pattern: "*.json" });

    return {
        name: "projects-loader",
        async load(context) {
            const { config, watcher, logger } = context;
            const assetsDir = fileURLToPath(
                new URL("assets/projects/", config.srcDir),
            );
            const imagesDir = join(assetsDir, "images");
            const coversDir = join(assetsDir, "cover");

            const resolve = (id: string, path: string) =>
                path.replace(/^@\//, `${ASSETS}/images/${id}/`);

            const resolveAll = (id: string, paths: string[]) =>
                paths.flatMap((path) => {
                    if (path !== "@/*") return resolve(id, path);

                    const images = listImages(join(imagesDir, id));
                    if (images.length === 0)
                        throw new Error(
                            `${id}: "@/*" found no image in assets/projects/images/${id}`,
                        );
                    return images
                        .filter((image) => !paths.includes(`@/${image}`))
                        .map((image) => resolve(id, `@/${image}`));
                });

            const resolveCover = (id: string, path?: string) => {
                if (path) return resolve(id, path);

                const cover = listImages(coversDir).find(
                    (file) => parse(file).name === id,
                );
                if (!cover)
                    throw new Error(
                        `${id}: no cover found, expected assets/projects/cover/${id}.<ext>`,
                    );
                return `${ASSETS}/cover/${cover}`;
            };

            const resolveImages = (id: string, data: any) => ({
                ...data,
                cover:
                    data.cover?.type === "image"
                        ? {
                              ...data.cover,
                              value: resolveCover(id, data.cover.value),
                          }
                        : data.cover,
                contentBlocks: data.contentBlocks?.map((block: any) => {
                    if (block.type === "images")
                        return { ...block, value: resolveAll(id, block.value) };
                    if (block.type === "image")
                        return { ...block, value: resolve(id, block.value) };
                    return block;
                }),
            });

            const loaderContext: typeof context = {
                ...context,
                parseData: (props) =>
                    context.parseData({
                        ...props,
                        data: resolveImages(props.id, props.data) as any,
                    }),
                // Entries are cached by digest: adding or removing an image must change it
                generateDigest: (data) =>
                    context.generateDigest(
                        JSON.stringify([
                            data,
                            readdirSync(assetsDir, { recursive: true }).sort(),
                        ]),
                    ),
            };

            await loader.load(loaderContext);

            const onImageChange = async (path: string) => {
                if (!path.startsWith(imagesDir) && !path.startsWith(coversDir))
                    return;
                try {
                    await loader.load({ ...loaderContext, watcher: undefined });
                } catch (error) {
                    logger.error((error as Error).message);
                }
            };
            watcher?.on("add", onImageChange);
            watcher?.on("unlink", onImageChange);
        },
    };
}
