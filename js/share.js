/*
 * share.js — Encodage/décodage d'un niveau dans une chaîne pour l'URL.
 *
 * Un niveau partagé est un petit objet JSON encodé en base64 (compatible
 * Unicode) puis placé dans le fragment d'URL : index.html#lvl=<data>.
 * Utilisé par l'éditeur (js/creator.js) et par le jeu (js/game.js).
 */

(function (global) {
  'use strict';

  // Champs conservés dans un niveau partagé (les autres prennent les défauts).
  const FIELDS = ['title', 'map', 'goal', 'par', 'heroHp', 'enemyHp', 'heroDamage', 'enemyDamage'];

  function encodeLevel(level) {
    const slim = {};
    for (const f of FIELDS) if (level[f] !== undefined) slim[f] = level[f];
    const json = JSON.stringify(slim);
    // btoa ne gère pas l'Unicode directement -> on encode en UTF-8 d'abord.
    const b64 = btoa(unescape(encodeURIComponent(json)));
    return encodeURIComponent(b64);
  }

  function decodeLevel(str) {
    try {
      const b64 = decodeURIComponent(str);
      const json = decodeURIComponent(escape(atob(b64)));
      const obj = JSON.parse(json);
      if (!obj || !Array.isArray(obj.map)) return null;
      return obj;
    } catch (e) {
      return null;
    }
  }

  // Lit un niveau partagé depuis le fragment courant (#lvl=...), ou null.
  function levelFromHash() {
    const m = (global.location.hash || '').match(/lvl=([^&]+)/);
    return m ? decodeLevel(m[1]) : null;
  }

  global.Game = global.Game || {};
  global.Game.encodeLevel = encodeLevel;
  global.Game.decodeLevel = decodeLevel;
  global.Game.levelFromHash = levelFromHash;
})(window);
