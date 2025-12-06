"use client";

import { useState, useEffect } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { db } from "@/lib/firebase";
import { collection, addDoc, getDocs, deleteDoc, doc } from "firebase/firestore";
import { uploadToStorage } from "@/lib/storage";
import { Template } from "@/types";
import toast from "react-hot-toast";

export default function GalleryManager() {
    const [templates, setTemplates] = useState<Template[]>([]);
    const [uploading, setUploading] = useState(false);
    const [name, setName] = useState("");

    const fetchTemplates = async () => {
        const querySnapshot = await getDocs(collection(db, "gallery"));
        const temps: Template[] = [];
        querySnapshot.forEach((doc) => {
            temps.push({ id: doc.id, ...doc.data() } as Template);
        });
        setTemplates(temps);
    };

    useEffect(() => {
        fetchTemplates();
    }, []);

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setUploading(true);
            const file = e.target.files[0];
            try {
                const result = await uploadToStorage(file, "/templates/");

                await addDoc(collection(db, "gallery"), {
                    imageUrl: result.url,
                    name: name || file.name,
                    createdAt: Date.now(),
                });

                toast.success("Template uploaded!");
                setName("");
                fetchTemplates();
            } catch (error) {
                console.error("Upload error:", error);
                toast.error("Failed to upload template");
            } finally {
                setUploading(false);
            }
        }
    };

    const handleDelete = async (id: string) => {
        if (confirm("Are you sure you want to delete this template?")) {
            try {
                await deleteDoc(doc(db, "gallery", id));
                toast.success("Template deleted");
                fetchTemplates();
            } catch (error) {
                toast.error("Failed to delete template");
            }
        }
    };

    return (
        <ProtectedRoute requireAdmin={true}>
            <div className="min-h-screen bg-gray-100 p-8">
                <h1 className="text-3xl font-bold mb-8 text-gray-900">Gallery Manager</h1>

                <div className="bg-white p-6 rounded-xl shadow-md mb-8">
                    <h2 className="text-xl font-semibold mb-4">Upload New Template</h2>
                    <div className="flex gap-4 items-end">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Template Name</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="border rounded p-2 w-64"
                                placeholder="e.g. Summer Sale"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Image File</label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleUpload}
                                disabled={uploading}
                                className="block w-full text-sm text-gray-500
                  file:mr-4 file:py-2 file:px-4
                  file:rounded-full file:border-0
                  file:text-sm file:font-semibold
                  file:bg-blue-50 file:text-blue-700
                  hover:file:bg-blue-100"
                            />
                        </div>
                        {uploading && <span className="text-blue-600">Uploading...</span>}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    {templates.map((temp) => (
                        <div key={temp.id} className="bg-white rounded-lg shadow overflow-hidden">
                            <img src={temp.imageUrl} alt={temp.name} className="w-full h-48 object-cover" />
                            <div className="p-4 flex justify-between items-center">
                                <span className="font-medium">{temp.name}</span>
                                <button
                                    onClick={() => handleDelete(temp.id)}
                                    className="text-red-500 hover:text-red-700 text-sm"
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </ProtectedRoute>
    );
}
