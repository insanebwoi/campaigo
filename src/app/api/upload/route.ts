import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME!;
const API_KEY = process.env.CLOUDINARY_API_KEY!;
const API_SECRET = process.env.CLOUDINARY_API_SECRET!;

export async function POST(request: NextRequest) {
  try {
    // Validate env vars are present
    if (!CLOUD_NAME || !API_KEY || !API_SECRET) {
      console.error('Missing Cloudinary environment variables:', {
        CLOUD_NAME: !!CLOUD_NAME,
        API_KEY: !!API_KEY,
        API_SECRET: !!API_SECRET,
      });
      return NextResponse.json(
        { error: 'Server configuration error: missing Cloudinary credentials' },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const folder = (formData.get('folder') as string) || 'campaigo/uploads';

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Convert File to Buffer for reliable upload
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Generate Cloudinary signature for authenticated upload
    // All params (except file, api_key, signature) must be in the signature, sorted alphabetically
    const timestamp = Math.round(Date.now() / 1000);

    // Build sorted parameter string for signature
    const params: Record<string, string> = {
      folder,
      timestamp: String(timestamp),
    };

    // Sort params alphabetically and create the string to sign
    const sortedParams = Object.keys(params)
      .sort()
      .map((key) => `${key}=${params[key]}`)
      .join('&');

    const signature = crypto
      .createHash('sha1')
      .update(sortedParams + API_SECRET)
      .digest('hex');

    // Build the upload form data for Cloudinary
    // Use base64 data URI to avoid File/Blob issues in server environment
    const base64Data = buffer.toString('base64');
    const mimeType = file.type || 'application/octet-stream';
    const dataUri = `data:${mimeType};base64,${base64Data}`;

    const cloudinaryFormData = new URLSearchParams();
    cloudinaryFormData.append('file', dataUri);
    cloudinaryFormData.append('folder', folder);
    cloudinaryFormData.append('timestamp', String(timestamp));
    cloudinaryFormData.append('api_key', API_KEY);
    cloudinaryFormData.append('signature', signature);

    const cloudinaryResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: cloudinaryFormData.toString(),
      }
    );

    const responseText = await cloudinaryResponse.text();

    if (!cloudinaryResponse.ok) {
      console.error('Cloudinary upload failed:', {
        status: cloudinaryResponse.status,
        response: responseText,
        cloud: CLOUD_NAME,
        folder,
      });
      return NextResponse.json(
        { error: `Cloudinary error: ${responseText}` },
        { status: cloudinaryResponse.status }
      );
    }

    const result = JSON.parse(responseText);

    return NextResponse.json({
      url: result.secure_url,
      public_id: result.public_id,
      format: result.format,
      width: result.width,
      height: result.height,
      bytes: result.bytes,
    });
  } catch (error: any) {
    console.error('Upload API error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
