export function createImageSlug(filename: string): string {
    const nameWithoutExtension = filename.replace(/\.[^/.]+$/, "");

    const slug = nameWithoutExtension
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 70)
        .replace(/-+$/g, "");

    return slug || "uploaded-image";
}