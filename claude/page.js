// Signs in with Google, then: with an authorization_id in the address, asks whether Claude may in; without one, shows
// whether it is connected, with Disconnect. The sign-in lasts only for this tab and is ended as soon as the page is done.
'use strict';
const SERVER = 'https://vijshsopvdkyzicdwfmv.supabase.co';
const KEY = 'sb_publishable_lJmnQAebQuMe0V6E6bt-KQ_qoosfvcV'; // Meant to be public, the same as in lib/account.dart.

const box = document.getElementById('page');
const kept = sessionStorage;
const here = location.origin + location.pathname;

/** A small piece of the page. Text always goes in as text, never as HTML. */
function el(tag, content, more = {}) {
  const e = Object.assign(document.createElement(tag), more);
  e.append(...[content].flat());
  return e;
}
const list = (items, tag = 'ul') => el(tag, items.map((t) => el('li', t)));
const card = (title, ...rest) => el('section', [el('h2', title), ...rest]);

function button(text, does, kind = '') {
  const b = el('button', text, { type: 'button', className: kind });
  b.onclick = async () => {
    const all = [...box.querySelectorAll('button')];
    all.forEach((x) => { x.disabled = true; });
    try { await does(); } catch (e) { problem(e); }
  };
  return b;
}

function show(title, ...rest) {
  const h = el('h1', title, { tabIndex: -1 });
  box.replaceChildren(h, ...rest);
  h.focus({ preventScroll: true });
}

class Refused extends Error {
  constructor(status, code) { super(code || String(status)); this.status = status; }
}

async function ask(path, { method = 'GET', body } = {}) {
  const token = kept.getItem('token');
  const r = await fetch(SERVER + '/auth/v1' + path, {
    method,
    headers: { apikey: KEY, ...(token && { Authorization: 'Bearer ' + token }), ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
  });
  const answer = await r.json().catch(() => ({}));
  if (!r.ok) throw new Refused(r.status, answer.error_code);
  return answer;
}

function problem(e) {
  console.warn('My table:', e.status || '', e.message);
  if (e instanceof Refused && (e.status === 401 || e.status === 403)) {
    kept.removeItem('token');
    return welcome('Your sign-in has ended. Please sign in again.');
  }
  if (e instanceof Refused && (e.status === 404 || e.status === 400) && kept.getItem('asking')) {
    kept.removeItem('asking');
    signOut();
    return show('This request has ended', el('p', 'It was used already, or it waited longer than ten minutes. Nothing was connected.'),
      el('p', 'Go back to Claude and choose Connect again.'));
  }
  show('That didn’t work', el('p', 'My table couldn’t be reached, or gave an answer this page doesn’t know. Check your connection and try again.'),
    button('Try again', start, 'main'));
}

const base64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');

async function signIn() {
  const secret = base64(crypto.getRandomValues(new Uint8Array(48)));
  kept.setItem('secret', secret);
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  location.assign(SERVER + '/auth/v1/authorize?' + new URLSearchParams({
    provider: 'google', redirect_to: here, code_challenge: base64(new Uint8Array(hash)), code_challenge_method: 's256', prompt: 'select_account',
  }));
}

/** Ends this page's own sign-in. Claude's access is separate, and so is the app's. */
async function signOut() {
  try { await ask('/logout?scope=local', { method: 'POST' }); } catch (_) { /* It ends by itself within the hour. */ }
  kept.removeItem('token');
}

function welcome(wrong) {
  const asking = kept.getItem('asking');
  show(asking ? 'Claude would like to see your table' : 'My table and Claude',
    ...(wrong ? [el('p', wrong, { className: 'wrong' })] : []),
    el('p', asking ? 'First sign in with the Google account you use in My table. Then you choose what happens.'
      : 'Sign in to see whether Claude is connected to your table, or to disconnect it.'),
    button('Continue with Google', signIn, 'main'));
}

function leaveTo(address) {
  const to = new URL(address);
  const thisComputer = to.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(to.hostname);
  if (to.protocol !== 'https:' && !thisComputer) throw new Error('Not a web address');
  kept.removeItem('asking');
  location.replace(to.href);
}

async function consent(id) {
  const path = '/oauth/authorizations/' + encodeURIComponent(id);
  const about = await ask(path);
  // Allowed before, and still connected.
  if (!about.client) {
    await signOut();
    return leaveTo(about.redirect_url);
  }
  const name = about.client.name || 'An assistant';
  const answer = async (action) => {
    const { redirect_url } = await ask(path + '/consent', { method: 'POST', body: { action } });
    await signOut();
    leaveTo(redirect_url);
  };
  show(`Let ${name} see your table?`,
    el('p', [`You’re signed in as `, el('strong', about.user.email), `. Your answer goes to `, el('strong', new URL(about.redirect_uri).hostname), '.'],
      { className: 'who' }),
    card(`${name} can`, list([
      'Find your places, with their address, cuisine, hours, links and what to order',
      'Read your notes, how much you want to go, and whether you’ve been',
      'Add a place, at most 20 a day',
    ])),
    card(`${name} can’t`, list([
      'Change or delete a place',
      'See your memories: the words, how it felt, the day or the photos',
      'See Our table, or where you are',
    ])),
    el('p', 'What it looks up becomes part of your chat there. The connection itself also holds your name, your email address and your ' +
      'answers to the first questions, such as your favourite city; they aren’t shown in the chat. You can end this at any time on this page.',
      { className: 'small' }),
    button('Allow', () => answer('approve'), 'main'),
    button('Don’t allow', () => answer('deny')),
    button('Use another account', async () => { await signOut(); await signIn(); }, 'link'));
}

async function overview() {
  const grants = await ask('/user/oauth/grants');
  const out = button('Sign out of this page', async () => { await signOut(); welcome(); }, 'link');
  if (!grants.length) {
    return show('Claude isn’t connected', el('p', 'Nobody but you can see your table through Claude.'),
      card('To connect it', list([
        'In Claude, open Customize, then Connectors.',
        'Choose My table, then Connect.',
        'Sign in here, and choose Allow.',
      ], 'ol')), out);
  }
  show(grants.length === 1 ? `${grants[0].client.name} is connected` : 'These are connected',
    ...grants.map((g) => card(g.client.name,
      el('p', 'Since ' + new Date(g.granted_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) +
        '. It can find and add places. It can’t change or delete them, or see your memories.'),
      button('Disconnect', async () => {
        await ask('/user/oauth/grants?client_id=' + encodeURIComponent(g.client.id), { method: 'DELETE' });
        await signOut();
        show(`${g.client.name} is disconnected`, el('p', 'It can’t see or add anything any more, starting now. Your places stay as they are.'),
          el('p', 'What it looked up before is still in your chats there, until you delete those.'));
      }, 'main'))),
    out);
}

async function start() {
  try {
    const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1));
    if (location.search || location.hash) history.replaceState(null, '', here);
    if (q.get('authorization_id')) kept.setItem('asking', q.get('authorization_id'));
    if (q.get('error') || h.get('error')) return welcome('The sign-in with Google didn’t finish. Please try again.');
    const secret = kept.getItem('secret');
    if (q.get('code') && secret) {
      kept.removeItem('secret');
      const s = await ask('/token?grant_type=pkce', { method: 'POST', body: { auth_code: q.get('code'), code_verifier: secret } })
        .catch((e) => { if (e instanceof Refused) return null; throw e; });
      if (!s) return welcome('The sign-in with Google didn’t finish. Please try again.');
      kept.setItem('token', s.access_token);
    }
    if (!kept.getItem('token')) return welcome();
    await (kept.getItem('asking') ? consent(kept.getItem('asking')) : overview());
  } catch (e) { problem(e); }
}

// Inside another site's frame someone could be tricked into pressing Allow, so there it stays empty.
if (window.top === window.self) start();
else box.replaceChildren(el('p', 'Open this page in a tab of its own.'));
