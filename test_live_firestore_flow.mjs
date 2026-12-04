import assert from 'assert';

function makeJwt(uid, email, emailVerified = true) {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    sub: uid,
    user_id: uid,
    email: email,
    email_verified: emailVerified,
    iss: 'https://securetoken.google.com/our-little-universe-dcd75',
    aud: 'our-little-universe-dcd75',
    auth_time: 1700000000,
    iat: 1700000000,
    exp: 1900000000
  })).toString('base64url');
  return `${header}.${payload}.`;
}

const BASE_URL = 'http://127.0.0.1:8080/v1/projects/our-little-universe-dcd75/databases/(default)/documents';

const symaToken = makeJwt('Euc0JLt3kWMveUEIjBwXHfOfvQD3', 'abil@ourlittleuniverse.com', true);
const elaToken = makeJwt('plxSNowjCkOMfUQMAwnZzQPR9Xr1', 'ela@ourlittleuniverse.com', true);
const leleToken = makeJwt('1ArxphLQpAOoOIvH9BKYw0ebD1e2', 'lele@ourlittleuniverse.com', true);
const royanToken = makeJwt('swBN9XodDWRuHE5YbYmeoytrcAx2', 'royan@ourlittleuniverse.com', true);
const strangerToken = makeJwt('attacker-uid-999', 'stranger@example.com', true);
const nyanyaToken = makeJwt('1uwba7MrGVU3xHu57VVLvztskrg2', 'nyanya@ourlittleuniverse.com', true);

async function run() {
  console.log('=== COMPREHENSIVE FIRESTORE LIFECYCLE & SECURITY TEST ===\n');

  // 1. Syma creates meeting inviting Lele, Ela, Royan
  console.log('1. Syma creates meeting inviting Lele, Ela, Royan...');
  const meetingId = 'evt-lifecycle-101';
  const createRes = await fetch(`${BASE_URL}/orbit_events/${meetingId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${symaToken}`
    },
    body: JSON.stringify({
      fields: {
        title: { stringValue: 'Pertemuan Bunga Teratai & Pinwheel' },
        category: { stringValue: 'meeting' },
        date: { stringValue: '2026-11-28' },
        time: { stringValue: '20:00' },
        location: { stringValue: 'Google Meet' },
        description: { stringValue: 'Koordinasi bersama' },
        proposer: { stringValue: 'abil' },
        proposerName: { stringValue: 'Syma (The Windwhisper Kitsune)' },
        proposerUid: { stringValue: 'Euc0JLt3kWMveUEIjBwXHfOfvQD3' },
        proposerEmail: { stringValue: 'abil@ourlittleuniverse.com' },
        participants: {
          arrayValue: {
            values: [
              { stringValue: 'abil' },
              { stringValue: 'lele' },
              { stringValue: 'ela' },
              { stringValue: 'royan' }
            ]
          }
        },
        participantUids: {
          arrayValue: {
            values: [
              { stringValue: 'Euc0JLt3kWMveUEIjBwXHfOfvQD3' },
              { stringValue: '1ArxphLQpAOoOIvH9BKYw0ebD1e2' },
              { stringValue: 'plxSNowjCkOMfUQMAwnZzQPR9Xr1' },
              { stringValue: 'swBN9XodDWRuHE5YbYmeoytrcAx2' }
            ]
          }
        },
        invitedParticipants: {
          arrayValue: {
            values: [
              { stringValue: 'lele' },
              { stringValue: 'ela' },
              { stringValue: 'royan' }
            ]
          }
        },
        invitedParticipantUids: {
          arrayValue: {
            values: [
              { stringValue: '1ArxphLQpAOoOIvH9BKYw0ebD1e2' },
              { stringValue: 'plxSNowjCkOMfUQMAwnZzQPR9Xr1' },
              { stringValue: 'swBN9XodDWRuHE5YbYmeoytrcAx2' }
            ]
          }
        },
        status: { stringValue: 'pending' },
        responses: {
          mapValue: {
            fields: {
              abil: {
                mapValue: {
                  fields: {
                    status: { stringValue: 'accepted' },
                    note: { stringValue: 'Pembuat meeting (Host)' },
                    respondedAt: { stringValue: '2026-11-24T06:00:00.000Z' }
                  }
                }
              },
              lele: {
                mapValue: {
                  fields: {
                    status: { stringValue: 'pending' },
                    note: { stringValue: 'Menunggu konfirmasi' },
                    respondedAt: { nullValue: null }
                  }
                }
              },
              ela: {
                mapValue: {
                  fields: {
                    status: { stringValue: 'pending' },
                    note: { stringValue: 'Menunggu konfirmasi' },
                    respondedAt: { nullValue: null }
                  }
                }
              },
              royan: {
                mapValue: {
                  fields: {
                    status: { stringValue: 'pending' },
                    note: { stringValue: 'Menunggu konfirmasi' },
                    respondedAt: { nullValue: null }
                  }
                }
              }
            }
          }
        },
        createdAt: { stringValue: '2026-11-24T06:00:00.000Z' },
        updatedAt: { stringValue: '2026-11-24T06:00:00.000Z' }
      }
    })
  });
  assert.strictEqual(createRes.status, 200, 'Syma creates meeting');
  const baseDoc = await createRes.json();
  console.log('✓ Step 1 PASS: Syma created meeting (200 OK)');

  // 2. Security Check: Stranger / Uninvited member (Nyanya) tries to respond -> 403
  console.log('2. Security Check: Uninvited character (Nyanya) tries to respond...');
  const uninvitedRes = await fetch(`${BASE_URL}/orbit_events/${meetingId}?updateMask.fieldPaths=responses&updateMask.fieldPaths=status&updateMask.fieldPaths=updatedAt`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${nyanyaToken}` },
    body: JSON.stringify({
      fields: {
        ...baseDoc.fields,
        responses: {
          mapValue: {
            fields: {
              ...baseDoc.fields.responses.mapValue.fields,
              nyanya: {
                mapValue: {
                  fields: {
                    status: { stringValue: 'accepted' },
                    uid: { stringValue: '1uwba7MrGVU3xHu57VVLvztskrg2' },
                    email: { stringValue: 'nyanya@ourlittleuniverse.com' }
                  }
                }
              }
            }
          }
        }
      }
    })
  });
  assert.strictEqual(uninvitedRes.status, 403, 'Uninvited character rejected');
  console.log('✓ Step 2 PASS: Uninvited character rejected with 403 Forbidden!');

  // 3. Security Check: Ela tries to tamper Lele response -> 403
  console.log('3. Security Check: Ela tries to tamper Lele response...');
  const tamperRes = await fetch(`${BASE_URL}/orbit_events/${meetingId}?updateMask.fieldPaths=responses&updateMask.fieldPaths=status&updateMask.fieldPaths=updatedAt`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${elaToken}` },
    body: JSON.stringify({
      fields: {
        ...baseDoc.fields,
        responses: {
          mapValue: {
            fields: {
              ...baseDoc.fields.responses.mapValue.fields,
              lele: {
                mapValue: {
                  fields: {
                    status: { stringValue: 'declined' },
                    note: { stringValue: 'Forged by Ela' },
                    uid: { stringValue: '1ArxphLQpAOoOIvH9BKYw0ebD1e2' },
                    email: { stringValue: 'lele@ourlittleuniverse.com' }
                  }
                }
              }
            }
          }
        }
      }
    })
  });
  assert.strictEqual(tamperRes.status, 403, 'Tampering other responses rejected');
  console.log('✓ Step 3 PASS: Cross-participant tampering rejected with 403 Forbidden!');

  // 4. Ela responds SETUJU -> 200 OK
  console.log('4. Ela clicks SETUJU...');
  const elaAcceptDoc = {
    fields: {
      ...baseDoc.fields,
      responses: {
        mapValue: {
          fields: {
            ...baseDoc.fields.responses.mapValue.fields,
            ela: {
              mapValue: {
                fields: {
                  status: { stringValue: 'accepted' },
                  note: { stringValue: 'Menyetujui jadwal meeting ✨' },
                  uid: { stringValue: 'plxSNowjCkOMfUQMAwnZzQPR9Xr1' },
                  email: { stringValue: 'ela@ourlittleuniverse.com' },
                  respondedAt: { stringValue: new Date().toISOString() }
                }
              }
            }
          }
        }
      },
      status: { stringValue: 'pending' },
      updatedAt: { stringValue: new Date().toISOString() }
    }
  };
  const elaAcceptRes = await fetch(`${BASE_URL}/orbit_events/${meetingId}?updateMask.fieldPaths=responses&updateMask.fieldPaths=status&updateMask.fieldPaths=updatedAt`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${elaToken}` },
    body: JSON.stringify(elaAcceptDoc)
  });
  assert.strictEqual(elaAcceptRes.status, 200, 'Ela accepts meeting');
  console.log('✓ Step 4 PASS: Ela accepted meeting (200 OK)');

  // 5. Lele responds SETUJU -> 200 OK
  console.log('5. Lele clicks SETUJU...');
  const leleAcceptDoc = {
    fields: {
      ...elaAcceptDoc.fields,
      responses: {
        mapValue: {
          fields: {
            ...elaAcceptDoc.fields.responses.mapValue.fields,
            lele: {
              mapValue: {
                fields: {
                  status: { stringValue: 'accepted' },
                  note: { stringValue: 'Siap hadir tepat waktu ✨' },
                  uid: { stringValue: '1ArxphLQpAOoOIvH9BKYw0ebD1e2' },
                  email: { stringValue: 'lele@ourlittleuniverse.com' },
                  respondedAt: { stringValue: new Date().toISOString() }
                }
              }
            }
          }
        }
      },
      status: { stringValue: 'pending' },
      updatedAt: { stringValue: new Date().toISOString() }
    }
  };
  const leleAcceptRes = await fetch(`${BASE_URL}/orbit_events/${meetingId}?updateMask.fieldPaths=responses&updateMask.fieldPaths=status&updateMask.fieldPaths=updatedAt`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${leleToken}` },
    body: JSON.stringify(leleAcceptDoc)
  });
  assert.strictEqual(leleAcceptRes.status, 200, 'Lele accepts meeting');
  console.log('✓ Step 5 PASS: Lele accepted meeting (200 OK)');

  // 6. Royan responds SETUJU -> ALL HAVE ACCEPTED -> Status transitions to confirmed -> 200 OK!
  console.log('6. Royan clicks SETUJU (final participant -> status: confirmed)...');
  const royanAcceptDoc = {
    fields: {
      ...leleAcceptDoc.fields,
      responses: {
        mapValue: {
          fields: {
            ...leleAcceptDoc.fields.responses.mapValue.fields,
            royan: {
              mapValue: {
                fields: {
                  status: { stringValue: 'accepted' },
                  note: { stringValue: 'Hadir!' },
                  uid: { stringValue: 'swBN9XodDWRuHE5YbYmeoytrcAx2' },
                  email: { stringValue: 'royan@ourlittleuniverse.com' },
                  respondedAt: { stringValue: new Date().toISOString() }
                }
              }
            }
          }
        }
      },
      status: { stringValue: 'confirmed' },
      updatedAt: { stringValue: new Date().toISOString() }
    }
  };
  const royanAcceptRes = await fetch(`${BASE_URL}/orbit_events/${meetingId}?updateMask.fieldPaths=responses&updateMask.fieldPaths=status&updateMask.fieldPaths=updatedAt`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${royanToken}` },
    body: JSON.stringify(royanAcceptDoc)
  });
  assert.strictEqual(royanAcceptRes.status, 200, 'Royan accepts meeting & status becomes confirmed');
  console.log('✓ Step 6 PASS: Royan accepted meeting and status transitioned to confirmed (200 OK)!');

  console.log('\n================================================================');
  console.log('🎉 ALL 6 COMPREHENSIVE TESTS PASSED WITH 100% SUCCESS! 🎉');
  console.log('================================================================');
}

run().catch(e => {
  console.error('Test error:', e);
  process.exit(1);
});
