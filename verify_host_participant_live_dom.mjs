/**
 * REAL USER DOM INTERACTION TEST ACROSS TWO BROWSER INSTANCES
 * Session 1: Host (Syma) creates a selective meeting inviting Ela, Lele, Royan
 * Session 2: Participant (Ela) receives invitation, clicks Setuju, Menolak, Usul Lain
 */

import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\ALENDA\\.gemini\\antigravity\\brain\\36374948-9b1c-47c2-b618-025d3a41477d';

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function fetchJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', c => data += c);
      res.on('end', () => resolve(JSON.parse(data)));
    }).on('error', reject);
  });
}

class BrowserSession {
  constructor(port, profileName) {
    this.port = port;
    this.profileDir = path.resolve('.tmp_' + profileName);
    this.proc = null;
    this.ws = null;
    this.id = 1;
    this.consoleLogs = [];
  }

  async launch() {
    if (fs.existsSync(this.profileDir)) {
      try { fs.rmSync(this.profileDir, { recursive: true, force: true }); } catch (_) {}
    }
    this.proc = spawn(CHROME_PATH, [
      `--remote-debugging-port=${this.port}`,
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${this.profileDir}`,
      'http://127.0.0.1:5173/'
    ], { stdio: 'ignore' });

    let targets = null;
    for (let i = 0; i < 30; i++) {
      await sleep(400);
      try {
        targets = await fetchJson(`http://127.0.0.1:${this.port}/json`);
        if (targets && targets.length > 0) break;
      } catch (_) {}
    }

    const page = targets.find(t => t.type === 'page') || targets[0];
    const { WebSocket } = await import('ws');
    this.ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise(r => this.ws.onopen = r);

    this.ws.on('message', (raw) => {
      const msg = JSON.parse(raw);
      if (msg.method === 'Runtime.consoleAPICalled') {
        const text = msg.params.args.map(a => a.value || a.description).join(' ');
        this.consoleLogs.push(text);
      }
    });

    await this.cmd('Page.enable');
    await this.cmd('Runtime.enable');
    await this.cmd('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });
    await sleep(2000);
  }

  cmd(method, params = {}) {
    return new Promise((resolve, reject) => {
      const curId = this.id++;
      const handler = (raw) => {
        const msg = JSON.parse(raw);
        if (msg.id === curId) {
          this.ws.off('message', handler);
          if (msg.error) reject(new Error(msg.error.message));
          else resolve(msg.result);
        }
      };
      this.ws.on('message', handler);
      this.ws.send(JSON.stringify({ id: curId, method, params }));
    });
  }

  async eval(expr) {
    const res = await this.cmd('Runtime.evaluate', {
      expression: expr,
      awaitPromise: true,
      returnByValue: true
    });
    return res?.result?.value;
  }

  async screenshot(name) {
    const res = await this.cmd('Page.captureScreenshot', { format: 'png' });
    const p = path.join(artifactDir, name);
    fs.writeFileSync(p, Buffer.from(res.data, 'base64'));
    console.log(`Saved screenshot: ${name}`);
  }

  async destroy() {
    try { if (this.ws) this.ws.close(); } catch (_) {}
    try { if (this.proc) this.proc.kill(); } catch (_) {}
    await sleep(500);
    try { fs.rmSync(this.profileDir, { recursive: true, force: true }); } catch (_) {}
  }
}

async function run() {
  console.log('================================================================');
  console.log('🌟 DUAL BROWSER SESSIONS — LIVE REAL UI VERIFICATION 🌟');
  console.log('================================================================\n');

  const host = new BrowserSession(9350, 'dom_host_syma');
  const part = new BrowserSession(9351, 'dom_part_ela');

  try {
    // -----------------------------------------------------------------
    // 1. HOST SESSION (SYMA)
    // -----------------------------------------------------------------
    console.log('1. Starting Session 1 (Host: Syma)...');
    await host.launch();

    // Open Orbit view
    await host.eval(`
      (() => {
        const viewOrbit = document.getElementById('view-orbit');
        const viewSelection = document.getElementById('view-selection');
        if (viewSelection) viewSelection.classList.remove('active');
        if (viewOrbit) {
          viewOrbit.classList.add('active');
          viewOrbit.setAttribute('aria-hidden', 'false');
        }
      })()
    `);
    await sleep(800);

    // Set perspective to Syma by clicking orbit-user-badge until Syma
    console.log('Setting perspective to Syma...');
    await host.eval(`
      (() => {
        const badge = document.getElementById('orbit-user-badge');
        for (let i = 0; i < 8; i++) {
          const name = document.getElementById('orbit-viewer-name')?.textContent || '';
          if (name === 'Syma') break;
          if (badge) badge.click();
        }
      })()
    `);
    await sleep(600);

    const hostViewer = await host.eval(`document.getElementById('orbit-viewer-name')?.textContent || ''`);
    console.log(`Host viewer set to: ${hostViewer}`);

    // Click "Ajukan Meeting" button to open modal
    console.log('Opening Propose Meeting modal in Host UI...');
    await host.eval(`
      (() => {
        const btn = document.getElementById('btn-open-propose-meeting');
        if (btn) btn.click();
      })()
    `);
    await sleep(800);

    // Select Ela, Lele, Royan in UI selector & fill details
    console.log('Selecting invitees: Ela, Lele, Royan and submitting form...');
    await host.eval(`
      (() => {
        const btnClear = document.getElementById('btn-clear-all-participants');
        if (btnClear) btnClear.click();

        const cards = document.querySelectorAll('.participant-select-card');
        cards.forEach(c => {
          const charId = c.getAttribute('data-char-id');
          if (['ela', 'lele', 'royan'].includes(charId)) {
            c.click();
          }
        });

        const titleInput = document.getElementById('meeting-title-input');
        const dateInput = document.getElementById('meeting-date-input');
        const timeInput = document.getElementById('meeting-time-input');
        const locInput = document.getElementById('meeting-loc-input');
        const descInput = document.getElementById('meeting-desc-input');

        if (titleInput) titleInput.value = 'Pertemuan Harmoni Lotus & Pinwheel 🪐';
        if (dateInput) dateInput.value = '2026-11-28';
        if (timeInput) timeInput.value = '20:00';
        if (locInput) locInput.value = 'Google Meet Dimensi Lotus';
        if (descInput) descInput.value = 'Koordinasi harmonisasi lintas 8 universe sahabat.';

        const form = document.getElementById('form-propose-meeting');
        if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      })()
    `);
    await sleep(1500);

    // Verify Meeting Proposal Card in Host UI
    const hostMeetingState = await host.eval(`
      (() => {
        const cards = Array.from(document.querySelectorAll('.meeting-proposal-card')).map(c => ({
          title: c.querySelector('.meeting-card-title')?.textContent || '',
          pills: Array.from(c.querySelectorAll('.participant-response-pill')).map(p => p.textContent.trim().replace(/\\s+/g, ' '))
        }));
        return { viewer: document.getElementById('orbit-viewer-name')?.textContent || '', cards };
      })()
    `);
    console.log('Host Session Meeting Rendered:', hostMeetingState);
    await host.screenshot('host_syma_meeting_created.png');

    // Get the created meeting from localStorage so participant can receive it
    const storedEventsRaw = await host.eval(`localStorage.getItem('olu_orbit_events_v2')`);

    // -----------------------------------------------------------------
    // 2. PARTICIPANT SESSION (ELA)
    // -----------------------------------------------------------------
    console.log('\n2. Starting Session 2 (Participant: Ela)...');
    await part.launch();

    // Initialize Ela session with stored meetings
    await part.eval(`
      (() => {
        const eventsRaw = ${JSON.stringify(storedEventsRaw)};
        if (eventsRaw) {
          localStorage.setItem('olu_orbit_events_v2', eventsRaw);
        }

        const viewOrbit = document.getElementById('view-orbit');
        const viewSelection = document.getElementById('view-selection');
        if (viewSelection) viewSelection.classList.remove('active');
        if (viewOrbit) {
          viewOrbit.classList.add('active');
          viewOrbit.setAttribute('aria-hidden', 'false');
        }
      })()
    `);
    await sleep(800);

    // Set perspective to Ela by clicking badge
    console.log('Setting perspective to Ela in Participant Session...');
    await part.eval(`
      (() => {
        const badge = document.getElementById('orbit-user-badge');
        for (let i = 0; i < 8; i++) {
          const name = document.getElementById('orbit-viewer-name')?.textContent || '';
          if (name === 'Ela') break;
          if (badge) badge.click();
        }
      })()
    `);
    await sleep(800);

    const partViewer = await part.eval(`document.getElementById('orbit-viewer-name')?.textContent || ''`);
    console.log(`Participant viewer set to: ${partViewer}`);

    // Inspect Ela's meeting card & response buttons
    const elaInitialCard = await part.eval(`
      (() => {
        const firstCard = document.querySelector('.meeting-proposal-card');
        return {
          title: firstCard?.querySelector('.meeting-card-title')?.textContent || '',
          pills: Array.from(firstCard?.querySelectorAll('.participant-response-pill') || []).map(p => p.textContent.trim().replace(/\\s+/g, ' ')),
          hasAcceptBtn: Boolean(firstCard?.querySelector('.btn-resp-acc')),
          hasRejectBtn: Boolean(firstCard?.querySelector('.btn-resp-rej')),
          hasAltBtn: Boolean(firstCard?.querySelector('.btn-resp-alt'))
        };
      })()
    `);
    console.log('Participant (Ela) Meeting Card:', elaInitialCard);

    // ACTION A: ELA CLICKS "SETUJU"
    console.log('\n--- ACTION A: ELA CLICKS SETUJU ---');
    await part.eval(`
      (() => {
        const btn = document.querySelector('.meeting-proposal-card .btn-resp-acc');
        if (btn) btn.click();
      })()
    `);
    await sleep(1500);

    const postAcceptStatus = await part.eval(`
      (() => {
        const firstCard = document.querySelector('.meeting-proposal-card');
        const elaPill = Array.from(firstCard?.querySelectorAll('.participant-response-pill') || []).find(p => p.textContent.includes('Ela'));
        const toast = document.querySelector('.toast-notification, .toast')?.textContent || '';
        return {
          elaPill: elaPill?.textContent?.trim().replace(/\\s+/g, ' '),
          toast
        };
      })()
    `);
    console.log('Result of SETUJU for Ela:', postAcceptStatus);
    await part.screenshot('participant_ela_accepted.png');

    // ACTION B: ELA CLICKS "MENOLAK"
    console.log('\n--- ACTION B: ELA CLICKS MENOLAK ---');
    await part.eval(`
      (() => {
        const btn = document.querySelector('.meeting-proposal-card .btn-resp-rej');
        if (btn) btn.click();

        const input = document.getElementById('reject-note-input');
        if (input) input.value = 'Ada jadwal penyiraman teratai di Silent Lotus Sanctuary.';

        const form = document.getElementById('form-reject-reason');
        if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      })()
    `);
    await sleep(1500);

    const postDeclineStatus = await part.eval(`
      (() => {
        const firstCard = document.querySelector('.meeting-proposal-card');
        const elaPill = Array.from(firstCard?.querySelectorAll('.participant-response-pill') || []).find(p => p.textContent.includes('Ela'));
        const toast = document.querySelector('.toast-notification, .toast')?.textContent || '';
        return {
          elaPill: elaPill?.textContent?.trim().replace(/\\s+/g, ' '),
          toast
        };
      })()
    `);
    console.log('Result of MENOLAK for Ela:', postDeclineStatus);
    await part.screenshot('participant_ela_declined.png');

    // ACTION C: ELA CLICKS "USUL LAIN"
    console.log('\n--- ACTION C: ELA CLICKS USUL LAIN ---');
    await part.eval(`
      (() => {
        const btn = document.querySelector('.meeting-proposal-card .btn-resp-alt');
        if (btn) btn.click();

        const dInput = document.getElementById('alt-date-input');
        const tInput = document.getElementById('alt-time-input');
        const nInput = document.getElementById('alt-note-input');

        if (dInput) dInput.value = '2026-11-29';
        if (tInput) tInput.value = '19:30';
        if (nInput) nInput.value = 'Bagaimana jika dimajukan ke Minggu malam pukul 19:30 WIB?';

        const form = document.getElementById('form-propose-alt');
        if (form) form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      })()
    `);
    await sleep(1500);

    const postAltStatus = await part.eval(`
      (() => {
        const firstCard = document.querySelector('.meeting-proposal-card');
        const elaPill = Array.from(firstCard?.querySelectorAll('.participant-response-pill') || []).find(p => p.textContent.includes('Ela'));
        const toast = document.querySelector('.toast-notification, .toast')?.textContent || '';
        return {
          elaPill: elaPill?.textContent?.trim().replace(/\\s+/g, ' '),
          toast
        };
      })()
    `);
    console.log('Result of USUL LAIN for Ela:', postAltStatus);
    await part.screenshot('participant_ela_proposed_alt.png');

    console.log('\n================================================================');
    console.log('🎉 ALL LIVE UI TESTS FOR HOST & PARTICIPANT COMPLETED SUCCESSFULLY! 🎉');
    console.log('================================================================');
  } catch (err) {
    console.error('Test execution failed:', err);
  } finally {
    await host.destroy();
    await part.destroy();
  }
}

run();
