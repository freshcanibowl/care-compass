/* Supabase 云端存档备份 — 主人与宠物：末日冒险 */
/* 纯 REST 实现，无 SDK 依赖。配置见 config.js */
(function () {
'use strict';
var CFG = window.SUPABASE_CONFIG || {};
var URL = CFG.url, KEY = CFG.key;
var TABLE = 'game_saves';
var PLAYER_ID = null;
var enabled = !!(URL && KEY);

function getPlayerId() {
  if (PLAYER_ID) return PLAYER_ID;
  try {
    PLAYER_ID = localStorage.getItem('zpa_player_id');
    if (!PLAYER_ID) {
      PLAYER_ID = 'player-' + Math.random().toString(36).slice(2, 10);
      localStorage.setItem('zpa_player_id', PLAYER_ID);
    }
  } catch (e) { PLAYER_ID = 'player-anon'; }
  return PLAYER_ID;
}

// 云端备份存档（每夜结束 + 营地救援时调用）
function backupSave(snap) {
  if (!enabled) return Promise.resolve({ skipped: true });
  return fetch(URL + '/rest/v1/' + TABLE, {
    method: 'POST',
    headers: {
      'apikey': KEY, 'Authorization': 'Bearer ' + KEY,
      'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates'
    },
    body: JSON.stringify({
      player_id: getPlayerId(),
      wood: snap.wood, food: snap.food, night: snap.night,
      owner_hp: Math.round(snap.ownerHp), camp_rescued: snap.campRescued
    })
  }).then(function (r) { return { ok: r.ok }; })
    .catch(function (e) { return { ok: false, error: String(e) }; });
}

// 读取最近一份云端存档
function loadSave() {
  if (!enabled) return Promise.resolve(null);
  return fetch(URL + '/rest/v1/' + TABLE + '?player_id=eq.' + encodeURIComponent(getPlayerId()) + '&order=saved_at.desc&limit=1', {
    headers: { 'apikey': KEY, 'Authorization': 'Bearer ' + KEY }
  }).then(function (r) { return r.json(); })
    .then(function (rows) { return rows && rows[0] ? rows[0] : null; })
    .catch(function () { return null; });
}

window.CloudSave = { backup: backupSave, load: loadSave, playerId: getPlayerId, enabled: enabled };
})();
