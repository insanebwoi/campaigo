// Firestore security rules tests. Run with:  npm run test:rules
// (starts the Firestore emulator; needs Java 11+ on PATH)
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import {
    initializeTestEnvironment,
    assertSucceeds,
    assertFails,
} from '@firebase/rules-unit-testing';
import {
    doc, getDoc, setDoc, updateDoc, deleteDoc, collection, query, where, getDocs,
    increment, writeBatch,
} from 'firebase/firestore';

const DAY = 24 * 60 * 60 * 1000;
let env;

before(async () => {
    env = await initializeTestEnvironment({
        projectId: 'demo-campaigo',
        firestore: { rules: readFileSync('firestore.rules', 'utf8') },
    });
});

after(async () => { await env.cleanup(); });
beforeEach(async () => { await env.clearFirestore(); });

const alice = () => env.authenticatedContext('alice', { email: 'alice@example.com', email_verified: true }).firestore();
const bob = () => env.authenticatedContext('bob', { email: 'bob@example.com', email_verified: true }).firestore();
const anon = () => env.unauthenticatedContext().firestore();
const bootstrapAdmin = () => env.authenticatedContext('boss', { email: 'admin@campaigo.com', email_verified: true }).firestore();
const fakeAdmin = () => env.authenticatedContext('faker', { email: 'admin@campaigo.com', email_verified: false }).firestore();
const roleAdmin = () => env.authenticatedContext('ops', { email: 'ops@example.com', email_verified: true }).firestore();

const seed = (fn) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()));

const freeCampaign = (userId = 'alice', extra = {}) => ({
    userId, name: 'Free', visibility: 'link', elements: [], plan: 'free',
    downloads: 0, downloadLimit: 200, expiresAt: Date.now() + 30 * DAY, createdAt: Date.now(), ...extra,
});

beforeEach(async () => {
    await seed(async (db) => {
        await setDoc(doc(db, 'users/ops'), { email: 'ops@example.com', role: 'admin' });
        await setDoc(doc(db, 'users/ent'), { email: 'ent@example.com', plan: 'enterprise' });
        await setDoc(doc(db, 'proRequests/creditPro'), { userId: 'alice', status: 'approved', plan: 'pro', amount: 99 });
        await setDoc(doc(db, 'proRequests/creditBasic'), { userId: 'alice', status: 'approved', plan: 'basic', amount: 29 });
        await setDoc(doc(db, 'proRequests/creditPending'), { userId: 'alice', status: 'pending', plan: 'pro', amount: 99 });
        await setDoc(doc(db, 'proRequests/creditBob'), { userId: 'bob', status: 'approved', plan: 'pro', amount: 99 });
        await setDoc(doc(db, 'proRequests/creditUsed'), { userId: 'alice', status: 'approved', plan: 'pro', amount: 99, usedAt: 1, usedForCampaignId: 'x' });
        await setDoc(doc(db, 'proRequests/creditLegacy'), { userId: 'alice', status: 'approved', amount: 99 }); // no plan => pro
        await setDoc(doc(db, 'campaigns/c1'), freeCampaign());
        await setDoc(doc(db, 'campaigns/full'), freeCampaign('alice', { downloads: 200 }));
        await setDoc(doc(db, 'campaigns/expired'), freeCampaign('alice', { expiresAt: Date.now() - DAY }));
        await setDoc(doc(db, 'campaigns/secret'), freeCampaign('alice', { visibility: 'private', customSlug: 'hidden' }));
        await setDoc(doc(db, 'campaigns/slugged'), freeCampaign('alice', { visibility: 'public', customSlug: 'summer' }));
    });
});

// ---------- users ----------

test('users: can create own profile with free/inactive subscription', async () => {
    await assertSucceeds(setDoc(doc(alice(), 'users/alice'), {
        email: 'alice@example.com', subscription: { plan: 'free', status: 'inactive', expiry: 0 },
    }));
});

test('users: cannot grant themselves admin, a plan or an active subscription', async () => {
    await assertFails(setDoc(doc(alice(), 'users/alice'), { email: 'a', role: 'admin' }));
    await assertFails(setDoc(doc(alice(), 'users/alice'), { email: 'a', plan: 'enterprise' }));
    await assertFails(setDoc(doc(alice(), 'users/alice'), { email: 'a', subscription: { plan: 'pro', status: 'active', expiry: 9e12 } }));
    await seed((db) => setDoc(doc(db, 'users/alice'), { email: 'a' }));
    await assertFails(updateDoc(doc(alice(), 'users/alice'), { role: 'admin' }));
    await assertFails(updateDoc(doc(alice(), 'users/alice'), { plan: 'pro' }));
    await assertSucceeds(updateDoc(doc(alice(), 'users/alice'), { displayName: 'Alice' }));
});

test('users: cannot read other users; admins can', async () => {
    await assertFails(getDoc(doc(bob(), 'users/ops')));
    await assertFails(getDocs(collection(alice(), 'users')));
    await assertSucceeds(getDocs(collection(roleAdmin(), 'users')));
    await assertSucceeds(getDocs(collection(bootstrapAdmin(), 'users')));
});

test('users: unverified admin email is not an admin', async () => {
    await assertFails(getDocs(collection(fakeAdmin(), 'users')));
    await assertFails(updateDoc(doc(fakeAdmin(), 'users/ops'), { role: 'user' }));
});

// ---------- campaign creation & credits ----------

test('campaigns: free campaign with correct limits can be created', async () => {
    await assertSucceeds(setDoc(doc(alice(), 'campaigns/new'), freeCampaign()));
});

test('campaigns: free campaign with inflated limits or long expiry is rejected', async () => {
    await assertFails(setDoc(doc(alice(), 'campaigns/new'), freeCampaign('alice', { downloadLimit: 100000 })));
    await assertFails(setDoc(doc(alice(), 'campaigns/new'), freeCampaign('alice', { expiresAt: null })));
    await assertFails(setDoc(doc(alice(), 'campaigns/new'), freeCampaign('alice', { expiresAt: Date.now() + 365 * DAY })));
    await assertFails(setDoc(doc(alice(), 'campaigns/new'), freeCampaign('alice', { downloads: -500 })));
});

test('campaigns: cannot create a campaign for someone else', async () => {
    await assertFails(setDoc(doc(alice(), 'campaigns/new'), freeCampaign('bob')));
});

const paidBatch = (db, id, plan, creditId, limit) => {
    const batch = writeBatch(db);
    batch.set(doc(db, `campaigns/${id}`), {
        userId: 'alice', visibility: 'link', elements: [], plan, creditId,
        downloads: 0, downloadLimit: limit, expiresAt: null, createdAt: Date.now(),
    });
    batch.update(doc(db, `proRequests/${creditId}`), { usedAt: Date.now(), usedForCampaignId: id });
    return batch.commit();
};

test('campaigns: pro campaign succeeds when it consumes an approved pro credit in the same batch', async () => {
    await assertSucceeds(paidBatch(alice(), 'p1', 'pro', 'creditPro', 800));
});

test('campaigns: legacy credit without plan counts as pro', async () => {
    await assertSucceeds(paidBatch(alice(), 'p1', 'pro', 'creditLegacy', 800));
});

test('campaigns: basic campaign with basic credit', async () => {
    await assertSucceeds(paidBatch(alice(), 'b1', 'basic', 'creditBasic', 400));
});

test('campaigns: pro campaign without consuming a credit is rejected', async () => {
    await assertFails(setDoc(doc(alice(), 'campaigns/p1'), {
        userId: 'alice', plan: 'pro', creditId: 'creditPro', downloads: 0, downloadLimit: 800, expiresAt: null,
    }));
});

test('campaigns: wrong plan, used, pending or foreign credits are rejected', async () => {
    await assertFails(paidBatch(alice(), 'p1', 'pro', 'creditBasic', 800));
    await assertFails(paidBatch(alice(), 'p1', 'pro', 'creditUsed', 800));
    await assertFails(paidBatch(alice(), 'p1', 'pro', 'creditPending', 800));
    await assertFails(paidBatch(alice(), 'p1', 'pro', 'creditBob', 800));
    await assertFails(paidBatch(alice(), 'p1', 'pro', 'creditPro', 5000));
});

test('campaigns: a credit cannot be consumed twice', async () => {
    await assertSucceeds(paidBatch(alice(), 'p1', 'pro', 'creditPro', 800));
    await assertFails(paidBatch(alice(), 'p2', 'pro', 'creditPro', 800));
});

test('campaigns: credit cannot be marked used on its own', async () => {
    await assertFails(updateDoc(doc(alice(), 'proRequests/creditPro'), { usedAt: 1, usedForCampaignId: 'c1' }));
});

test('campaigns: unlimited enterprise campaigns only for enterprise users', async () => {
    const ent = env.authenticatedContext('ent', { email: 'ent@example.com', email_verified: true }).firestore();
    const data = (userId) => ({ userId, plan: 'enterprise', downloads: 0, downloadLimit: null, expiresAt: null });
    await assertSucceeds(setDoc(doc(ent, 'campaigns/e1'), data('ent')));
    await assertFails(setDoc(doc(alice(), 'campaigns/e2'), data('alice')));
});

// ---------- campaign updates ----------

test('campaigns: owner can edit design but not limits, counters or plan', async () => {
    await assertSucceeds(updateDoc(doc(alice(), 'campaigns/c1'), { name: 'Renamed', elements: [{ id: 'x' }] }));
    await assertFails(updateDoc(doc(alice(), 'campaigns/c1'), { downloadLimit: 99999 }));
    await assertFails(updateDoc(doc(alice(), 'campaigns/c1'), { expiresAt: null }));
    await assertFails(updateDoc(doc(alice(), 'campaigns/c1'), { plan: 'pro' }));
    await assertFails(updateDoc(doc(alice(), 'campaigns/c1'), { downloads: 50, name: 'x' }));
    await assertFails(updateDoc(doc(alice(), 'campaigns/c1'), { userId: 'bob' }));
});

test('campaigns: other users cannot edit or delete', async () => {
    await assertFails(updateDoc(doc(bob(), 'campaigns/c1'), { name: 'pwned' }));
    await assertFails(deleteDoc(doc(bob(), 'campaigns/c1')));
    await assertSucceeds(deleteDoc(doc(alice(), 'campaigns/c1')));
});

test('campaigns: anyone can bump views and downloads by exactly one', async () => {
    await assertSucceeds(updateDoc(doc(anon(), 'campaigns/c1'), { views: increment(1) }));
    await assertSucceeds(updateDoc(doc(anon(), 'campaigns/c1'), { downloads: increment(1) }));
    await assertFails(updateDoc(doc(anon(), 'campaigns/c1'), { downloads: increment(5) }));
    await assertFails(updateDoc(doc(anon(), 'campaigns/c1'), { downloads: increment(-1) }));
    await assertFails(updateDoc(doc(anon(), 'campaigns/c1'), { views: increment(1), name: 'x' }));
});

test('campaigns: downloads are refused at the limit and after free expiry', async () => {
    await assertFails(updateDoc(doc(anon(), 'campaigns/full'), { downloads: increment(1) }));
    await assertFails(updateDoc(doc(anon(), 'campaigns/expired'), { downloads: increment(1) }));
});

test('campaigns: admins can raise limits (recharges)', async () => {
    await assertSucceeds(updateDoc(doc(roleAdmin(), 'campaigns/full'), { downloadLimit: increment(500) }));
});

// ---------- campaign reads ----------

test('campaigns: link/public readable by anyone, private only by owner and admin', async () => {
    await assertSucceeds(getDoc(doc(anon(), 'campaigns/c1')));
    await assertFails(getDoc(doc(anon(), 'campaigns/secret')));
    await assertFails(getDoc(doc(bob(), 'campaigns/secret')));
    await assertSucceeds(getDoc(doc(alice(), 'campaigns/secret')));
    await assertSucceeds(getDoc(doc(roleAdmin(), 'campaigns/secret')));
});

test('campaigns: probing a missing id is allowed (slug fallback)', async () => {
    await assertSucceeds(getDoc(doc(anon(), 'campaigns/summer')));
});

test('campaigns: slug lookup works only with the visibility filter', async () => {
    const db = anon();
    await assertSucceeds(getDocs(query(collection(db, 'campaigns'),
        where('customSlug', '==', 'summer'), where('visibility', 'in', ['public', 'link']))));
    await assertFails(getDocs(query(collection(db, 'campaigns'), where('customSlug', '==', 'summer'))));
});

test('campaigns: sitemap can list public campaigns anonymously', async () => {
    await assertSucceeds(getDocs(query(collection(anon(), 'campaigns'), where('visibility', '==', 'public'))));
    await assertFails(getDocs(query(collection(anon(), 'campaigns'), where('visibility', '==', 'private'))));
});

test('campaigns: dashboard query of own campaigns works; listing others does not', async () => {
    await assertSucceeds(getDocs(query(collection(alice(), 'campaigns'), where('userId', '==', 'alice'))));
    await assertFails(getDocs(query(collection(bob(), 'campaigns'), where('userId', '==', 'alice'))));
    await assertSucceeds(getDocs(collection(roleAdmin(), 'campaigns')));
});

// ---------- purchase requests ----------

test('proRequests: user can request a plan at the right price', async () => {
    await assertSucceeds(setDoc(doc(alice(), 'proRequests/r1'), { userId: 'alice', status: 'pending', plan: 'pro', amount: 99 }));
    await assertSucceeds(setDoc(doc(alice(), 'proRequests/r2'), { userId: 'alice', status: 'pending', plan: 'basic', amount: 29 }));
});

test('proRequests: user cannot self-approve, underpay, or edit requests', async () => {
    await assertFails(setDoc(doc(alice(), 'proRequests/r1'), { userId: 'alice', status: 'approved', plan: 'pro', amount: 99 }));
    await assertFails(setDoc(doc(alice(), 'proRequests/r1'), { userId: 'alice', status: 'pending', plan: 'pro', amount: 29 }));
    await assertFails(updateDoc(doc(alice(), 'proRequests/creditPending'), { status: 'approved' }));
    await assertFails(getDoc(doc(bob(), 'proRequests/creditPro')));
});

test('proRequests: admin can approve', async () => {
    await assertSucceeds(updateDoc(doc(roleAdmin(), 'proRequests/creditPending'), { status: 'approved' }));
});

test('rechargeRequests: valid pack for own campaign only', async () => {
    const req = { userId: 'alice', campaignId: 'c1', status: 'pending', plan: 'standard', downloads: 500, amount: 19 };
    await assertSucceeds(setDoc(doc(alice(), 'rechargeRequests/r1'), req));
    await assertFails(setDoc(doc(alice(), 'rechargeRequests/r2'), { ...req, downloads: 50000 }));
    await assertFails(setDoc(doc(bob(), 'rechargeRequests/r3'), { ...req, userId: 'bob' }));
    await assertFails(updateDoc(doc(alice(), 'rechargeRequests/r1'), { status: 'approved' }));
});

// ---------- API keys ----------

const HASH = 'a'.repeat(64);

test('api_keys: owner can create a hashed key without the secret', async () => {
    await assertSucceeds(setDoc(doc(alice(), `api_keys/${HASH}`), { userId: 'alice', name: 'k', preview: 'cpg_…', active: true, createdAt: 1 }));
    await assertFails(setDoc(doc(alice(), `api_keys/${'b'.repeat(64)}`), { userId: 'alice', name: 'k', active: true, key: 'cpg_secret' }));
    await assertFails(setDoc(doc(alice(), 'api_keys/not-a-hash'), { userId: 'alice', name: 'k', active: true }));
    await assertFails(setDoc(doc(alice(), `api_keys/${'c'.repeat(64)}`), { userId: 'bob', name: 'k', active: true }));
});

test('api_keys: server can look up by hash; nobody can list other keys', async () => {
    await seed((db) => setDoc(doc(db, `api_keys/${HASH}`), { userId: 'alice', name: 'k', active: true }));
    await assertSucceeds(getDoc(doc(anon(), `api_keys/${HASH}`)));
    await assertFails(getDocs(collection(anon(), 'api_keys')));
    await assertFails(getDocs(query(collection(bob(), 'api_keys'), where('userId', '==', 'alice'))));
    await assertSucceeds(getDocs(query(collection(alice(), 'api_keys'), where('userId', '==', 'alice'))));
});

test('api_keys: owner can toggle and delete; others cannot', async () => {
    await seed((db) => setDoc(doc(db, `api_keys/${HASH}`), { userId: 'alice', name: 'k', active: true }));
    await assertFails(updateDoc(doc(bob(), `api_keys/${HASH}`), { active: false }));
    await assertFails(updateDoc(doc(alice(), `api_keys/${HASH}`), { userId: 'bob' }));
    await assertSucceeds(updateDoc(doc(alice(), `api_keys/${HASH}`), { active: false }));
    await assertFails(deleteDoc(doc(bob(), `api_keys/${HASH}`)));
    await assertSucceeds(deleteDoc(doc(alice(), `api_keys/${HASH}`)));
});

// ---------- admin content ----------

test('gallery/templates: public read, admin-only write', async () => {
    await assertSucceeds(getDocs(collection(anon(), 'gallery')));
    await assertFails(setDoc(doc(alice(), 'gallery/g1'), { imageUrl: 'x' }));
    await assertSucceeds(setDoc(doc(roleAdmin(), 'gallery/g1'), { imageUrl: 'x' }));
    await assertFails(setDoc(doc(alice(), 'templates/t1'), { imageUrl: 'x' }));
});

test('unknown collections are denied', async () => {
    await assertFails(setDoc(doc(alice(), 'random/x'), { a: 1 }));
});
