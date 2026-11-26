import { apiRequest } from "./client";

export interface ImageHistoryRecord {
    id: string;
    original_filename: string;
    content_type: string;
    size_bytes: number;
    status: string;
    model_used: string | null;
    created_at: string;
}

export interface ImageHistoryPage {
    items: ImageHistoryRecord[];
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
}

export interface ImageDeleteResponse {
    message: string;
}

export type ImageVariant = "original" | "processed";

export async function getImageHistory(page = 1, pageSize = 20, signal?: AbortSignal): Promise<ImageHistoryPage> {
    const query = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
    const response = await apiRequest(`/images/history?${query.toString()}`, { method: "GET", signal });
    return (await response.json()) as ImageHistoryPage;
}

export async function getImageDetails(imageId: string, signal?: AbortSignal): Promise<ImageHistoryRecord> {
    const response = await apiRequest(`/images/${encodeURIComponent(imageId)}`, { method: "GET", signal });
    return (await response.json()) as ImageHistoryRecord;
}

export async function getImageAsset(imageId: string, variant: ImageVariant, signal?: AbortSignal): Promise<Blob> {
    const response = await apiRequest(`/images/${encodeURIComponent(imageId)}/${variant}`, { method: "GET", signal });
    return response.blob();
}

export async function deleteImageHistoryRecord(imageId: string): Promise<ImageDeleteResponse> {
    const response = await apiRequest(`/images/${encodeURIComponent(imageId)}`, { method: "DELETE" });
    return (await response.json()) as ImageDeleteResponse;
}
