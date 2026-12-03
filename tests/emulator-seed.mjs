// Seeds the LOCAL Firebase emulators (Auth :9199, Firestore :8085) with test data.
// Never points at production. Usage:
//   firebase emulators:start --only firestore,auth --project campaign-c
//   node tests/emulator-seed.mjs
// Then run the app with the "campaigo-emulator" config in .claude/launch.json.
//
// Test accounts (emulator only):
//   admin@test.local   / test-password-123  (role: admin)
//   creator@test.local / test-password-123  (free user, has campaigns)
//   buyer@test.local   / test-password-123  (one approved Pro credit, one approved Basic credit)
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';

const require = createRequire(import.meta.url);
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const { doc, setDoc } = require('firebase/firestore');

const PROJECT = 'campaign-c';
const AUTH = 'http://127.0.0.1:9199';
const PASSWORD = 'test-password-123';

async function createUser(email, displayName) {
    // Auth emulator accepts any API key
    const res = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: PASSWORD, displayName, returnSecureToken: true }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(`signUp ${email}: ${JSON.stringify(body)}`);
    return body.localId;
}

await fetch(`${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' });
const env = await initializeTestEnvironment({ projectId: PROJECT, firestore: { host: '127.0.0.1', port: 8085 } });
await env.clearFirestore();

const admin = await createUser('admin@test.local', 'Test Admin');
const creator = await createUser('creator@test.local', 'Test Creator');
const buyer = await createUser('buyer@test.local', 'Test Buyer');

const IMG = 'https://res.cloudinary.com/demo/image/upload/sample.jpg';
const IMG2 = 'https://res.cloudinary.com/demo/image/upload/couple.jpg';
const now = Date.now();
const DAY = 864e5;
const freeCampaign = (extra) => ({
    userId: creator, name: 'Summer Fest 2026', description: 'Show you are coming to Summer Fest!',
    tags: ['event'], visibility: 'link', baseImageUrl: IMG, canvasWidth: 864, canvasHeight: 576,
    allowDynamicInput: true, plan: 'free', downloads: 0, downloadLimit: 200,
    expiresAt: now + 30 * DAY, createdAt: now, updatedAt: now,
    elements: [
        { id: 'name', type: 'text', fieldName: 'name', value: 'Your Name', x: 120, y: 420, fontSize: 48, color: '#ffffff', fontFamily: 'Montserrat', fontWeight: 'bold' },
        { id: 'photo', type: 'image', fieldName: 'photo', src: IMG2, x: 600, y: 80, width: 200, height: 200, cropShape: 'circle' },
    ],
    ...extra,
});

await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, `users/${admin}`), { email: 'admin@test.local', displayName: 'Test Admin', role: 'admin', createdAt: now });
    await setDoc(doc(db, `users/${creator}`), { email: 'creator@test.local', displayName: 'Test Creator', createdAt: now, subscription: { plan: 'free', status: 'inactive', expiry: 0 } });
    await setDoc(doc(db, `users/${buyer}`), { email: 'buyer@test.local', displayName: 'Test Buyer', createdAt: now, plan: 'pro' });

    await setDoc(doc(db, 'gallery/t1'), { name: 'Sunset', imageUrl: IMG, createdAt: now });
    await setDoc(doc(db, 'gallery/t2'), { name: 'People', imageUrl: IMG2, createdAt: now });

    await setDoc(doc(db, 'campaigns/summer'), freeCampaign({ customSlug: 'summer-fest', visibility: 'public' }));
    await setDoc(doc(db, 'campaigns/nearlimit'), freeCampaign({ name: 'Almost Full', downloads: 160 }));
    await setDoc(doc(db, 'campaigns/expired'), freeCampaign({ name: 'Old Promo', expiresAt: now - DAY }));
    await setDoc(doc(db, 'campaigns/privatecamp'), freeCampaign({ name: 'Secret Draft', visibility: 'private' }));

    await setDoc(doc(db, 'proRequests/buyerPro'), { userId: buyer, userEmail: 'buyer@test.local', userName: 'Test Buyer', transactionLast4: '1234', amount: 99, plan: 'pro', status: 'approved', createdAt: now - DAY, approvedAt: now - DAY, approvedBy: 'admin@test.local' });
    await setDoc(doc(db, 'proRequests/buyerBasic'), { userId: buyer, userEmail: 'buyer@test.local', userName: 'Test Buyer', transactionLast4: '5678', amount: 29, plan: 'basic', status: 'approved', createdAt: now - DAY, approvedAt: now - DAY, approvedBy: 'admin@test.local' });
    await setDoc(doc(db, 'proRequests/creatorPending'), { userId: creator, userEmail: 'creator@test.local', userName: 'Test Creator', transactionLast4: '9999', amount: 99, plan: 'pro', status: 'pending', createdAt: now });
    await setDoc(doc(db, 'rechargeRequests/creatorRecharge'), { userId: creator, userEmail: 'creator@test.local', userName: 'Test Creator', campaignId: 'nearlimit', campaignName: 'Almost Full', plan: 'standard', downloads: 500, amount: 19, transactionId: 'UPI123', status: 'pending', createdAt: now });

    const key = 'cpg_emulator_test_key_0000000000000000000000';
    await setDoc(doc(db, `api_keys/${createHash('sha256').update(key).digest('hex')}`), { userId: creator, name: 'Seed key', preview: 'cpg_emul…0000', active: true, createdAt: now, usageCount: 0 });
});
await env.cleanup();
console.log('Seeded emulators:', { admin, creator, buyer });
