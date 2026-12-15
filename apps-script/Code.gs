/**
 * PyMoDAQ Logo Lab: storage for submissions and votes.
 * Bound to a Google Sheet. Two tabs are created automatically:
 *   designs: id | ts | voter | name | rank | note | code | hidden
 *   votes:   ts | voter | designId
 * To hide an entry from the gallery, type TRUE in its "hidden" cell.
 */
var MAX_VOTES_PER_VOTER = 40, MAX_ACTIONS_PER_HOUR = 60;

function sheet_(name, header) {
  var ss = SpreadsheetApp.getActive(), s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); s.appendRow(header); s.setFrozenRows(1); }
  return s;
}
function designs_() { return sheet_('designs', ['id', 'ts', 'voter', 'name', 'rank', 'note', 'code', 'hidden']); }
function votes_() { return sheet_('votes', ['ts', 'voter', 'designId']); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function clean_(t, n) {
  t = String(t == null ? '' : t).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  return /^[=+\-@]/.test(t) ? "'" + t : t;   // stop spreadsheet formulas
}
function okVoter_(v) { return /^[A-Za-z0-9-]{8,64}$/.test(String(v || '')); }

function list_(voter) {
  var d = designs_().getDataRange().getValues(), v = votes_().getDataRange().getValues(), counts = {}, mine = {}, i;
  for (i = 1; i < v.length; i++) { counts[v[i][2]] = (counts[v[i][2]] || 0) + 1; if (v[i][1] === voter) mine[v[i][2]] = true; }
  var rows = [];
  for (i = 1; i < d.length; i++) {
    if (String(d[i][7]).toUpperCase() === 'TRUE') continue;
    rows.push({ id: d[i][0], name: d[i][3], rank: d[i][4], note: d[i][5], code: d[i][6], votes: counts[d[i][0]] || 0, mine: !!mine[d[i][0]] });
  }
  return { designs: rows };
}

function doGet(e) {
  var p = e.parameter || {};
  if (p.action === 'list') return out_(list_(String(p.voter || '')));
  return out_({ error: 'unknown action' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var b = JSON.parse(e.postData.contents);
    if (!okVoter_(b.voter)) return out_({ ok: false, error: 'bad voter' });
    var cache = CacheService.getScriptCache(), key = 'n' + b.voter, n = Number(cache.get(key) || 0);
    if (n >= MAX_ACTIONS_PER_HOUR) return out_({ ok: false, error: 'too many requests, try later' });
    cache.put(key, String(n + 1), 3600);

    if (b.action === 'submit') {
      if (b.website) return out_({ ok: true });                       // honeypot: pretend success
      var rank = Number(b.rank), code = String(b.code || '');
      if (!(rank >= 1 && rank <= 3)) return out_({ ok: false, error: 'bad rank' });
      if (!/^PMQ1:[A-Za-z0-9_-]{4,3500}$/.test(code)) return out_({ ok: false, error: 'bad design code' });
      var s = designs_(), d = s.getDataRange().getValues(), row = -1, id = null;
      for (var i = 1; i < d.length; i++) if (d[i][2] === b.voter && Number(d[i][4]) === rank) { row = i + 1; id = d[i][0]; break; }
      var rec = [id || Utilities.getUuid().slice(0, 8), new Date(), b.voter, clean_(b.name, 40), rank, clean_(b.note, 140), code, ''];
      if (row > 0) { rec[7] = s.getRange(row, 8).getValue(); s.getRange(row, 1, 1, 8).setValues([rec]); } else s.appendRow(rec);
      return out_({ ok: true, id: rec[0] });
    }

    if (b.action === 'vote') {
      var did = String(b.id || ''), dd = designs_().getDataRange().getValues(), found = false;
      for (var j = 1; j < dd.length; j++) if (dd[j][0] === did && String(dd[j][7]).toUpperCase() !== 'TRUE') { found = true; break; }
      if (!found) return out_({ ok: false, error: 'unknown design' });
      var vs = votes_(), vv = vs.getDataRange().getValues(), at = -1, total = 0;
      for (var k = 1; k < vv.length; k++) { if (vv[k][1] === b.voter) { total++; if (vv[k][2] === did) at = k + 1; } }
      if (b.on) { if (at < 0) { if (total >= MAX_VOTES_PER_VOTER) return out_({ ok: false, error: 'vote limit reached' }); vs.appendRow([new Date(), b.voter, did]); } }
      else if (at > 0) vs.deleteRow(at);
      return out_({ ok: true });
    }
    return out_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return out_({ ok: false, error: 'server error' });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}
