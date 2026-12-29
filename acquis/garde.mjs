// Ce qui est acquis reste (demandé par Max le 28/12/2026 : « toujours améliorer des trucs, jamais enlever des trucs »).
//   node acquis/garde.mjs            avant chaque mise en ligne : refuse si un bouton a disparu ou si une carte a perdu quelque chose
//   node acquis/garde.mjs --depuis=432c401   montre tout ce qui a disparu depuis une ancienne version (pour chercher un oubli)
// 1) Les boutons, menus et champs de la version en ligne sont comparés à ceux de la nouvelle. S'il en manque un : refusé.
//    Enlevé ou renommé exprès ? On l'écrit dans acquis/enleves.json avec la raison. « Max l'a demandé » ou « renommé en … », jamais « plus utile ».
// 2) Certaines choses vont toujours ensemble (LISTE) : une carte qui sert à noter a TOUJOURS le cœur, la 6e étoile, l'avis… même si on la refait à neuf.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const R = new URL('../', import.meta.url), D = R.pathname.replace(/^\/([A-Za-z]:)/, '$1'), FIC = ['index.html', 'nocta/app.mjs', 'nocta/tele.mjs'];
const depuis = (process.argv.find(a => a.startsWith('--depuis=')) || '').slice(9), ref = depuis || 'origin/main';
const lis = f => fs.readFileSync(new URL(f, R), 'utf8').replace(/\r\n/g, '\n');
const avant = f => { try { return execFileSync('git', ['show', ref + ':' + f], { cwd: decodeURIComponent(D), encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).replace(/\r\n/g, '\n'); } catch { return ''; } };

/* ---------- 1) ce qui se touche ---------- */
function touches(t) {
  const S = new Set(), mets = (q, x) => { x = x.replace(/\\'/g, "'").replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim(); if (x.length > 1 && /[a-zà-ÿ]/i.test(x)) S.add(q + ' « ' + x + ' »'); };
  for (const m of t.matchAll(/\b(aria-label|title|placeholder)="((?:[^"'<>+{}$]|\\'){2,70})"/g)) mets(m[1] === 'placeholder' ? 'champ' : 'bouton', m[2]);
  for (const m of t.matchAll(/<(button|option|summary|label)\b(?:[^<>]|(?<==)>){0,400}>((?:[^<>'"+{}$]|\\'){2,60})</g)) mets(m[1] === 'option' ? 'choix' : 'bouton', m[2]);
  for (const m of t.matchAll(/<(?:button|input|select|textarea)\b[^<>]{0,200}\bid="([\w-]{3,40})"/g)) S.add('élément #' + m[1]);
  return S;
}
const A = touches(FIC.map(avant).join('\n')), B = touches(FIC.map(lis).join('\n')), brut = FIC.map(lis).join('\n').replace(/\\'/g, "'");
const ok = JSON.parse(lis('acquis/enleves.json')), vu = x => ok.some(o => o.quoi === x);
/* un texte qui a juste changé de place (dans une variable, un autre bouton) n'est pas perdu */
const perdus = [...A].filter(x => !B.has(x) && !vu(x)).filter(x => { const m = /« (.*) »$/.exec(x); return m ? !brut.includes(m[1]) : !brut.includes(x.slice(9)); });
if (depuis) { console.log(perdus.length + ' chose(s) disparue(s) depuis ' + depuis + (perdus.length ? '\n  ' + perdus.join('\n  ') : '')); process.exit(0); }

/* ---------- 2) ce qui va toujours ensemble : [où, quoi, début du morceau, fin du morceau, { nom : repère }] ---------- */
const COEUR = 'Coup de cœur';
const LISTE = [
  ['La carte de note, après un film ou un épisode', 'function a32Carte(q)', 'function a32Pose(', { 'six étoiles (la 6e est rouge)': 'N=6', 'le cœur': 'a32Coeur(o,co,1)', 'le cœur est gardé': 'av.co=', 'la note exacte et les étoiles': 'a32NoteH(N)', 'les smileys': 'a32-em', 'le petit avis': '<textarea', 'la date': 'type="date"' }],
  ['La carte de note de plusieurs épisodes', 'function a32Groupe(L,q)', 'function a32Quitte(', { 'six étoiles (la 6e est rouge)': 'a32NoteH(6', 'le cœur': 'a32Coeur(z,co,1)', 'le cœur est gardé': "'dm','co'", 'les smileys': 'a32-em', 'le petit avis': '<textarea', 'la date': 'type="date"' }],
  ['Les étoiles de ces cartes', 'function a32NoteH(', 'function a32Note(', { 'le cœur à côté des étoiles': COEUR, 'la note tapée au dixième': 'a32-vi', '− et +': 'data-p="-1"' }],
  ['Ce qui est rangé dans la collection', 'function a32Va()', 'function a32Garde(', { 'le cœur d’un film': 'it.fav=!!x.co', 'le cœur d’un épisode': 'ep.fav=!!x.co', 'la 6e étoile d’un film': 'it.bang=', 'l’avis': 'it.review=x.txt', 'le smiley': 'it.emo=x.emo' }],
  ['« Alors, ton avis ? » (fini sur Stremio)', 'function av27Show(', "/* en arrivant : on attend", { 'six étoiles': '[1,2,3,4,5,6]', 'le cœur': COEUR, 'l’avis': '<textarea' }],
  ['« Soirée faite »', 'function openNightDone(n)', 'function planFeedback(', { 'six étoiles': '[1,2,3,4,5,6]', 'le cœur': 'nd-fav', 'l’avis': '<textarea' }],
  ['Les épisodes dans la fiche', 'data-ereact=', 'data-ec=', { 'six étoiles': '★★★★★★', 'le cœur': COEUR, 'la note exacte': 'ep-rn' }],
  ['La page Programme', '/* PROG34 début */', '/* PROG34 fin */', { 'chercher un film ou une série': 'Ajouter un film ou une série', 'les épisodes qui manquent': 'function manque(', 'l’heure de départ': 'data-c="h"', 'le jour': 'data-c="d"', 'pause entre deux titres': 'data-c="p"', 'pause entre deux épisodes': 'data-c="q"', 'l’heure du lit': 'data-c="f"', 'une pause à soi avant chaque titre': "'g+'", 'ajouter une pause, un repas': 'data-a="pause"', 'pas avant telle heure': "'fixe'", 'déplacer (glisser, monter, descendre)': 'data-draghandle', 'couper une série en deux': "'coupe'", 'regarder': "'joue'", 'recaler sur maintenant': 'data-a="recale"', 'envoyer': 'data-a="envoie"', 'annuler': 'data-a="annule"', 'mes anciens marathons': 'data-a="marathon"' }],
  ['La fiche complète d’un titre', 'id="rating-field"', 'id="tags-wrap"', { 'la note': 'id="rating-input"', 'la 6e étoile': 'id="ban-toggle"', 'le cœur': 'id="heart-toggle"' }],
];
const I = lis('index.html'), manque = []; let n = 0;
for (const [ou, a, z, Q] of LISTE) { const i = I.indexOf(a), j = i < 0 ? -1 : I.indexOf(z, i); if (i < 0 || j < 0) { manque.push(ou + ' : introuvable (récrite ? mettre à jour LISTE, sans rien enlever)'); continue; } const m = I.slice(i, j); for (const [quoi, x] of Object.entries(Q)) { n++; if (!m.includes(x)) manque.push(ou + ' : il manque ' + quoi); } }

if (perdus.length || manque.length) { console.log('⛔ acquis : ' + (perdus.length + manque.length) + ' chose(s) en moins\n  ' + manque.concat(perdus).join('\n  ') + '\n  → à remettre. Si Max a demandé de l’enlever, ou si c’est renommé : acquis/enleves.json, avec la raison.'); process.exit(1); }
console.log('✓ acquis : ' + B.size + ' boutons et champs, aucun disparu ; les ' + n + ' éléments à garder ensemble sont là');
