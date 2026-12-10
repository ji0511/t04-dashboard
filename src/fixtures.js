
import normalD1A from '../fixtures/normal-d1-a.json';
import normalD1B from '../fixtures/normal-d1-b.json';
import normalD2 from '../fixtures/normal-d2.json';
import timeout from '../fixtures/timeout.json';
import auth401 from '../fixtures/auth-401.json';
import rate429 from '../fixtures/rate-429.json';
import offline from '../fixtures/offline.json';
import schemaBreak from '../fixtures/schema-break.json';
import recoverD2 from '../fixtures/recover-d2.json';

export const fixtures = {
  'T04-NORMAL-D1-A': normalD1A,
  'T04-NORMAL-D1-B': normalD1B,
  'T04-NORMAL-D2': normalD2,
  'T04-TIMEOUT': timeout,
  'T04-AUTH-401': auth401,
  'T04-RATE-429': rate429,
  'T04-OFFLINE': offline,
  'T04-SCHEMA-BREAK': schemaBreak,
  'T04-RECOVER-D2': recoverD2
};
