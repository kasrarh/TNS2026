import { NextRequest, NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { getAdminSession } from '@/lib/auth/adminSession';

const PUBLIC_FIELDS = {
  firstName: 1,
  lastName: 1,
  title: 1,
  description: 1,
  authors: 1,
  affiliations: 1,
  presentation: 1,
  abstractBlobUrl: 1,
  backgroundBlobUrl: 1,
  status: 1,
} as const;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const {
      firstName,
      lastName,
      email,
      institution,
      position,
      location,
      title,
      labSupervisor,
      authors,
      affiliations,
      description,
      backgroundBlobUrl,
      abstractBlobUrl,
      presentation, // "digital" or "oral"
    } = body;

    // Validate required fields
    if (!firstName || !lastName || !email || !title || !abstractBlobUrl) {
      return NextResponse.json(
        {
          error:
            'Missing required fields: firstName, lastName, email, title, or abstractBlobUrl',
        },
        { status: 400 }
      );
    }

    // Connect to MongoDB
    const client = await clientPromise;
    const db = client.db('conference');
    const collection = db.collection('abstracts');

    // Create abstract document
    const abstractDocument = {
      firstName,
      lastName,
      email,
      institution: institution || 'Not specified',
      position: position || 'Not specified',
      location: location || 'Not specified',
      title,
      labSupervisor: labSupervisor || null,
      authors: authors || [],
      affiliations: affiliations || [],
      description: description || '',
      abstractBlobUrl,
      // optional background image url
      backgroundBlobUrl: backgroundBlobUrl || null,
      submittedAt: new Date(),
      status: 'pending', // default pending; can be pending, approved, rejected
      presentation:
        presentation === 'oral' || presentation === 'digital'
          ? presentation
          : 'digital',
      _id: new ObjectId(),
    };

    // Insert into database
    const result = await collection.insertOne(abstractDocument);

    return NextResponse.json(
      {
        success: true,
        message: 'Abstract submitted successfully',
        abstractId: result.insertedId,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error saving abstract:', error);
    return NextResponse.json(
      { error: 'Failed to save abstract metadata' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const client = await clientPromise;
    const db = client.db('conference');
    const collection = db.collection('abstracts');

    // Get query parameters for filtering
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const presentation = searchParams.get('presentation');

    // Admins get every abstract with every field. The public only sees
    // approved abstracts, and only the fields the public pages display —
    // never applicants' email, institution, location, etc.
    let isAdmin = false;
    try {
      isAdmin = Boolean(await getAdminSession());
    } catch (error) {
      console.error('Error checking admin session:', error);
    }

    const query: Record<string, unknown> = {};
    if (isAdmin && status) {
      query.status = status;
    } else if (!isAdmin) {
      query.status = 'approved';
    }
    if (presentation) {
      query.presentation = presentation;
    }

    const abstracts = isAdmin
      ? await collection.find(query).toArray()
      : await collection.find(query, { projection: PUBLIC_FIELDS }).toArray();

    return NextResponse.json(
      {
        success: true,
        count: abstracts.length,
        abstracts,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching abstracts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch abstracts' },
      { status: 500 }
    );
  }
}
