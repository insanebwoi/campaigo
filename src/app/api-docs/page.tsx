"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import { useTheme } from "@/context/ThemeContext";
import Header from "@/components/common/Header";
import Footer from "@/components/common/Footer";
import {
    Code2,
    Key,
    Send,
    Copy,
    Check,
    ChevronRight,
    Book,
    Zap,
    Shield,
    Terminal,
    FileJson,
    Image,
    Type,
    Hash
} from 'lucide-react';

// Code block component with copy functionality
function CodeBlock({ code, language = 'bash', isDark }: { code: string; language?: string; isDark: boolean }) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="relative group">
            <pre className={`${isDark ? 'bg-black/40 text-gray-300' : 'bg-gray-900 text-gray-300'} p-4 rounded-xl overflow-x-auto text-sm font-mono`}>
                <code>{code}</code>
            </pre>
            <button
                onClick={handleCopy}
                className={`absolute top-3 right-3 p-2 ${isDark ? 'bg-white/10 hover:bg-white/20' : 'bg-gray-700 hover:bg-gray-600'} rounded-lg opacity-0 group-hover:opacity-100 transition-opacity`}
            >
                {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4 text-gray-400" />}
            </button>
        </div>
    );
}

// Endpoint card component
function EndpointCard({
    method,
    endpoint,
    description,
    children,
    isDark,
    theme
}: {
    method: 'GET' | 'POST' | 'DELETE' | 'PATCH';
    endpoint: string;
    description: string;
    children: React.ReactNode;
    isDark: boolean;
    theme: any;
}) {
    const [isOpen, setIsOpen] = useState(false);

    const methodColors = {
        GET: isDark ? 'bg-green-500/20 text-green-400 border-green-500/30' : 'bg-green-100 text-green-700 border-green-200',
        POST: isDark ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' : 'bg-blue-100 text-blue-700 border-blue-200',
        DELETE: isDark ? 'bg-red-500/20 text-red-400 border-red-500/30' : 'bg-red-100 text-red-700 border-red-200',
        PATCH: isDark ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' : 'bg-yellow-100 text-yellow-700 border-yellow-200',
    };

    return (
        <div className={`border ${theme.border} rounded-2xl overflow-hidden ${theme.cardSolid} transition-shadow`}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`w-full p-5 flex items-center gap-4 text-left ${theme.cardHover} transition-colors`}
            >
                <span className={`px-3 py-1.5 rounded-lg text-sm font-bold border ${methodColors[method]}`}>
                    {method}
                </span>
                <code className={`${theme.text} font-mono text-sm flex-1`}>{endpoint}</code>
                <ChevronRight className={`w-5 h-5 ${theme.textMuted} transition-transform ${isOpen ? 'rotate-90' : ''}`} />
            </button>
            <div className={`px-5 pb-2 ${theme.textSecondary} text-sm border-t ${theme.border} pt-3 -mt-2`}>
                {description}
            </div>
            {isOpen && (
                <div className={`p-5 border-t ${theme.border} ${isDark ? 'bg-white/[0.02]' : 'bg-gray-50'} space-y-4`}>
                    {children}
                </div>
            )}
        </div>
    );
}

// Parameter table component
function ParamTable({ params, isDark, theme }: { params: { name: string; type: string; required: boolean; description: string }[]; isDark: boolean; theme: any }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className={`border-b ${theme.border}`}>
                        <th className={`text-left py-2 px-3 font-semibold ${theme.text}`}>Parameter</th>
                        <th className={`text-left py-2 px-3 font-semibold ${theme.text}`}>Type</th>
                        <th className={`text-left py-2 px-3 font-semibold ${theme.text}`}>Required</th>
                        <th className={`text-left py-2 px-3 font-semibold ${theme.text}`}>Description</th>
                    </tr>
                </thead>
                <tbody>
                    {params.map((param, i) => (
                        <tr key={i} className={`border-b ${theme.border}`}>
                            <td className="py-2 px-3 font-mono text-purple-500">{param.name}</td>
                            <td className={`py-2 px-3 ${theme.textSecondary}`}>{param.type}</td>
                            <td className="py-2 px-3">
                                {param.required ? (
                                    <span className="text-red-500 text-xs font-semibold">Required</span>
                                ) : (
                                    <span className={`${theme.textMuted} text-xs`}>Optional</span>
                                )}
                            </td>
                            <td className={`py-2 px-3 ${theme.textSecondary}`}>{param.description}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default function ApiDocsPage() {
    const { isDark, theme } = useTheme();

    return (
        <div className={`min-h-screen ${theme.bg} ${theme.text} transition-colors duration-300`}>
            {/* Background */}
            <div className="fixed inset-0 pointer-events-none">
                <div className={`absolute inset-0 ${isDark ? "bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)]" : "bg-[linear-gradient(to_right,#00000008_1px,transparent_1px),linear-gradient(to_bottom,#00000008_1px,transparent_1px)]"} bg-[size:60px_60px]`}></div>
            </div>

            <Header />

            {/* Hero Section */}
            <section className="relative pt-32 pb-16 px-6">
                <div className="max-w-6xl mx-auto">
                    <div className="text-center mb-12">
                        <div className={`inline-flex items-center gap-2 px-4 py-2 ${isDark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-700'} rounded-full text-sm font-medium mb-6`}>
                            <Zap className="w-4 h-4" />
                            RESTful API v1.0
                        </div>
                        <h1 className={`text-4xl md:text-5xl font-bold ${theme.text} mb-4`}>
                            Integrate Campaigo into Your Apps
                        </h1>
                        <p className={`text-xl ${theme.textSecondary} max-w-2xl mx-auto`}>
                            Programmatically create campaign images with our simple and powerful API.
                        </p>
                    </div>

                    {/* Quick Start Cards */}
                    <div className="grid md:grid-cols-3 gap-6 mb-16">
                        <div className={`${theme.cardSolid} rounded-2xl p-6 border ${theme.border}`}>
                            <div className={`w-12 h-12 ${isDark ? 'bg-green-500/10' : 'bg-green-50'} rounded-xl flex items-center justify-center mb-4`}>
                                <Key className="w-6 h-6 text-green-500" />
                            </div>
                            <h3 className={`font-bold ${theme.text} mb-2`}>1. Get API Key</h3>
                            <p className={`${theme.textSecondary} text-sm`}>Create an API key to authenticate your requests.</p>
                        </div>
                        <div className={`${theme.cardSolid} rounded-2xl p-6 border ${theme.border}`}>
                            <div className={`w-12 h-12 ${isDark ? 'bg-blue-500/10' : 'bg-blue-50'} rounded-xl flex items-center justify-center mb-4`}>
                                <Book className="w-6 h-6 text-blue-500" />
                            </div>
                            <h3 className={`font-bold ${theme.text} mb-2`}>2. Get Campaign Info</h3>
                            <p className={`${theme.textSecondary} text-sm`}>Fetch campaign details and required fields.</p>
                        </div>
                        <div className={`${theme.cardSolid} rounded-2xl p-6 border ${theme.border}`}>
                            <div className={`w-12 h-12 ${isDark ? 'bg-purple-500/10' : 'bg-purple-50'} rounded-xl flex items-center justify-center mb-4`}>
                                <Send className="w-6 h-6 text-purple-500" />
                            </div>
                            <h3 className={`font-bold ${theme.text} mb-2`}>3. Generate Images</h3>
                            <p className={`${theme.textSecondary} text-sm`}>Send field values to generate customized images.</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Authentication Section */}
            <section className={`py-12 px-6 ${isDark ? 'bg-white/[0.02]' : 'bg-gray-50'} border-y ${theme.border}`}>
                <div className="max-w-6xl mx-auto">
                    <div className="flex items-center gap-3 mb-6">
                        <Shield className={`w-6 h-6 ${theme.text}`} />
                        <h2 className={`text-2xl font-bold ${theme.text}`}>Authentication</h2>
                    </div>
                    <p className={`${theme.textSecondary} mb-6`}>
                        All API requests require an API key. Include it in the request header:
                    </p>
                    <CodeBlock isDark={isDark} code={`curl -H "x-api-key: cpg_your_api_key_here" https://yoursite.com/api/campaigns/...`} />
                    <p className={`${theme.textMuted} text-sm mt-4`}>
                        Or as a query parameter for GET requests: <code className={`${isDark ? 'bg-white/10' : 'bg-gray-200'} px-2 py-0.5 rounded`}>?api_key=cpg_your_key</code>
                    </p>
                </div>
            </section>

            {/* Endpoints Section */}
            <section className="py-12 px-6">
                <div className="max-w-6xl mx-auto">
                    <div className="flex items-center gap-3 mb-8">
                        <Terminal className={`w-6 h-6 ${theme.text}`} />
                        <h2 className={`text-2xl font-bold ${theme.text}`}>API Endpoints</h2>
                    </div>

                    <div className="space-y-4">
                        {/* Get Campaign */}
                        <EndpointCard
                            method="GET"
                            endpoint="/api/campaigns/{id}"
                            description="Get campaign details and field specifications"
                            isDark={isDark}
                            theme={theme}
                        >
                            <div>
                                <h4 className={`font-semibold ${theme.text} mb-3`}>Path Parameters</h4>
                                <ParamTable isDark={isDark} theme={theme} params={[
                                    { name: 'id', type: 'string', required: true, description: 'Campaign ID' }
                                ]} />
                            </div>
                            <div>
                                <h4 className={`font-semibold ${theme.text} mb-3`}>Example Request</h4>
                                <CodeBlock isDark={isDark} code={`curl -X GET "https://yoursite.com/api/campaigns/abc123" \\
  -H "x-api-key: cpg_your_api_key_here"`} />
                            </div>
                        </EndpointCard>

                        {/* Generate Campaign */}
                        <EndpointCard
                            method="POST"
                            endpoint="/api/campaigns/{id}/generate"
                            description="Generate campaign with custom field values"
                            isDark={isDark}
                            theme={theme}
                        >
                            <div className="grid md:grid-cols-2 gap-6">
                                <div>
                                    <h4 className={`font-semibold ${theme.text} mb-3`}>Request Body</h4>
                                    <CodeBlock isDark={isDark} language="json" code={`{
  "fields": {
    "name": "John Doe",
    "photo": "https://example.com/photo.jpg"
  }
}`} />
                                </div>
                                <div>
                                    <h4 className={`font-semibold ${theme.text} mb-3`}>Response</h4>
                                    <CodeBlock isDark={isDark} language="json" code={`{
  "success": true,
  "prefilledUrl": "https://cpg.io/c?id=abc&field_name=John...",
  "elements": [...]
}`} />
                                </div>
                            </div>
                            <div className="space-y-4">
                                <h4 className={`font-semibold ${theme.text}`}>Implementation Examples</h4>
                                <div className="space-y-4">
                                    <div>
                                        <p className="text-xs font-mono text-blue-500 mb-2">Python (Requests)</p>
                                        <CodeBlock isDark={isDark} code={`import requests

payload = {"fields": {"name": "John", "photo": "https://..."}}
headers = {"x-api-key": "your_key", "Content-Type": "application/json"}
response = requests.post("https://cpg.io/api/campaigns/abc/generate", json=payload, headers=headers)
print(response.json()['prefilledUrl'])`} />
                                    </div>
                                    <div>
                                        <p className="text-xs font-mono text-green-500 mb-2">Node.js (Fetch)</p>
                                        <CodeBlock isDark={isDark} code={`const response = await fetch('https://cpg.io/api/campaigns/abc/generate', {
  method: 'POST',
  headers: { 'x-api-key': 'your_key', 'Content-Type': 'application/json' },
  body: JSON.stringify({ fields: { name: 'John' } })
});
const data = await response.json();`} />
                                    </div>
                                </div>
                            </div>
                        </EndpointCard>

                        {/* Bulk Generate */}
                        <EndpointCard
                            method="POST"
                            endpoint="/api/campaigns/{id}/bulk"
                            description="Bulk generate pre-filled links for multiple recipients"
                            isDark={isDark}
                            theme={theme}
                        >
                            <div>
                                <h4 className={`font-semibold ${theme.text} mb-3`}>Request Body</h4>
                                <CodeBlock isDark={isDark} language="json" code={`{
  "rows": [
    { "name": "Alice", "photo": "https..." },
    { "name": "Bob", "photo": "https..." }
  ]
}`} />
                            </div>
                            <div>
                                <h4 className={`font-semibold ${theme.text} mb-3`}>Response</h4>
                                <CodeBlock isDark={isDark} language="json" code={`{
  "success": true,
  "results": [
    { "prefilledUrl": "...", "fields": { "name": "Alice" } },
    { "prefilledUrl": "...", "fields": { "name": "Bob" } }
  ]
}`} />
                            </div>
                        </EndpointCard>

                        {/* Create API Key */}
                        <EndpointCard
                            method="POST"
                            endpoint="/api/keys"
                            description="Create a new API key"
                            isDark={isDark}
                            theme={theme}
                        >
                            <div>
                                <h4 className={`font-semibold ${theme.text} mb-3`}>Request Body</h4>
                                <ParamTable isDark={isDark} theme={theme} params={[
                                    { name: 'userId', type: 'string', required: true, description: 'Your user ID' },
                                    { name: 'name', type: 'string', required: false, description: 'Name for the API key' }
                                ]} />
                            </div>
                        </EndpointCard>

                        {/* Delete API Key */}
                        <EndpointCard
                            method="DELETE"
                            endpoint="/api/keys"
                            description="Revoke an API key"
                            isDark={isDark}
                            theme={theme}
                        >
                            <div>
                                <h4 className={`font-semibold ${theme.text} mb-3`}>Request Body</h4>
                                <ParamTable isDark={isDark} theme={theme} params={[
                                    { name: 'keyId', type: 'string', required: true, description: 'API key ID to revoke' },
                                    { name: 'userId', type: 'string', required: true, description: 'Your user ID' }
                                ]} />
                            </div>
                        </EndpointCard>
                    </div>
                </div>
            </section>

            {/* Field Types Section */}
            <section className={`py-12 px-6 ${isDark ? 'bg-white/[0.02]' : 'bg-gray-50'} border-t ${theme.border}`}>
                <div className="max-w-6xl mx-auto">
                    <div className="flex items-center gap-3 mb-8">
                        <FileJson className={`w-6 h-6 ${theme.text}`} />
                        <h2 className={`text-2xl font-bold ${theme.text}`}>Field Types</h2>
                    </div>

                    <div className="grid md:grid-cols-3 gap-6">
                        <div className={`${theme.cardSolid} rounded-2xl p-6 border ${theme.border}`}>
                            <div className="flex items-center gap-3 mb-4">
                                <div className={`w-10 h-10 ${isDark ? 'bg-blue-500/10' : 'bg-blue-50'} rounded-xl flex items-center justify-center`}>
                                    <Type className="w-5 h-5 text-blue-500" />
                                </div>
                                <h3 className={`font-bold ${theme.text}`}>Text</h3>
                            </div>
                            <p className={`${theme.textSecondary} text-sm mb-4`}>String value for text elements.</p>
                            <CodeBlock isDark={isDark} language="json" code={`"name": "John Doe"`} />
                        </div>

                        <div className={`${theme.cardSolid} rounded-2xl p-6 border ${theme.border}`}>
                            <div className="flex items-center gap-3 mb-4">
                                <div className={`w-10 h-10 ${isDark ? 'bg-green-500/10' : 'bg-green-50'} rounded-xl flex items-center justify-center`}>
                                    <Hash className="w-5 h-5 text-green-500" />
                                </div>
                                <h3 className={`font-bold ${theme.text}`}>Number</h3>
                            </div>
                            <p className={`${theme.textSecondary} text-sm mb-4`}>Numeric value for number elements.</p>
                            <CodeBlock isDark={isDark} language="json" code={`"score": "100"`} />
                        </div>

                        <div className={`${theme.cardSolid} rounded-2xl p-6 border ${theme.border}`}>
                            <div className="flex items-center gap-3 mb-4">
                                <div className={`w-10 h-10 ${isDark ? 'bg-purple-500/10' : 'bg-purple-50'} rounded-xl flex items-center justify-center`}>
                                    <Image className="w-5 h-5 text-purple-500" />
                                </div>
                                <h3 className={`font-bold ${theme.text}`}>Image</h3>
                            </div>
                            <p className={`${theme.textSecondary} text-sm mb-4`}>URL to the image file.</p>
                            <CodeBlock isDark={isDark} language="json" code={`"photo": "https://..."`} />
                        </div>
                    </div>
                </div>
            </section>

            <Footer />
        </div>
    );
}
