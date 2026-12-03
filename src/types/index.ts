export interface UserProfile {
    uid: string;
    email: string | null;
    displayName: string | null;
    photoURL: string | null;
    subscription?: Subscription;
    role?: 'user' | 'admin';
    plan?: 'free' | 'basic' | 'pro' | 'enterprise';
    usage?: UserUsage;
}

export interface UserUsage {
    campaignsCreated: number;
    downloadsUsed: number;
    downloadCredits: number;
    lastReset: number; // Timestamp for monthly reset
}

export interface Subscription {
    plan: 'free' | 'basic' | 'pro' | 'enterprise';
    status: 'active' | 'inactive' | 'expired';
    expiry: number; // Timestamp
    downloadCredits?: number;
}

export interface Campaign {
    id: string;
    userId: string;
    baseImageUrl: string;
    canvasWidth: number;
    canvasHeight: number;
    elements: CampaignElement[];
    allowDynamicInput: boolean;
    createdAt: number;
    name?: string;
    description?: string;
    tags?: string[];
    visibility?: 'public' | 'private' | 'link';
    views?: number; // Track how many times the public link was used
    downloads?: number; // Track how many times images were downloaded
    customSlug?: string;
    plan?: 'free' | 'basic' | 'pro' | 'enterprise'; // Campaign plan type
    downloadLimit?: number | null; // Max downloads allowed (null = unlimited)
    expiresAt?: number | null; // Timestamp when campaign expires (1 month for free)
    creditId?: string; // proRequests doc consumed to create a paid campaign
}

export type ElementType = 'text' | 'number' | 'image' | 'sticker';

export interface CampaignElement {
    id: string;
    fieldName?: string;
    type: ElementType;
    value?: string; // For text/number
    src?: string; // For image
    x: number;
    y: number;
    width?: number;
    height?: number;
    rotation?: number;
    fontSize?: number;
    color?: string;
    fontFamily?: string;
    fontWeight?: string;
    fontStyle?: string;
    fontUrl?: string; // For custom fonts
    gradient?: { enabled: boolean; color1: string; color2: string; angle: number }; // For text gradients
    cropShape?: 'rectangle' | 'circle' | 'star'; // For shaped images
    borderRadius?: number; // For rounded rectangle images (0-50%)
    textAlign?: 'left' | 'center' | 'right';
    lineHeight?: number;
    hidden?: boolean; // Hidden in the editor: kept for the creator, left out of public images
}

export interface Template {
    id: string;
    imageUrl: string;
    name: string;
    category?: string;
    description?: string;
    tags?: string[];
    isActive?: boolean;
    createdAt: number;
    createdBy?: string;
}

export interface PricingPlan {
    id: string;
    name: string;
    price: number;
    currency: string;
    features: string[];
    limits: {
        campaigns?: number;
        downloads?: number;
    };
}
