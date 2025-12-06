"use client";

import React, { useState } from 'react';
import Link from 'next/link';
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
    ArrowLeft,
    Terminal,
    FileJson,
    Image,
    Type,
    Hash
} from 'lucide-react';

// Code block component with copy functionality
function CodeBlock({ code, language = 'bash' }: { code: string; language?: string }) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="relative group">
            <pre className="bg-[#1A1D26] text-gray-300 p-4 rounded-xl overflow-x-auto text-sm font-mono">
                <code>{code}</code>
            </pre>
            <button
                onClick={handleCopy}
                className="absolute top-3 right-3 p-2 bg-gray-700 hover:bg-gray-600 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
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
    children
}: {
    method: 'GET' | 'POST' | 'DELETE' | 'PATCH';
    endpoint: string;
    description: string;
    children: React.ReactNode;
}) {
    const [isOpen, setIsOpen] = useState(false);

    const methodColors = {
        GET: 'bg-green-100 text-green-700 border-green-200',
        POST: 'bg-blue-100 text-blue-700 border-blue-200',
        DELETE: 'bg-red-100 text-red-700 border-red-200',
        PATCH: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    };

    return (
        <div className="border border-gray-200 rounded-2xl overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full p-5 flex items-center gap-4 text-left hover:bg-gray-50 transition-colors"
            >
                <span className={`px-3 py-1.5 rounded-lg text-sm font-bold border ${methodColors[method]}`}>
                    {method}
                </span>
                <code className="text-gray-800 font-mono text-sm flex-1">{endpoint}</code>
                <ChevronRight className={`w-5 h-5 text-gray-400 transition-transform ${isOpen ? 'rotate-90' : ''}`} />
            </button>
            <div className="px-5 pb-2 text-gray-600 text-sm border-t border-gray-100 pt-3 -mt-2">
                {description}
            </div>
            {isOpen && (
                <div className="p-5 border-t border-gray-100 bg-gray-50 space-y-4">
                    {children}
                </div>
            )}
        </div>
    );
}

// Parameter table component
function ParamTable({ params }: { params: { name: string; type: string; required: boolean; description: string }[] }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b border-gray-200">
                        <th className="text-left py-2 px-3 font-semibold text-gray-700">Parameter</th>
                        <th className="text-left py-2 px-3 font-semibold text-gray-700">Type</th>
                        <th className="text-left py-2 px-3 font-semibold text-gray-700">Required</th>
                        <th className="text-left py-2 px-3 font-semibold text-gray-700">Description</th>
                    </tr>
                </thead>
                <tbody>
                    {params.map((param, i) => (
                        <tr key={i} className="border-b border-gray-100">
                            <td className="py-2 px-3 font-mono text-purple-600">{param.name}</td>
                            <td className="py-2 px-3 text-gray-600">{param.type}</td>
                            <td className="py-2 px-3">
                                {param.required ? (
                                    <span className="text-red-500 text-xs font-semibold">Required</span>
                                ) : (
                                    <span className="text-gray-400 text-xs">Optional</span>
                                )}
                            </td>
                            <td className="py-2 px-3 text-gray-600">{param.description}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default function ApiDocsPage() {
    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
            {/* Header */}
            <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-gray-100">
                <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link href="/" className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
                            <ArrowLeft className="w-5 h-5 text-gray-600" />
                        </Link>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-[#1A1D26] rounded-xl flex items-center justify-center">
                                <Code2 className="w-5 h-5 text-amber-400" />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold text-[#1A1D26]">API Documentation</h1>
                                <p className="text-sm text-gray-500">Campaigo REST API</p>
                            </div>
                        </div>
                    </div>
                    <Link
                        href="/dashboard"
                        className="px-4 py-2 bg-[#1A1D26] text-white rounded-xl font-medium hover:bg-[#2A2D36] transition-colors"
                    >
                        Dashboard
                    </Link>
                </div>
            </header>

            {/* Hero Section */}
            <section className="py-16 px-6">
                <div className="max-w-6xl mx-auto">
                    <div className="text-center mb-12">
                        <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-100 text-amber-700 rounded-full text-sm font-medium mb-6">
                            <Zap className="w-4 h-4" />
                            RESTful API v1.0
                        </div>
                        <h2 className="text-4xl font-bold text-[#1A1D26] mb-4">
                            Integrate Campaigo into Your Apps
                        </h2>
                        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                            Programmatically create campaign images with our simple and powerful API.
                        </p>
                    </div>

                    {/* Quick Start Cards */}
                    <div className="grid md:grid-cols-3 gap-6 mb-16">
                        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
                            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mb-4">
                                <Key className="w-6 h-6 text-green-600" />
                            </div>
                            <h3 className="font-bold text-[#1A1D26] mb-2">1. Get API Key</h3>
                            <p className="text-gray-600 text-sm">Create an API key to authenticate your requests.</p>
                        </div>
                        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
                            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mb-4">
                                <Book className="w-6 h-6 text-blue-600" />
                            </div>
                            <h3 className="font-bold text-[#1A1D26] mb-2">2. Get Campaign Info</h3>
                            <p className="text-gray-600 text-sm">Fetch campaign details and required fields.</p>
                        </div>
                        <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
                            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mb-4">
                                <Send className="w-6 h-6 text-purple-600" />
                            </div>
                            <h3 className="font-bold text-[#1A1D26] mb-2">3. Generate Images</h3>
                            <p className="text-gray-600 text-sm">Send field values to generate customized images.</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Authentication Section */}
            <section className="py-12 px-6 bg-gray-50 border-y border-gray-200">
                <div className="max-w-6xl mx-auto">
                    <div className="flex items-center gap-3 mb-6">
                        <Shield className="w-6 h-6 text-[#1A1D26]" />
                        <h2 className="text-2xl font-bold text-[#1A1D26]">Authentication</h2>
                    </div>
                    <p className="text-gray-600 mb-6">
                        All API requests require an API key. Include it in the request header:
                    </p>
                    <CodeBlock code={`curl -H "x-api-key: cpg_your_api_key_here" https://yoursite.com/api/campaigns/...`} />
                    <p className="text-gray-500 text-sm mt-4">
                        Or as a query parameter for GET requests: <code className="bg-gray-200 px-2 py-0.5 rounded">?api_key=cpg_your_key</code>
                    </p>
                </div>
            </section>

            {/* Endpoints Section */}
            <section className="py-12 px-6">
                <div className="max-w-6xl mx-auto">
                    <div className="flex items-center gap-3 mb-8">
                        <Terminal className="w-6 h-6 text-[#1A1D26]" />
                        <h2 className="text-2xl font-bold text-[#1A1D26]">API Endpoints</h2>
                    </div>

                    <div className="space-y-4">
                        {/* Get Campaign */}
                        <EndpointCard
                            method="GET"
                            endpoint="/api/campaigns/{id}"
                            description="Get campaign details and field specifications"
                        >
                            <div>
                                <h4 className="font-semibold text-gray-800 mb-3">Path Parameters</h4>
                                <ParamTable params={[
                                    { name: 'id', type: 'string', required: true, description: 'Campaign ID' }
                                ]} />
                            </div>
                            <div>
                                <h4 className="font-semibold text-gray-800 mb-3">Headers</h4>
                                <ParamTable params={[
                                    { name: 'x-api-key', type: 'string', required: true, description: 'Your API key' }
                                ]} />
                            </div>
                            <div>
                                <h4 className="font-semibold text-gray-800 mb-3">Example Request</h4>
                                <CodeBlock code={`curl -X GET "https://yoursite.com/api/campaigns/abc123" \\
  -H "x-api-key: cpg_your_api_key_here"`} />
                            </div>
                            <div>
                                <h4 className="font-semibold text-gray-800 mb-3">Example Response</h4>
                                <CodeBlock language="json" code={`{
  "success": true,
  "campaign": {
    "id": "abc123",
    "name": "My Campaign",
    "description": "Campaign description",
    "visibility": "public",
    "baseImageUrl": "https://...",
    "canvasWidth": 800,
    "canvasHeight": 1000
  },
  "fields": [
    {
      "fieldName": "name",
      "type": "text",
      "required": true,
      "defaultValue": "John Doe"
    },
    {
      "fieldName": "photo",
      "type": "image",
      "required": false,
      "width": 200,
      "height": 200,
      "cropShape": "circle"
    }
  ]
}`} />
                            </div>
                        </EndpointCard>

                        {/* Generate Campaign */}
                        <EndpointCard
                            method="POST"
                            endpoint="/api/campaigns/{id}/generate"
                            description="Generate campaign with custom field values"
                        >
                            <div>
                                <h4 className="font-semibold text-gray-800 mb-3">Headers</h4>
                                <ParamTable params={[
                                    { name: 'x-api-key', type: 'string', required: true, description: 'Your API key' },
                                    { name: 'Content-Type', type: 'string', required: true, description: 'application/json' }
                                ]} />
                            </div>
                            <div>
                                <h4 className="font-semibold text-gray-800 mb-3">Request Body</h4>
                                <CodeBlock language="json" code={`{
  "fields": {
    "name": "John Doe",
    "photo": "https://example.com/photo.jpg"
  }
}`} />
                            </div>
                            <div>
                                <h4 className="font-semibold text-gray-800 mb-3">Example Request</h4>
                                <CodeBlock code={`curl -X POST "https://yoursite.com/api/campaigns/abc123/generate" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: cpg_your_api_key_here" \\
  -d '{"fields": {"name": "John Doe", "photo": "https://..."}}'`} />
                            </div>
                            <div>
                                <h4 className="font-semibold text-gray-800 mb-3">Example Response</h4>
                                <CodeBlock language="json" code={`{
  "success": true,
  "message": "Campaign prepared with provided field values",
  "publicUrl": "https://yoursite.com/c?id=abc123",
  "prefilledUrl": "https://yoursite.com/c?id=abc123&field_name=John+Doe",
  "elements": [...]
}`} />
                            </div>
                        </EndpointCard>

                        {/* Create API Key */}
                        <EndpointCard
                            method="POST"
                            endpoint="/api/keys"
                            description="Create a new API key"
                        >
                            <div>
                                <h4 className="font-semibold text-gray-800 mb-3">Request Body</h4>
                                <ParamTable params={[
                                    { name: 'userId', type: 'string', required: true, description: 'Your user ID' },
                                    { name: 'name', type: 'string', required: false, description: 'Name for the API key' }
                                ]} />
                            </div>
                            <div>
                                <h4 className="font-semibold text-gray-800 mb-3">Example Request</h4>
                                <CodeBlock code={`curl -X POST "https://yoursite.com/api/keys" \\
  -H "Content-Type: application/json" \\
  -d '{"userId": "user123", "name": "Production Key"}'`} />
                            </div>
                            <div>
                                <h4 className="font-semibold text-gray-800 mb-3">Example Response</h4>
                                <CodeBlock language="json" code={`{
  "success": true,
  "apiKey": {
    "id": "key123",
    "key": "cpg_abc123def456...",
    "name": "Production Key",
    "createdAt": "2024-01-01T00:00:00Z"
  },
  "message": "API key created successfully. Store this key securely."
}`} />
                            </div>
                        </EndpointCard>

                        {/* List API Keys */}
                        <EndpointCard
                            method="GET"
                            endpoint="/api/keys"
                            description="List all API keys for a user"
                        >
                            <div>
                                <h4 className="font-semibold text-gray-800 mb-3">Query Parameters</h4>
                                <ParamTable params={[
                                    { name: 'userId', type: 'string', required: true, description: 'Your user ID' }
                                ]} />
                            </div>
                            <div>
                                <h4 className="font-semibold text-gray-800 mb-3">Example Request</h4>
                                <CodeBlock code={`curl -X GET "https://yoursite.com/api/keys?userId=user123"`} />
                            </div>
                        </EndpointCard>

                        {/* Delete API Key */}
                        <EndpointCard
                            method="DELETE"
                            endpoint="/api/keys"
                            description="Revoke an API key"
                        >
                            <div>
                                <h4 className="font-semibold text-gray-800 mb-3">Request Body</h4>
                                <ParamTable params={[
                                    { name: 'keyId', type: 'string', required: true, description: 'API key ID to revoke' },
                                    { name: 'userId', type: 'string', required: true, description: 'Your user ID' }
                                ]} />
                            </div>
                            <div>
                                <h4 className="font-semibold text-gray-800 mb-3">Example Request</h4>
                                <CodeBlock code={`curl -X DELETE "https://yoursite.com/api/keys" \\
  -H "Content-Type: application/json" \\
  -d '{"keyId": "key123", "userId": "user123"}'`} />
                            </div>
                        </EndpointCard>
                    </div>
                </div>
            </section>

            {/* Field Types Section */}
            <section className="py-12 px-6 bg-gray-50 border-t border-gray-200">
                <div className="max-w-6xl mx-auto">
                    <div className="flex items-center gap-3 mb-8">
                        <FileJson className="w-6 h-6 text-[#1A1D26]" />
                        <h2 className="text-2xl font-bold text-[#1A1D26]">Field Types</h2>
                    </div>

                    <div className="grid md:grid-cols-3 gap-6">
                        <div className="bg-white rounded-2xl p-6 border border-gray-200">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                                    <Type className="w-5 h-5 text-blue-600" />
                                </div>
                                <h3 className="font-bold text-[#1A1D26]">Text</h3>
                            </div>
                            <p className="text-gray-600 text-sm mb-4">String value for text elements.</p>
                            <CodeBlock language="json" code={`"name": "John Doe"`} />
                        </div>

                        <div className="bg-white rounded-2xl p-6 border border-gray-200">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                                    <Hash className="w-5 h-5 text-green-600" />
                                </div>
                                <h3 className="font-bold text-[#1A1D26]">Number</h3>
                            </div>
                            <p className="text-gray-600 text-sm mb-4">Numeric value for number elements.</p>
                            <CodeBlock language="json" code={`"score": "100"`} />
                        </div>

                        <div className="bg-white rounded-2xl p-6 border border-gray-200">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                                    <Image className="w-5 h-5 text-purple-600" />
                                </div>
                                <h3 className="font-bold text-[#1A1D26]">Image</h3>
                            </div>
                            <p className="text-gray-600 text-sm mb-4">URL to the image file.</p>
                            <CodeBlock language="json" code={`"photo": "https://..."`} />
                        </div>
                    </div>
                </div>
            </section>

            {/* Error Codes Section */}
            <section className="py-12 px-6">
                <div className="max-w-6xl mx-auto">
                    <h2 className="text-2xl font-bold text-[#1A1D26] mb-6">Error Codes</h2>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm bg-white rounded-2xl border border-gray-200 overflow-hidden">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Code</th>
                                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Status</th>
                                    <th className="text-left py-3 px-4 font-semibold text-gray-700">Description</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr className="border-t border-gray-100">
                                    <td className="py-3 px-4 font-mono text-red-600">MISSING_API_KEY</td>
                                    <td className="py-3 px-4">401</td>
                                    <td className="py-3 px-4 text-gray-600">API key not provided</td>
                                </tr>
                                <tr className="border-t border-gray-100">
                                    <td className="py-3 px-4 font-mono text-red-600">INVALID_API_KEY</td>
                                    <td className="py-3 px-4">401</td>
                                    <td className="py-3 px-4 text-gray-600">API key is invalid or inactive</td>
                                </tr>
                                <tr className="border-t border-gray-100">
                                    <td className="py-3 px-4 font-mono text-red-600">NOT_FOUND</td>
                                    <td className="py-3 px-4">404</td>
                                    <td className="py-3 px-4 text-gray-600">Campaign not found</td>
                                </tr>
                                <tr className="border-t border-gray-100">
                                    <td className="py-3 px-4 font-mono text-red-600">ACCESS_DENIED</td>
                                    <td className="py-3 px-4">403</td>
                                    <td className="py-3 px-4 text-gray-600">No access to private campaign</td>
                                </tr>
                                <tr className="border-t border-gray-100">
                                    <td className="py-3 px-4 font-mono text-red-600">MISSING_FIELDS</td>
                                    <td className="py-3 px-4">400</td>
                                    <td className="py-3 px-4 text-gray-600">Fields object not provided in request body</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="py-8 px-6 border-t border-gray-200 bg-gray-50">
                <div className="max-w-6xl mx-auto text-center text-gray-500 text-sm">
                    <p>© 2024 Campaigo. All rights reserved.</p>
                </div>
            </footer>
        </div>
    );
}
