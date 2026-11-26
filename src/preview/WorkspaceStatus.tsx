import { CheckCircle2, Image, Sparkles } from "lucide-react";

export default function WorkspaceStatus({ view, processing = false }: { view: "workspace" | "result"; processing?: boolean }) {
    const result = view === "result";
    const Icon = result ? CheckCircle2 : processing ? Sparkles : Image;
    const title = result ? "Background removed" : processing ? "Removing background" : "Image ready";
    const description = result
        ? "Review your transparent cutout and choose an export."
        : processing ? "Your image is being processed." : "Review the image details before removing its background.";

    return <div className={`workspace-context ${result ? "is-result" : "is-workspace"}`} role="status">
        <span className="workspace-context-icon"><Icon size={17} /></span>
        <span className="workspace-context-copy"><strong>{title}</strong><span>{description}</span></span>
    </div>;
}
