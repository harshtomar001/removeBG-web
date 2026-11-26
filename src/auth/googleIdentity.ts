export interface GoogleCredentialResponse {
    credential?: string;
}

export interface GoogleIdentityApi {
    accounts: {
        id: {
            initialize: (configuration: {
                client_id: string;
                callback: (response: GoogleCredentialResponse) => void;
                ux_mode: "popup";
                auto_select: false;
            }) => void;
            renderButton: (
                parent: HTMLElement,
                options: {
                    type: "standard";
                    theme: "filled_black" | "outline";
                    size: "large";
                    text: "continue_with";
                    shape: "rectangular";
                    logo_alignment: "left";
                    width: number;
                },
            ) => void;
        };
    };
}

declare global {
    interface Window {
        google?: GoogleIdentityApi;
    }
}

const GIS_SCRIPT_URL = "https://accounts.google.com/gsi/client";
let scriptLoadPromise: Promise<GoogleIdentityApi> | null = null;
let initializedClientId: string | null = null;
let credentialHandler: ((response: GoogleCredentialResponse) => void) | null = null;

export function initializeGoogleIdentity(
    google: GoogleIdentityApi,
    clientId: string,
    onCredential: (response: GoogleCredentialResponse) => void,
): () => void {
    credentialHandler = onCredential;

    if (initializedClientId !== clientId) {
        google.accounts.id.initialize({
            client_id: clientId,
            ux_mode: "popup",
            auto_select: false,
            callback: (response) => credentialHandler?.(response),
        });
        initializedClientId = clientId;
    }

    return () => {
        if (credentialHandler === onCredential) credentialHandler = null;
    };
}

export function loadGoogleIdentityServices(): Promise<GoogleIdentityApi> {
    if (window.google) return Promise.resolve(window.google);
    if (scriptLoadPromise) return scriptLoadPromise;

    scriptLoadPromise = new Promise<GoogleIdentityApi>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = GIS_SCRIPT_URL;
        script.async = true;
        script.defer = true;
        script.onload = () => {
            script.onload = null;
            script.onerror = null;
            if (window.google) {
                resolve(window.google);
            } else {
                scriptLoadPromise = null;
                reject(new Error("Google Identity Services did not initialize."));
            }
        };
        script.onerror = () => {
            script.onload = null;
            script.onerror = null;
            script.remove();
            scriptLoadPromise = null;
            reject(new Error("Google Identity Services failed to load."));
        };
        document.head.appendChild(script);
    });

    return scriptLoadPromise;
}
