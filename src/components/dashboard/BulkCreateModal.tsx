"use client";

import React, { useState, useRef } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { Campaign } from '@/types';
import { X, Upload, FileText, Check, Download, AlertCircle, Loader2, ArrowRight, Table } from 'lucide-react';
import StandardModal from '@/components/common/StandardModal';
import toast from 'react-hot-toast';

interface BulkCreateModalProps {
    isOpen: boolean;
    onClose: () => void;
    campaigns: Campaign[];
}

export default function BulkCreateModal({ isOpen, onClose, campaigns }: BulkCreateModalProps) {
    const { isDark, theme } = useTheme();
    const [step, setStep] = useState(1);
    const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
    const [csvData, setCsvData] = useState<any[]>([]);
    const [headers, setHeaders] = useState<string[]>([]);
    const [mapping, setMapping] = useState<Record<string, string>>({});
    const [isProcessing, setIsProcessing] = useState(false);
    const [results, setResults] = useState<{ prefilledUrl: string; fields: any }[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.name.endsWith('.csv')) {
            toast.error('Please upload a valid CSV file');
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            const text = event.target?.result as string;
            const rows = text.split('\n').filter(row => row.trim());
            if (rows.length < 2) {
                toast.error('CSV file is empty or missing data');
                return;
            }

            const rawHeaders = rows[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
            const data = rows.slice(1).map(row => {
                const values = row.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
                const obj: any = {};
                rawHeaders.forEach((header, i) => {
                    obj[header] = values[i];
                });
                return obj;
            });

            setHeaders(rawHeaders);
            setCsvData(data);

            // Auto-mapping
            const fieldNames = selectedCampaign?.elements
                ?.filter(el => el.fieldName)
                .map(el => el.fieldName!) || [];

            const newMapping: Record<string, string> = {};
            fieldNames.forEach(field => {
                const match = rawHeaders.find(h => h.toLowerCase() === field.toLowerCase());
                if (match) newMapping[field] = match;
            });

            setMapping(newMapping);
            setStep(3);
        };
        reader.readAsText(file);
    };

    const handleProcess = async () => {
        if (!selectedCampaign) return;
        setIsProcessing(true);

        try {
            // For UI purposes, we simulate a small delay or call our new endpoint if we had the key
            // But since this is from the UI, we can just generate the URLs locally
            const baseUrl = window.location.origin;
            const bulkResults = csvData.map(row => {
                const prefilledParams = new URLSearchParams();
                prefilledParams.set('id', selectedCampaign.id);

                Object.entries(mapping).forEach(([field, csvHeader]) => {
                    const value = row[csvHeader];
                    if (value) prefilledParams.set(`field_${field}`, value);
                });

                return {
                    prefilledUrl: `${baseUrl}/c?${prefilledParams.toString()}`,
                    fields: row
                };
            });

            setResults(bulkResults);
            setStep(4);
            toast.success(`Generated ${bulkResults.length} links!`);
        } catch (error) {
            console.error(error);
            toast.error('Failed to process bulk request');
        } finally {
            setIsProcessing(false);
        }
    };

    const downloadResults = () => {
        const csvContent = [
            ['Link', ...headers].join(','),
            ...results.map(r => [
                `"${r.prefilledUrl}"`,
                ...headers.map(h => `"${r.fields[h] || ''}"`)
            ].join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `bulk_links_${selectedCampaign?.name || 'campaign'}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const getCampaignFields = () => {
        if (!selectedCampaign) return [];
        const fields = new Set<string>();
        selectedCampaign.elements?.forEach(el => {
            if (el.fieldName) fields.add(el.fieldName);
        });
        return Array.from(fields);
    };

    return (
        <StandardModal
            isOpen={isOpen}
            onClose={onClose}
            title="Bulk Campaign Creation"
            maxWidth="max-w-3xl"
        >
            <div className="space-y-6">
                {/* Stepper */}
                <div className="flex items-center justify-between mb-8 px-4">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="flex items-center flex-1 last:flex-none">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${step >= i ? 'bg-amber-500 text-white' : `${isDark ? 'bg-white/10' : 'bg-gray-100'} ${theme.textMuted}`
                                }`}>
                                {step > i ? <Check className="w-4 h-4" /> : i}
                            </div>
                            {i < 4 && (
                                <div className={`h-1 flex-1 mx-2 rounded-full ${step > i ? 'bg-amber-500' : isDark ? 'bg-white/10' : 'bg-gray-100'
                                    }`} />
                            )}
                        </div>
                    ))}
                </div>

                {/* Step 1: Select Template */}
                {step === 1 && (
                    <div className="space-y-4">
                        <div className="text-center mb-6">
                            <h3 className={`text-xl font-bold ${theme.text}`}>Select a Template</h3>
                            <p className={theme.textMuted}>Choose which campaign design you want to use for bulk creation.</p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto p-1">
                            {campaigns.map(camp => (
                                <button
                                    key={camp.id}
                                    onClick={() => { setSelectedCampaign(camp); setStep(2); }}
                                    className={`flex items-center gap-4 p-4 rounded-2xl border transition-all text-left ${selectedCampaign?.id === camp.id
                                            ? 'border-amber-500 bg-amber-500/5'
                                            : `${theme.border} hover:border-amber-500/50 ${theme.bgSecondary}`
                                        }`}
                                >
                                    <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100">
                                        <img src={camp.baseImageUrl} alt="" className="w-full h-full object-cover" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className={`font-bold ${theme.text} truncate`}>{camp.name || 'Untitled'}</p>
                                        <p className={`text-xs ${theme.textMuted}`}>{camp.elements?.filter(e => e.fieldName).length} dynamic fields</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Step 2: Upload CSV */}
                {step === 2 && (
                    <div className="space-y-6">
                        <div className="text-center">
                            <h3 className={`text-xl font-bold ${theme.text}`}>Upload Your Data</h3>
                            <p className={theme.textMuted}>Upload a CSV file containing the information for your recipients.</p>
                        </div>

                        <div
                            onClick={() => fileInputRef.current?.click()}
                            className={`border-2 border-dashed ${theme.border} rounded-3xl p-12 flex flex-col items-center justify-center cursor-pointer hover:border-amber-500 hover:bg-amber-500/5 transition-all group`}
                        >
                            <div className={`w-16 h-16 rounded-2xl ${isDark ? 'bg-white/5' : 'bg-gray-50'} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                                <Upload className={`w-8 h-8 ${theme.textMuted}`} />
                            </div>
                            <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
                            <p className={`font-bold ${theme.text}`}>Click to upload CSV</p>
                            <p className={`text-sm ${theme.textMuted} mt-1`}>Maximum 5,000 rows supported</p>
                        </div>

                        <div className={`p-4 rounded-2xl ${isDark ? 'bg-blue-500/5' : 'bg-blue-50'} border ${isDark ? 'border-blue-500/20' : 'border-blue-100'} flex gap-3`}>
                            <AlertCircle className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                            <p className="text-sm text-blue-600 dark:text-blue-400">
                                Tip: The CSV columns should ideally match the field names in your template (e.g., "Name", "Position") for automatic matching.
                            </p>
                        </div>

                        <button onClick={() => setStep(1)} className={`w-full py-3 ${theme.textSecondary} hover:${theme.text}`}>
                            Go Back
                        </button>
                    </div>
                )}

                {/* Step 3: Map Fields */}
                {step === 3 && (
                    <div className="space-y-6">
                        <div className="text-center">
                            <h3 className={`text-xl font-bold ${theme.text}`}>Map Your Fields</h3>
                            <p className={theme.textMuted}>Link your CSV columns to the dynamic fields in your template.</p>
                        </div>

                        <div className="space-y-4">
                            {getCampaignFields().map(field => (
                                <div key={field} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 p-4 rounded-2xl border {theme.border} bg-gray-50/50 dark:bg-white/[0.02]">
                                    <div className="flex-1">
                                        <p className={`font-bold ${theme.text}`}>{field}</p>
                                        <p className={`text-xs ${theme.textMuted}`}>Template Field</p>
                                    </div>
                                    <ArrowRight className={`hidden sm:block w-4 h-4 ${theme.textMuted}`} />
                                    <div className="flex-1">
                                        <select
                                            value={mapping[field] || ''}
                                            onChange={(e) => setMapping({ ...mapping, [field]: e.target.value })}
                                            className={`w-full p-2.5 rounded-xl border ${theme.border} ${theme.bgSecondary} ${theme.text} text-sm focus:border-amber-500 outline-none`}
                                        >
                                            <option value="">-- Don't Map --</option>
                                            {headers.map(h => (
                                                <option key={h} value={h}>{h}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="flex gap-3">
                            <button onClick={() => setStep(2)} className={`flex-1 py-4 px-6 rounded-2xl border ${theme.border} ${theme.text} font-bold hover:bg-gray-50 dark:hover:bg-white/5 transition-all`}>
                                Back
                            </button>
                            <button
                                onClick={handleProcess}
                                disabled={isProcessing}
                                className={`flex-[2] py-4 px-6 rounded-2xl ${theme.button} ${theme.buttonHover} font-bold shadow-xl flex items-center justify-center gap-2 transition-all`}
                            >
                                {isProcessing ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        Generate {csvData.length} Links
                                        <ArrowRight className="w-5 h-5" />
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                )}

                {/* Step 4: Results */}
                {step === 4 && (
                    <div className="space-y-6">
                        <div className="text-center">
                            <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Check className="w-8 h-8 text-green-500" />
                            </div>
                            <h3 className={`text-xl font-bold ${theme.text}`}>Links Generated!</h3>
                            <p className={theme.textMuted}>Successfully generated {results.length} personalized links.</p>
                        </div>

                        <div className={`border ${theme.border} rounded-2xl overflow-hidden`}>
                            <div className={`bg-gray-50 dark:bg-white/5 p-3 flex border-b ${theme.border}`}>
                                <FileText className="w-4 h-4 text-amber-500 mr-2" />
                                <span className="text-xs font-bold uppercase tracking-wider">Preview (First 5 records)</span>
                            </div>
                            <div className="max-h-[300px] overflow-y-auto">
                                <table className="w-full text-sm">
                                    <thead className={`sticky top-0 ${theme.bgSecondary} border-b ${theme.border}`}>
                                        <tr>
                                            <th className={`text-left p-3 font-semibold ${theme.text}`}>Status</th>
                                            <th className={`text-left p-3 font-semibold ${theme.text}`}>Recipient</th>
                                            <th className={`text-left p-3 font-semibold ${theme.text}`}>Link</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                                        {results.slice(0, 5).map((res, i) => (
                                            <tr key={i}>
                                                <td className="p-3">
                                                    <span className="flex items-center gap-1 text-green-500 text-xs font-medium">
                                                        <Check className="w-3 h-3" /> Ready
                                                    </span>
                                                </td>
                                                <td className={`p-3 ${theme.textSecondary}`}>
                                                    {Object.values(res.fields)[0] as string || `Row ${i + 1}`}
                                                </td>
                                                <td className="p-3">
                                                    <button
                                                        onClick={() => { navigator.clipboard.writeText(res.prefilledUrl); toast.success('Copied!'); }}
                                                        className="text-amber-500 hover:text-amber-600 transition-colors"
                                                    >
                                                        Copy URL
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="flex gap-3">
                            <button onClick={onClose} className={`flex-1 py-4 px-6 rounded-2xl border ${theme.border} ${theme.text} font-bold hover:bg-gray-50 dark:hover:bg-white/5 transition-all`}>
                                Close
                            </button>
                            <button
                                onClick={downloadResults}
                                className={`flex-[2] py-4 px-6 rounded-2xl ${theme.button} ${theme.buttonHover} font-bold shadow-xl flex items-center justify-center gap-2 transition-all`}
                            >
                                <Download className="w-5 h-5" />
                                Download CSV with Links
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </StandardModal>
    );
}
