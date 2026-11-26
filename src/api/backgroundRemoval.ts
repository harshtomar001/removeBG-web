import { apiRequest } from "./client";

export type BackgroundRemovalResult = {
    blob: Blob;
    imageId: string | null;
    headers: Headers;
};

export async function removeBackground(
    image: File,
    accessToken?: string,

): Promise<BackgroundRemovalResult> {
    const formData = new FormData();

    formData.append("file", image);

    const response = await apiRequest(
        "/api/v1/remove-background",
        {
            method: "POST",
            body: formData,
            accessToken,
        }
    );

    return {
        blob: await response.blob(),
        imageId: response.headers.get("X-Image-ID"),
        headers: response.headers,
    };
}
