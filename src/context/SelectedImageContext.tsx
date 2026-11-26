/* eslint-disable react-refresh/only-export-components */
import {
    createContext,
    useContext,
    useState,
    type ReactNode,
} from "react";
import { saveEditorImage } from "../utils/editorImageStorage";

interface SelectedImageContextType {
    selectedImage: File | null;
    setSelectedImage: (file: File | null) => void;
    processedImage: Blob | null;
    setProcessedImage: (image: Blob | null) => void;
    processedImageId: string | null;
    setProcessedImageId: (imageId: string | null) => void;
}

const SelectedImageContext =
    createContext<SelectedImageContextType | undefined>(undefined);

export function SelectedImageProvider({
                                          children,
                                      }: {
    children: ReactNode;
}) {
    const [selectedImage, setSelectedImageState] = useState<File | null>(null);
    const [processedImage, setProcessedImageState] = useState<Blob | null>(null);
    const [processedImageId, setProcessedImageId] = useState<string | null>(null);

    const setProcessedImage = (image: Blob | null) => {
        setProcessedImageState(image);
        void saveEditorImage("processed", image);
    };
    const setSelectedImage = (file: File | null) => {
        setSelectedImageState(file);
        void saveEditorImage("selected", file);
        setProcessedImage(null);
        setProcessedImageId(null);
    };

    return (
        <SelectedImageContext.Provider
            value={{
                selectedImage,
                setSelectedImage,
                processedImage,
                setProcessedImage,
                processedImageId,
                setProcessedImageId,
            }}
        >
            {children}
        </SelectedImageContext.Provider>
    );
}

export function useSelectedImage() {
    const context = useContext(SelectedImageContext);

    if (!context) {
        throw new Error(
            "useSelectedImage must be used inside SelectedImageProvider"
        );
    }

    return context;
}
