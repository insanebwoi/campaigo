"use client";

import React from 'react';
import { useTheme } from '@/context/ThemeContext';
import {
    Layers,
    Type,
    Image as ImageIcon,
    Sticker,
    ChevronUp,
    ChevronDown,
    ArrowUpToLine,
    ArrowDownToLine,
    Eye,
    EyeOff,
    Trash2,
    X
} from 'lucide-react';

interface LayerItem {
    id: string;
    type: 'text' | 'number' | 'image' | 'sticker';
    name: string;
    visible: boolean;
    index: number;
}

interface LayersPanelProps {
    layers: LayerItem[];
    selectedLayerId?: string;
    onSelectLayer: (id: string) => void;
    onMoveLayer: (id: string, direction: 'up' | 'down' | 'top' | 'bottom') => void;
    onToggleVisibility: (id: string) => void;
    onDeleteLayer: (id: string) => void;
    onClose?: () => void;
    isOpen?: boolean;
}

export default function LayersPanel({
    layers,
    selectedLayerId,
    onSelectLayer,
    onMoveLayer,
    onToggleVisibility,
    onDeleteLayer,
    onClose,
    isOpen = true
}: LayersPanelProps) {
    const { isDark, theme } = useTheme();

    const getLayerIcon = (type: LayerItem['type']) => {
        switch (type) {
            case 'text':
            case 'number':
                return Type;
            case 'image':
                return ImageIcon;
            case 'sticker':
                return Sticker;
            default:
                return Layers;
        }
    };

    const getLayerColor = (type: LayerItem['type']) => {
        switch (type) {
            case 'text':
            case 'number':
                return isDark ? 'text-blue-400' : 'text-blue-600';
            case 'image':
                return isDark ? 'text-green-400' : 'text-green-600';
            case 'sticker':
                return isDark ? 'text-purple-400' : 'text-purple-600';
            default:
                return theme.textSecondary;
        }
    };

    if (!isOpen) return null;

    return (
        <div className={`${theme.card} border ${theme.border} rounded-xl sm:rounded-2xl shadow-xl w-full sm:w-72 md:w-80 flex flex-col max-h-[400px] sm:max-h-[500px] overflow-hidden`}>
            {/* Header */}
            <div className={`${theme.bgSecondary} border-b ${theme.border} px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between flex-shrink-0`}>
                <div className="flex items-center gap-2">
                    <Layers className={`w-4 h-4 ${isDark ? 'text-amber-400' : 'text-amber-600'}`} />
                    <h3 className={`font-semibold text-sm sm:text-base ${theme.text}`}>Layers</h3>
                    <span className={`text-xs ${theme.textMuted}`}>({layers.length})</span>
                </div>
                {onClose && (
                    <button
                        onClick={onClose}
                        className={`p-1.5 rounded-lg ${theme.buttonSecondary} ${theme.textSecondary} hover:${theme.text} transition-colors`}
                        aria-label="Close layers panel"
                    >
                        <X className="w-4 h-4" />
                    </button>
                )}
            </div>

            {/* Layers List */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden p-2 sm:p-3 space-y-1.5">
                {layers.length === 0 ? (
                    <div className="text-center py-8">
                        <Layers className={`w-8 h-8 ${theme.textMuted} mx-auto mb-2`} />
                        <p className={`text-xs sm:text-sm ${theme.textMuted}`}>No layers yet</p>
                        <p className={`text-xs ${theme.textMuted} mt-1`}>Add elements to see them here</p>
                    </div>
                ) : (
                    layers.map((layer, idx) => {
                        const Icon = getLayerIcon(layer.type);
                        const isSelected = layer.id === selectedLayerId;
                        const isFirst = idx === 0; // Top layer - can't move up
                        const isLast = idx === layers.length - 1; // Bottom layer - can't move down

                        return (
                            <div
                                key={layer.id}
                                className={`group rounded-lg sm:rounded-xl border transition-all ${isSelected
                                    ? isDark
                                        ? 'border-amber-500/50 bg-amber-500/10'
                                        : 'border-amber-500 bg-amber-50'
                                    : `${theme.border} ${theme.bgSecondary} hover:${theme.borderHover}`
                                    }`}
                            >
                                <div className="flex items-center gap-2 p-2 sm:p-2.5">
                                    {/* Layer Info */}
                                    <button
                                        onClick={() => onSelectLayer(layer.id)}
                                        className="flex items-center gap-2 flex-1 min-w-0"
                                    >
                                        <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0 ${getLayerColor(layer.type)}`} />
                                        <div className="flex-1 min-w-0 text-left">
                                            <p className={`text-xs sm:text-sm font-medium ${theme.text} truncate`}>
                                                {layer.name || layer.type}
                                            </p>
                                            <p className={`text-xs ${theme.textMuted}`}>
                                                Layer {idx + 1}
                                            </p>
                                        </div>
                                    </button>

                                    {/* Controls */}
                                    <div className="flex items-center gap-0.5 sm:gap-1 flex-shrink-0">
                                        {/* Visibility Toggle */}
                                        <button
                                            onClick={() => onToggleVisibility(layer.id)}
                                            className={`p-1 sm:p-1.5 rounded-md ${theme.buttonSecondary} ${theme.textSecondary} hover:${theme.text} transition-colors`}
                                            aria-label={layer.visible ? 'Hide layer' : 'Show layer'}
                                            title={layer.visible ? 'Hide layer' : 'Show layer'}
                                        >
                                            {layer.visible ? (
                                                <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                            ) : (
                                                <EyeOff className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                            )}
                                        </button>

                                        {/* Move Controls */}
                                        <div className="flex flex-col gap-0.5">
                                            <button
                                                onClick={() => onMoveLayer(layer.id, 'up')}
                                                disabled={isFirst}
                                                className={`p-0.5 sm:p-1 rounded-sm ${theme.buttonSecondary} ${theme.textSecondary} hover:${theme.text} transition-colors disabled:opacity-30 disabled:cursor-not-allowed`}
                                                aria-label="Move up"
                                                title="Move up"
                                            >
                                                <ChevronUp className="w-3 h-3" />
                                            </button>
                                            <button
                                                onClick={() => onMoveLayer(layer.id, 'down')}
                                                disabled={isLast}
                                                className={`p-0.5 sm:p-1 rounded-sm ${theme.buttonSecondary} ${theme.textSecondary} hover:${theme.text} transition-colors disabled:opacity-30 disabled:cursor-not-allowed`}
                                                aria-label="Move down"
                                                title="Move down"
                                            >
                                                <ChevronDown className="w-3 h-3" />
                                            </button>
                                        </div>

                                        {/* Quick Move */}
                                        <div className="hidden sm:flex flex-col gap-0.5">
                                            <button
                                                onClick={() => onMoveLayer(layer.id, 'top')}
                                                disabled={isFirst}
                                                className={`p-0.5 sm:p-1 rounded-sm ${theme.buttonSecondary} ${theme.textSecondary} hover:${theme.text} transition-colors disabled:opacity-30 disabled:cursor-not-allowed`}
                                                aria-label="Bring to front"
                                                title="Bring to front"
                                            >
                                                <ArrowUpToLine className="w-3 h-3" />
                                            </button>
                                            <button
                                                onClick={() => onMoveLayer(layer.id, 'bottom')}
                                                disabled={isLast}
                                                className={`p-0.5 sm:p-1 rounded-sm ${theme.buttonSecondary} ${theme.textSecondary} hover:${theme.text} transition-colors disabled:opacity-30 disabled:cursor-not-allowed`}
                                                aria-label="Send to back"
                                                title="Send to back"
                                            >
                                                <ArrowDownToLine className="w-3 h-3" />
                                            </button>
                                        </div>

                                        {/* Delete */}
                                        <button
                                            onClick={() => onDeleteLayer(layer.id)}
                                            className={`p-1 sm:p-1.5 rounded-md ${theme.buttonSecondary} text-red-500 hover:bg-red-500/10 transition-colors`}
                                            aria-label="Delete layer"
                                            title="Delete layer"
                                        >
                                            <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Footer Info */}
            {layers.length > 0 && (
                <div className={`${theme.bgTertiary} border-t ${theme.border} px-3 sm:px-4 py-2 flex-shrink-0`}>
                    <p className={`text-xs ${theme.textMuted} text-center`}>
                        Top layer renders on top
                    </p>
                </div>
            )}
        </div>
    );
}
