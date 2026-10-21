import { apiRequest } from "./client";

export async function removeBackground(
    image: File
): Promise<Blob> {
    const formData = new FormData();

    formData.append("file", image);

    const response = await apiRequest(
        "/remove-background",
        {
            method: "POST",
            body: formData,
        }
    );

    return response.blob();
}