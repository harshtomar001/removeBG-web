const API_BASE_URL = "http://127.0.0.1:8000/api/v1";

export async function apiRequest(
    endpoint: string,
    options: RequestInit = {}
): Promise<Response> {
    const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        options
    );

    if (!response.ok) {
        let message = `Request failed with status ${response.status}`;

        try {
            const errorData = await response.json();

            if (errorData.detail) {
                message = errorData.detail;
            }
        } catch {
            // Keep the default error message if the response isn't JSON.
        }

        throw new Error(message);
    }

    return response;
}