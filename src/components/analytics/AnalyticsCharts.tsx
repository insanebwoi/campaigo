"use client";

import { Campaign } from "@/types";
import { useTheme } from "@/context/ThemeContext";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { TrendingUp, Download, Eye } from "lucide-react";

interface AnalyticsChartsProps {
    campaigns: Campaign[];
}

export default function AnalyticsCharts({ campaigns }: AnalyticsChartsProps) {
    const { isDark, theme } = useTheme();

    // Prepare data for last 7 days
    const getLast7DaysData = () => {
        const data = [];
        const today = new Date();

        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            date.setHours(0, 0, 0, 0);

            const nextDate = new Date(date);
            nextDate.setDate(nextDate.getDate() + 1);

            const dayLabel = i === 0 ? 'Today' : i === 1 ? 'Yesterday' : date.toLocaleDateString('en-US', { weekday: 'short' });

            // Count campaigns created on this day
            const createdCount = campaigns.filter(c => {
                const campDate = new Date(c.createdAt);
                return campDate >= date && campDate < nextDate;
            }).length;

            data.push({
                name: dayLabel,
                campaigns: createdCount,
            });
        }

        return data;
    };

    // Top campaigns by views and downloads
    const getTopPerformanceData = () => {
        return campaigns
            .filter(c => (c.views || 0) > 0 || (c.downloads || 0) > 0)
            .sort((a, b) => ((b.views || 0) + (b.downloads || 0)) - ((a.views || 0) + (a.downloads || 0)))
            .slice(0, 5)
            .map(c => ({
                name: c.name ? (c.name.length > 15 ? `${c.name.substring(0, 15)}...` : c.name) : 'Untitled',
                views: c.views || 0,
                downloads: c.downloads || 0,
            }));
    };

    const activityData = getLast7DaysData();
    const performanceData = getTopPerformanceData();

    // Custom tooltip
    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className={`${theme.card} border ${theme.border} rounded-xl p-3 shadow-xl`}>
                    <p className={`${theme.text} font-semibold mb-2`}>{label}</p>
                    {payload.map((entry: any, index: number) => (
                        <p key={index} style={{ color: entry.color }} className="text-sm flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }}></span>
                            {entry.name}: {entry.value}
                        </p>
                    ))}
                </div>
            );
        }
        return null;
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Campaign Activity Chart */}
            <div className={`${theme.card} border ${theme.border} rounded-2xl p-6`}>
                <div className="flex items-center gap-3 mb-6">
                    <div className={`w-10 h-10 ${isDark ? 'bg-blue-500/10' : 'bg-blue-50'} rounded-xl flex items-center justify-center`}>
                        <TrendingUp className={`w-5 h-5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                    </div>
                    <div>
                        <h3 className={`font-semibold ${theme.text}`}>Campaign Activity</h3>
                        <p className={`text-xs ${theme.textMuted}`}>Campaigns created per day (Last 7 days)</p>
                    </div>
                </div>

                <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={activityData}>
                        <defs>
                            <linearGradient id="colorCampaigns" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={isDark ? '#60a5fa' : '#3b82f6'} stopOpacity={0.3} />
                                <stop offset="95%" stopColor={isDark ? '#60a5fa' : '#3b82f6'} stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#374151' : '#e5e7eb'} />
                        <XAxis
                            dataKey="name"
                            tick={{ fill: isDark ? '#9ca3af' : '#6b7280', fontSize: 12 }}
                            stroke={isDark ? '#374151' : '#e5e7eb'}
                        />
                        <YAxis
                            tick={{ fill: isDark ? '#9ca3af' : '#6b7280', fontSize: 12 }}
                            stroke={isDark ? '#374151' : '#e5e7eb'}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Area
                            type="monotone"
                            dataKey="campaigns"
                            stroke={isDark ? '#60a5fa' : '#3b82f6'}
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#colorCampaigns)"
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>

            {/* Performance Chart */}
            <div className={`${theme.card} border ${theme.border} rounded-2xl p-6`}>
                <div className="flex items-center gap-3 mb-6">
                    <div className={`w-10 h-10 ${isDark ? 'bg-purple-500/10' : 'bg-purple-50'} rounded-xl flex items-center justify-center`}>
                        <Eye className={`w-5 h-5 ${isDark ? 'text-purple-400' : 'text-purple-600'}`} />
                    </div>
                    <div>
                        <h3 className={`font-semibold ${theme.text}`}>Top Performance</h3>
                        <p className={`text-xs ${theme.textMuted}`}>Views & Downloads comparison</p>
                    </div>
                </div>

                {performanceData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={performanceData}>
                            <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#374151' : '#e5e7eb'} />
                            <XAxis
                                dataKey="name"
                                tick={{ fill: isDark ? '#9ca3af' : '#6b7280', fontSize: 12 }}
                                stroke={isDark ? '#374151' : '#e5e7eb'}
                            />
                            <YAxis
                                tick={{ fill: isDark ? '#9ca3af' : '#6b7280', fontSize: 12 }}
                                stroke={isDark ? '#374151' : '#e5e7eb'}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <Legend
                                wrapperStyle={{ fontSize: '12px' }}
                                iconType="circle"
                            />
                            <Bar
                                dataKey="views"
                                fill={isDark ? '#a78bfa' : '#8b5cf6'}
                                radius={[8, 8, 0, 0]}
                                name="Views"
                            />
                            <Bar
                                dataKey="downloads"
                                fill={isDark ? '#34d399' : '#10b981'}
                                radius={[8, 8, 0, 0]}
                                name="Downloads"
                            />
                        </BarChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="h-[250px] flex items-center justify-center">
                        <div className="text-center">
                            <div className={`w-16 h-16 ${theme.bgTertiary} rounded-2xl flex items-center justify-center mx-auto mb-4`}>
                                <Eye className={`w-8 h-8 ${theme.textMuted}`} />
                            </div>
                            <p className={`${theme.textMuted}`}>No performance data yet</p>
                            <p className={`text-sm ${theme.textMuted} mt-1`}>Share your campaigns to see stats</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
