import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import ImagePreview from "./ImagePreview";
import { useSelectedImage } from "../context/SelectedImageContext";
import Toolbar from "../home/toolbar.tsx";
import Footer from "../home/footer.tsx";



export default function PreviewPage({onLogin, dark, onToggleTheme}: {onLogin: () => void; dark: boolean; onToggleTheme: () => void}) {

    const { imageName } = useParams();
    const navigate = useNavigate();

    const { selectedImage, setSelectedImage } = useSelectedImage();

    const [previewUrl, setPreviewUrl] = useState<string | null>(null);


    useEffect(() => {
        if (!selectedImage) {
            navigate("/", { replace: true });
            return;
        }

        const url = URL.createObjectURL(selectedImage);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setPreviewUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [selectedImage, navigate]);

    if (!selectedImage || !previewUrl) {
        return null;
    }

    const handleReplaceImage = (file: File) => {
        setSelectedImage(file);
        navigate(
            `/workspace/${encodeURIComponent(
                file.name.replace(/\.[^/.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            )}`,
            { replace: true },
        );
    };

    return (
        <>
            <header>
                <Toolbar onLogin={onLogin} dark={dark} onToggleTheme={onToggleTheme}></Toolbar>

            </header>


            <main>

                <ImagePreview
                    image={selectedImage}
                    onReplaceImage={handleReplaceImage}
                    onEditImage={() => navigate(`/edit/${encodeURIComponent(imageName || selectedImage.name)}`)}
                    onRemoveBackground={() => {
                        navigate(`/result/${encodeURIComponent(imageName || "image")}`);
                    }}
                />

            </main>

            <footer>
                <Footer />
            </footer>

        </>
    );
}
