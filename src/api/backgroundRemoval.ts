import { ApiError, apiRequest } from "./client";

export type BackgroundRemovalJobStatus =
    | "pending"
    | "queued"
    | "processing"
    | "completed"
    | "failed";

export type JobSubmissionResponse = {
    job_id: string;
    status: BackgroundRemovalJobStatus;
    access_token?: string;
};

export type JobStatusResponse = {
    job_id: string;
    status: BackgroundRemovalJobStatus;
    created_at: string;
    updated_at: string;
    image_id?: string | null;
    result_url?: string | null;
    detail?: string | null;
};

export type BackgroundRemovalResult = {
    blob: Blob;
    imageId: string | null;
    headers: Headers;
};

export type RemoveBackgroundOptions = {
    accessToken?: string;
    signal?: AbortSignal;
    onStatusChange?: (status: BackgroundRemovalJobStatus) => void;
};

const INITIAL_POLL_INTERVAL_MS = 1000;
const MAX_POLL_INTERVAL_MS = 4000;
const BACKOFF_MULTIPLIER = 1.5;
const MAX_POLL_DURATION_MS = 5 * 60 * 1000;
const MAX_TRANSIENT_POLL_ERRORS = 3;

function waitWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
    if (signal?.aborted) {
        return Promise.reject(new DOMException("Aborted", "AbortError"));
    }
    return new Promise((resolve, reject) => {
        const onAbort = () => {
            window.clearTimeout(timer);
            reject(new DOMException("Aborted", "AbortError"));
        };
        const timer = window.setTimeout(() => {
            signal?.removeEventListener("abort", onAbort);
            resolve();
        }, ms);
        signal?.addEventListener("abort", onAbort, { once: true });
    });
}

export async function submitBackgroundRemovalJob(
    image: File,
    accessToken?: string,
    signal?: AbortSignal,
): Promise<JobSubmissionResponse> {
    const formData = new FormData();
    formData.append("file", image);

    const response = await apiRequest("/api/v1/remove-background", {
        method: "POST",
        body: formData,
        accessToken,
        signal,
    });

    return (await response.json()) as JobSubmissionResponse;
}

export async function getBackgroundRemovalJobStatus(
    jobId: string,
    guestToken?: string,
    accessToken?: string,
    signal?: AbortSignal,
): Promise<JobStatusResponse> {
    const headers = guestToken ? { "X-Job-Token": guestToken } : undefined;
    const response = await apiRequest(`/api/v1/jobs/${encodeURIComponent(jobId)}`, {
        method: "GET",
        headers,
        accessToken,
        signal,
    });

    return (await response.json()) as JobStatusResponse;
}

export async function fetchBackgroundRemovalJobResult(
    resultUrl: string,
    guestToken?: string,
    accessToken?: string,
    signal?: AbortSignal,
): Promise<BackgroundRemovalResult> {
    const headers = guestToken ? { "X-Job-Token": guestToken } : undefined;
    const response = await apiRequest(resultUrl, {
        method: "GET",
        headers,
        accessToken,
        signal,
    });

    return {
        blob: await response.blob(),
        imageId: response.headers.get("X-Image-ID"),
        headers: response.headers,
    };
}

export async function removeBackground(
    image: File,
    optionsOrToken?: RemoveBackgroundOptions | string,
): Promise<BackgroundRemovalResult> {
    const options: RemoveBackgroundOptions =
        typeof optionsOrToken === "string"
            ? { accessToken: optionsOrToken }
            : optionsOrToken ?? {};

    const { accessToken, signal, onStatusChange } = options;

    const submission = await submitBackgroundRemovalJob(image, accessToken, signal);
    const guestToken = submission.access_token;
    onStatusChange?.(submission.status);

    const startedAt = Date.now();
    let pollDelayMs = INITIAL_POLL_INTERVAL_MS;
    let consecutiveTransientErrors = 0;

    while (true) {
        if (signal?.aborted) {
            throw new DOMException("Aborted", "AbortError");
        }
        if (Date.now() - startedAt > MAX_POLL_DURATION_MS) {
            console.error("Background removal polling timed out", {
                jobId: submission.job_id,
                category: "polling_timeout",
            });
            throw new Error("Background removal timed out. Please try again.");
        }

        await waitWithSignal(pollDelayMs, signal);

        let statusResponse: JobStatusResponse;
        try {
            statusResponse = await getBackgroundRemovalJobStatus(
                submission.job_id,
                guestToken,
                accessToken,
                signal,
            );
            consecutiveTransientErrors = 0;
        } catch (error) {
            if (error instanceof DOMException && error.name === "AbortError") {
                throw error;
            }
            if (error instanceof ApiError && error.category === "http_error") {
                throw error;
            }
            consecutiveTransientErrors += 1;
            if (consecutiveTransientErrors >= MAX_TRANSIENT_POLL_ERRORS) {
                throw new Error(
                    "Lost connection while checking processing status. Please try again.",
                    { cause: error },
                );
            }
            pollDelayMs = Math.min(MAX_POLL_INTERVAL_MS, Math.round(pollDelayMs * BACKOFF_MULTIPLIER));
            continue;
        }

        onStatusChange?.(statusResponse.status);

        if (statusResponse.status === "completed") {
            const resultUrl =
                statusResponse.result_url || `/api/v1/jobs/${encodeURIComponent(submission.job_id)}/result`;
            const result = await fetchBackgroundRemovalJobResult(
                resultUrl,
                guestToken,
                accessToken,
                signal,
            );
            return {
                ...result,
                imageId: result.imageId ?? statusResponse.image_id ?? null,
            };
        }

        if (statusResponse.status === "failed") {
            console.error("Background removal job failed", {
                jobId: submission.job_id,
                category: "job_failed",
            });
            throw new Error(
                statusResponse.detail || "Background removal failed. Please try again.",
            );
        }

        pollDelayMs = Math.min(MAX_POLL_INTERVAL_MS, Math.round(pollDelayMs * BACKOFF_MULTIPLIER));
    }
}
