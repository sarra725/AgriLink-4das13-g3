// (function () {
//   'use strict';

//   /* ===== À ADAPTER : l'URL de ton microservice Transport ===== */
//   var API_BASE = 'http://localhost:8085';
//   // Mets '/api/transporteurs', '/api/vehicules'... si tes controllers ont @RequestMapping("/api/...")
//   var URL_T = API_BASE + '/transporteurs';
//   var URL_V = API_BASE + '/vehicules';
//   var URL_L = API_BASE + '/livraisons';
//   var URL_A = API_BASE + '/affectations';
//   /* =========================================================== */

//   var STATUTS = [
//     { value: 'DISPONIBLE', label: 'Disponible' },
//     { value: 'AFFECTE', label: 'Affecté' },
//     { value: 'EN_MAINTENANCE', label: 'En maintenance' }
//   ];
//   var VALIDATIONS = { EN_ATTENTE: 'En attente', VALIDE: 'Validé', REFUSE: 'Refusé' };

//   var STATUTS_L = [
//     { value: 'CREEE', label: 'Créée' },
//     { value: 'AFFECTEE', label: 'Affectée' },
//     { value: 'EN_COURS', label: 'En cours' },
//     { value: 'LIVREE', label: 'Livrée' },
//     { value: 'ECHOUEE', label: 'Échouée' },
//     { value: 'ANNULEE', label: 'Annulée' }
//   ];
//   var TYPES_EVT = {
//     CREATION: 'Création', AFFECTATION: 'Affectation', LIBERATION: 'Libération du véhicule',
//     CHANGEMENT_STATUT: 'Changement de statut', CONFIRMATION: 'Réception confirmée',
//     RETARD: 'Retard', PRODUIT_ENDOMMAGE: 'Produit endommagé', ECHEC_LIVRAISON: 'Échec de livraison'
//   };

//   function esc(s) {
//     return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
//       return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
//     });
//   }

//   function labelStatut(v) {
//     for (var i = 0; i < STATUTS.length; i++) if (STATUTS[i].value === v) return STATUTS[i].label;
//     return v;
//   }
//   function labelL(v) {
//     for (var i = 0; i < STATUTS_L.length; i++) if (STATUTS_L[i].value === v) return STATUTS_L[i].label;
//     return v;
//   }
//   function fmtDate(s) { return s ? String(s).replace('T', ' ').substring(0, 16) : '—'; }
//   function fmtDuree(m) {
//     if (m == null) return '—';
//     return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m + ' min';
//   }

//   /* nomEntreprise : libellé de secours si absent */
//   function nomT(t) {
//     var n = t.nomEntreprise ? String(t.nomEntreprise).trim() : '';
//     return n || ('Transporteur #' + (t.idUtilisateur != null ? t.idUtilisateur : '?'));
//   }

//   /* Nom complet de la personne (champs de User : prenom, nom) + email */
//   function personneT(t) {
//     var n = [t.prenom, t.nom].filter(function (x) { return x && String(x).trim(); }).join(' ').trim();
//     var mail = t.email ? String(t.email).trim() : '';
//     return [n, mail].filter(Boolean).join(' · ');
//   }

//   function parseZones(v) {
//     return String(v || '').split(',').map(function (z) { return z.trim(); }).filter(Boolean);
//   }

//   function setField(form, name, value) {
//     var el = form.elements[name];
//     if (!el) return;
//     if (el.type === 'checkbox') el.checked = !!value;
//     else el.value = value == null ? '' : value;
//   }

//   function http(method, url, body) {
//     var opts = { method: method, headers: {} };
//     if (body !== undefined && body !== null) {
//       opts.headers['Content-Type'] = 'application/json';
//       opts.body = JSON.stringify(body);
//     }
//     return fetch(url, opts).then(function (r) {
//       if (!r.ok) {
//         return r.text().then(function (txt) {
//           var msg = '';
//           try {
//             var j = JSON.parse(txt);
//             msg = j.message || j.error || '';
//             if (j.details && j.details.length) msg += ' (' + j.details.join(' ; ') + ')';
//           } catch (e) { msg = txt; }
//           throw new Error(msg || ('HTTP ' + r.status));
//         });
//       }
//       return r.status === 204 ? null : r.json();
//     });
//   }

//   function injectStyles() {
//     if (document.getElementById('tp-extra-style')) return;
//     var s = document.createElement('style');
//     s.id = 'tp-extra-style';
//     s.textContent =
//       '.tp-EN_ATTENTE{background:#fbe7b0;color:#7a5a05}' +
//       '.tp-VALIDE{background:#d9e8c4;color:#2f5d1f}' +
//       '.tp-REFUSE{background:#f6cfc7;color:#8a2b1a}' +
//       '.tp-OFF{background:#e5e5e5;color:#555}' +
//       '.tp-CREEE{background:#e6e1d3;color:#5b5440}' +
//       '.tp-AFFECTEE{background:#fbe7b0;color:#7a5a05}' +
//       '.tp-EN_COURS{background:#cfe0f3;color:#1d4a7a}' +
//       '.tp-LIVREE{background:#d9e8c4;color:#2f5d1f}' +
//       '.tp-ECHOUEE,.tp-ANNULEE{background:#f6cfc7;color:#8a2b1a}' +
//       '.tp-timeline{list-style:none!important;margin:0!important;padding:0!important}' +
//       '.tp-timeline li{display:block!important;position:static!important;float:none!important;margin:0 0 .5rem 0!important;padding:.25rem 0 .25rem .9rem!important;border-left:4px solid var(--green-800)}' +
//       '.tp-timeline li::before,.tp-timeline li::after{content:none!important}' +
//       '.tp-timeline small{display:block;opacity:.7}' +
//       '.tp-grid2{display:grid;grid-template-columns:1fr 1fr;gap:.5rem 1rem}' +
//       '.tp-ok{padding:.75rem 1rem;border-radius:10px;margin-bottom:1rem;background:#d9e8c4;color:#2f5d1f}' +
//       '.tp-wrap{flex-wrap:wrap;white-space:normal}' +
//       '#gestion,#livraisons,#affectations,#incidents{content-visibility:visible!important;contain:none!important;contain-intrinsic-size:auto!important;height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important;position:relative!important;transform:none!important}' +
//       '#gestion *,#livraisons *,#affectations *,#incidents *{position:static!important;top:auto!important;float:none!important;transform:none!important;align-self:auto!important}' +
//       '#gestion .info-card,#livraisons .info-card,#affectations .info-card,#incidents .info-card{height:auto!important;min-height:0!important;max-height:none!important;flex:none!important}' +
//       '#gestion [class*="col-"],#livraisons [class*="col-"],#affectations [class*="col-"],#incidents [class*="col-"]{height:auto!important}' +
//       '#gestion .row,#livraisons .row,#affectations .row,#incidents .row{align-items:flex-start}';
//     document.head.appendChild(s);
//   }

//   function init(root) {
//     if (root.getAttribute('data-tp-ready')) return;
//     root.setAttribute('data-tp-ready', '1');
//     injectStyles();

//     var $ = function (sel) { return root.querySelector(sel); };
//     var T = [], V = [], VF = null, editT = null, editV = null;

//     $('#v-st').innerHTML = STATUTS.map(function (s) {
//       return '<option value="' + s.value + '">' + s.label + '</option>';
//     }).join('');
//     $('#v-st').disabled = true; // à la création, un véhicule est toujours DISPONIBLE

//     function fail(msg, e) {
//       var box = $('#tp-error');
//       box.textContent = e && e.message ? msg + ' : ' + e.message : msg;
//       box.hidden = false;
//     }
//     function clearError() { $('#tp-error').hidden = true; }

//     function reload() {
//       VF = null; $('#v-dispo-reset').hidden = true;
//       http('GET', URL_T).then(function (d) { T = d || []; render(); })
//         .catch(function (e) { fail('Impossible de charger les transporteurs', e); });
//       http('GET', URL_V).then(function (d) { V = d || []; render(); })
//         .catch(function (e) { fail('Impossible de charger les véhicules', e); });
//     }

//     function render() {
//       var q = ($('#tp-search').value || '').toLowerCase();

//       var dispo = V.filter(function (v) { return v.statut === 'DISPONIBLE'; }).length;
//       var cap = V.reduce(function (s, v) { return s + (Number(v.capaciteKg) || 0); }, 0);
//       $('#kpi-t').textContent = T.length;
//       $('#kpi-v').textContent = V.length;
//       $('#kpi-d').textContent = dispo;
//       $('#kpi-c').textContent = cap + ' kg';
//       if (L) fillNew();

//       var sel = $('#v-tr');
//       var keep = sel.value;
//       sel.innerHTML = '<option value="">— Choisir un transporteur —</option>' + T.map(function (t) {
//         return '<option value="' + esc(t.id) + '">' + esc(nomT(t)) + '</option>';
//       }).join('');
//       sel.value = keep;

//       var selF = $('#l-filtre-transporteur'), keepF = selF.value;
//       selF.innerHTML = '<option value="">Tous les transporteurs</option>' + T.map(function (t) {
//         return '<option value="' + esc(t.id) + '">' + esc(nomT(t)) + '</option>';
//       }).join('');
//       selF.value = keepF;

//       var rowsT = T.filter(function (t) {
//         var zones = (t.zonesCouverture || []).join(' ');
//         return (nomT(t) + ' ' + personneT(t) + ' ' + t.telephone + ' ' + zones).toLowerCase().indexOf(q) !== -1;
//       });
//       $('#tbody-t').innerHTML = rowsT.length ? rowsT.map(function (t) {
//         var val = t.statutValidation || 'EN_ATTENTE';
//         var zones = t.zonesCouverture && t.zonesCouverture.length
//           ? '<br><small>' + esc(t.zonesCouverture.join(', ')) + '</small>' : '';
//         var pers = personneT(t) ? '<br><small>' + esc(personneT(t)) + '</small>' : '';
//         var btnValider = val !== 'VALIDE'
//           ? '<button type="button" class="btn btn-outline-green btn-sm" data-action="val-t" data-statut="VALIDE" data-id="' + esc(t.id) + '">Valider</button>' : '';
//         var btnRefuser = val !== 'REFUSE'
//           ? '<button type="button" class="btn btn-outline-green btn-sm" data-action="val-t" data-statut="REFUSE" data-id="' + esc(t.id) + '">Refuser</button>' : '';
//         return '<tr>' +
//           '<th scope="row">' + esc(nomT(t)) + pers + zones + '</th>' +
//           '<td>' + esc(t.telephone) + '</td>' +
//           '<td><span class="tp-badge tp-' + esc(val) + '">' + esc(VALIDATIONS[val] || val) + '</span>' +
//             (t.disponible === false ? ' <span class="tp-badge tp-OFF">Indisponible</span>' : '') + '</td>' +
//           '<td class="tp-actions">' + btnValider + btnRefuser +
//             '<button type="button" class="btn btn-outline-green btn-sm" data-action="edit-t" data-id="' + esc(t.id) + '">Modifier</button>' +
//             '<button type="button" class="btn btn-outline-green btn-sm" data-action="del-t" data-id="' + esc(t.id) + '">Supprimer</button>' +
//           '</td></tr>';
//       }).join('') : '<tr><td colspan="4" class="tp-empty">Aucun transporteur.</td></tr>';

//       var rowsV = (VF || V).filter(function (v) {
//         return (v.numeroImmatriculation + ' ' + v.statut).toLowerCase().indexOf(q) !== -1;
//       });
//       $('#tbody-v').innerHTML = rowsV.length ? rowsV.map(function (v) {
//         return '<tr>' +
//           '<th scope="row">' + esc(v.numeroImmatriculation) + '</th>' +
//           '<td>' + esc(v.capaciteKg) + ' kg</td>' +
//           '<td><span class="tp-badge tp-' + esc(v.statut) + '">' + esc(labelStatut(v.statut)) + '</span></td>' +
//           '<td class="tp-actions">' +
//             '<button type="button" class="btn btn-outline-green btn-sm" data-action="edit-v" data-id="' + esc(v.id) + '">Modifier</button>' +
//             '<button type="button" class="btn btn-outline-green btn-sm" data-action="del-v" data-id="' + esc(v.id) + '">Supprimer</button>' +
//           '</td></tr>';
//       }).join('') : '<tr><td colspan="4" class="tp-empty">' + (VF ? 'Aucun véhicule disponible à cette date.' : 'Aucun véhicule.') + '</td></tr>';
//     }

//     function setTab(t) {
//       [].forEach.call(root.querySelectorAll('[data-tab]'), function (b) {
//         b.classList.toggle('is-active', b.getAttribute('data-tab') === t);
//       });
//       [].forEach.call(root.querySelectorAll('[data-panel]'), function (p) {
//         p.hidden = p.getAttribute('data-panel') !== t;
//       });
//       $('#tp-list-title').textContent = t === 'transporteurs' ? 'Liste des transporteurs' : 'Liste des véhicules';
//       render();
//     }

//     /* ---------------- Transporteurs ---------------- */
//     function byId(list, id) { return list.filter(function (x) { return String(x.id) === id; })[0]; }

//     function startEditT(id) {
//       var t = byId(T, id);
//       if (!t) return;
//       editT = id;
//       var f = $('#form-t');
//       setField(f, 'prenom', t.prenom);
//       setField(f, 'nom', t.nom);
//       setField(f, 'email', t.email);
//       setField(f, 'nomEntreprise', t.nomEntreprise);
//       setField(f, 'telephone', t.telephone);
//       setField(f, 'idUtilisateur', t.idUtilisateur);
//       setField(f, 'zonesCouverture', (t.zonesCouverture || []).join(', '));
//       setField(f, 'disponible', t.disponible !== false);
//       $('#t-form-title').textContent = 'Modifier le transporteur';
//       $('#t-submit').textContent = 'Enregistrer';
//       $('#t-cancel').hidden = false;
//       f.scrollIntoView({ behavior: 'smooth', block: 'center' });
//     }
//     function resetT() {
//       editT = null;
//       var f = $('#form-t');
//       f.reset();
//       setField(f, 'disponible', true);
//       $('#t-form-title').textContent = 'Nouveau transporteur';
//       $('#t-submit').textContent = 'Créer';
//       $('#t-cancel').hidden = true;
//     }
//     function saveT() {
//       clearError();
//       var f = $('#form-t');
//       var body = {
//         idUtilisateur: Number(f.elements['idUtilisateur'].value),
//         telephone: f.elements['telephone'].value,
//         nomEntreprise: (f.elements['nomEntreprise'].value || '').trim()
//       };
//       /* Champs de User : facultatifs, envoyés seulement s'ils sont remplis */
//       ['prenom', 'nom', 'email'].forEach(function (k) {
//         var el = f.elements[k], v = el ? (el.value || '').trim() : '';
//         if (v) body[k] = v;
//       });
//       if (f.elements['zonesCouverture']) body.zonesCouverture = parseZones(f.elements['zonesCouverture'].value);
//       if (f.elements['disponible']) body.disponible = f.elements['disponible'].checked;

//       var req;
//       if (editT) {
//         var cur = byId(T, editT);
//         req = http('PUT', URL_T + '/' + editT, body);
//       } else {
//         req = http('POST', URL_T, body);
//       }
//       req.then(function () { resetT(); reload(); })
//          .catch(function (e) { fail("Échec de l'enregistrement du transporteur", e); });
//     }
//     function validateT(id, statut) {
//       clearError();
//       var t = byId(T, id);
//       if (!t) return;
//       http('PATCH', URL_T + '/' + id + '/validation', { statutValidation: statut })
//         .then(reload)
//         .catch(function (e) { fail('Échec de la validation du transporteur', e); });
//     }
//     function removeT(id) {
//       var t = byId(T, id);
//       if (!confirm('Supprimer le transporteur « ' + (t ? nomT(t) : '') + ' » ?')) return;
//       http('DELETE', URL_T + '/' + id).then(reload)
//         .catch(function (e) { fail('Suppression impossible (le transporteur a encore des véhicules ?)', e); });
//     }

//     /* ---------------- Véhicules ---------------- */
//     function startEditV(id) {
//       var v = byId(V, id);
//       if (!v) return;
//       editV = id;
//       var f = $('#form-v');
//       setField(f, 'numeroImmatriculation', v.numeroImmatriculation);
//       setField(f, 'capaciteKg', v.capaciteKg);
//       f.elements['statut'].disabled = false;
//       setField(f, 'statut', v.statut || 'DISPONIBLE');
//       setField(f, 'transporteurId', v.transporteurId || '');
//       f.elements['transporteurId'].disabled = true; // le propriétaire ne change pas
//       $('#v-form-title').textContent = 'Modifier le véhicule';
//       $('#v-submit').textContent = 'Enregistrer';
//       $('#v-cancel').hidden = false;
//       f.scrollIntoView({ behavior: 'smooth', block: 'center' });
//     }
//     function resetV() {
//       editV = null;
//       var f = $('#form-v');
//       f.reset();
//       f.elements['transporteurId'].disabled = false;
//       f.elements['statut'].value = 'DISPONIBLE';
//       f.elements['statut'].disabled = true;
//       $('#v-form-title').textContent = 'Nouveau véhicule';
//       $('#v-submit').textContent = 'Ajouter';
//       $('#v-cancel').hidden = true;
//     }
//     function saveV() {
//       clearError();
//       var f = $('#form-v');
//       var immat = f.elements['numeroImmatriculation'].value;
//       var cap = Number(f.elements['capaciteKg'].value);
//       var statut = f.elements['statut'].value;
//       var req;

//       if (editV) {
//         var current = byId(V, editV);
//         if (current && statut === 'AFFECTE' && current.statut !== 'AFFECTE') {
//           fail("Le statut « Affecté » est géré automatiquement lors d'une affectation");
//           return;
//         }
//         req = http('PUT', URL_V + '/' + editV, {
//           transporteurId: current ? current.transporteurId : f.elements['transporteurId'].value,
//           numeroImmatriculation: immat,
//           capaciteKg: cap,
//           statut: statut
//         });
//       } else {
//         var tid = f.elements['transporteurId'].value;
//         if (!tid) { fail('Choisissez un transporteur pour ce véhicule'); return; }
//         // statut absent : le serveur met DISPONIBLE
//         req = http('POST', URL_V, { transporteurId: tid, numeroImmatriculation: immat, capaciteKg: cap });
//       }

//       req.then(function () { resetV(); reload(); })
//          .catch(function (e) { fail("Échec de l'enregistrement du véhicule (immatriculation déjà utilisée ?)", e); });
//     }
//     function removeV(id) {
//       var v = byId(V, id);
//       if (!confirm('Supprimer le véhicule « ' + (v ? v.numeroImmatriculation : '') + ' » ?')) return;
//       http('DELETE', URL_V + '/' + id).then(reload)
//         .catch(function (e) { fail('Suppression impossible (véhicule affecté à une livraison ?)', e); });
//     }

//     /* ================= LIVRAISONS ================= */
//     var L = [], cur = null, editL = null;   // cur = { l, evenements, affectation }

//     $('#l-filtre-statut').innerHTML = '<option value="">Tous les statuts</option>' + STATUTS_L.map(function (s) {
//       return '<option value="' + s.value + '">' + s.label + '</option>';
//     }).join('');

//     function lFail(msg, e) {
//       $('#l-msg').hidden = true;
//       var b = $('#l-error');
//       b.textContent = e && e.message ? msg + ' : ' + e.message : msg;
//       b.hidden = false;
//       b.scrollIntoView({ behavior: 'smooth', block: 'center' });   // le message est visible même si le formulaire est plus bas
//     }
//     function lOk(msg, noScroll) {
//       $('#l-error').hidden = true;
//       var b = $('#l-msg'); b.textContent = msg; b.hidden = false;
//       if (!noScroll) b.scrollIntoView({ behavior: 'smooth', block: 'center' });
//     }
//     function lClear() { $('#l-error').hidden = true; $('#l-msg').hidden = true; }

//     function loadL() {
//       var q = [];
//       var st = $('#l-filtre-statut').value, dt = $('#l-filtre-date').value, cl = $('#l-filtre-client').value;
//       if (st) q.push('statut=' + encodeURIComponent(st));
//       if (dt) q.push('date=' + encodeURIComponent(dt));
//       if (cl) q.push('idClient=' + encodeURIComponent(cl));
//       var vd = $('#l-filtre-vendeur').value, tr = $('#l-filtre-transporteur').value;
//       if (vd) q.push('idVendeur=' + encodeURIComponent(vd));
//       if (tr) q.push('idTransporteur=' + encodeURIComponent(tr));
//       http('GET', URL_L + (q.length ? '?' + q.join('&') : ''))
//         .then(function (d) { L = d || []; renderL(); })
//         .catch(function (e) { lFail('Impossible de charger les livraisons', e); });
//     }

//     function renderL() {
//       function n(s) { return L.filter(function (x) { return x.statut === s; }).length; }
//       $('#lk-att').textContent = n('CREEE');
//       $('#lk-aff').textContent = n('AFFECTEE');
//       $('#lk-cours').textContent = n('EN_COURS');
//       $('#lk-liv').textContent = n('LIVREE');
//       fillNew();
//       fillInc();
//       $('#tbody-l').innerHTML = L.length ? L.map(function (l) {
//         var it = l.itineraire || {};
//         return '<tr>' +
//           '<th scope="row">' + esc(it.origine || '—') + ' → ' + esc(it.destination || '—') + '</th>' +
//           '<td>' + esc(l.datePrevue) + '</td>' +
//           '<td>' + esc(l.quantiteKg) + ' kg</td>' +
//           '<td><span class="tp-badge tp-' + esc(l.statut) + '">' + esc(labelL(l.statut)) + '</span></td>' +
//           '<td class="tp-actions"><button type="button" class="btn btn-outline-green btn-sm" data-action="open-l" data-id="' + esc(l.id) + '">Suivi</button></td></tr>';
//       }).join('') : '<tr><td colspan="5" class="tp-empty">Aucune livraison.</td></tr>';
//     }

//     function openL(id) {
//       lClear();
//       Promise.all([
//         http('GET', URL_L + '/' + id),
//         http('GET', URL_L + '/' + id + '/suivi'),
//         http('GET', URL_A + '?idLivraison=' + encodeURIComponent(id)),
//         http('GET', URL_L + '/' + id + '/itineraire')
//       ]).then(function (r) {
//         var aff = (r[2] || []).filter(function (a) { return a.actif; })[0] || null;
//         if (r[3]) r[0].itineraire = r[3];                       // GET /livraisons/{id}/itineraire
//         if (!aff) return { l: r[0], evenements: (r[1] && r[1].evenements) || [], affectation: null };
//         return http('GET', URL_A + '/' + aff.id).then(function (a) {   // GET /affectations/{id}
//           return { l: r[0], evenements: (r[1] && r[1].evenements) || [], affectation: a };
//         });
//       }).then(function (c) {
//         cur = c;
//         renderDetail();
//         $('#l-detail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
//       }).catch(function (e) { lFail('Impossible de charger le suivi', e); });
//     }

//     function renderDetail() {
//       var l = cur.l, it = l.itineraire || {};
//       var veh = cur.affectation ? byId(V, cur.affectation.idVehicule) : null;
//       $('#l-detail').hidden = false;
//       $('#l-detail-title').textContent = 'Suivi : ' + (it.origine || '—') + ' → ' + (it.destination || '—');

//       var hist = cur.evenements.map(function (e) {
//         return '<li><strong>' + esc(TYPES_EVT[e.type] || e.type) + '</strong>' +
//                (e.commentaire ? ' — ' + esc(e.commentaire) : '') +
//                '<small>' + esc(fmtDate(e.dateHeureEvenement)) + (e.nouveauStatut ? ' · ' + esc(labelL(e.nouveauStatut)) : '') + '</small></li>';
//       }).join('');

//       $('#l-detail-body').innerHTML =
//         '<div class="tp-grid2 mb-3">' +
//           '<div><small>Statut</small><br><span class="tp-badge tp-' + esc(l.statut) + '">' + esc(labelL(l.statut)) + '</span></div>' +
//           '<div><small>Date prévue</small><br>' + esc(l.datePrevue) + '</div>' +
//           '<div><small>Véhicule</small><br>' + (veh ? esc(veh.numeroImmatriculation) + ' (' + esc(veh.capaciteKg) + ' kg)' :
//               (cur.affectation ? 'Véhicule ' + esc(cur.affectation.idVehicule) : 'Non affecté')) +
//               (cur.affectation ? ' <small>(' + esc(cur.affectation.modeAffectation) + ')</small>' : '') + '</div>' +
//           '<div><small>Quantité</small><br>' + esc(l.quantiteKg) + ' kg</div>' +
//           '<div><small>Distance / durée</small><br>' + (it.distanceKm != null ? esc(it.distanceKm) + ' km · ' + esc(fmtDuree(it.dureeEstimeeMinutes)) : '—') + '</div>' +
//           '<div><small>Coût estimé</small><br>' + (l.coutEstime != null ? esc(l.coutEstime) + ' DT' : '—') + '</div>' +
//           '<div><small>Commande / lot</small><br>#' + esc(l.idCommande) + ' / #' + esc(l.idLot) + '</div>' +
//           '<div><small>Client / vendeur</small><br>#' + esc(l.idClient) + ' / ' + (l.idVendeur != null ? '#' + esc(l.idVendeur) : '—') + '</div>' +
//         '</div>' +
//         '<div id="l-code-zone" class="mb-3"></div>';
//       $('#l-history').innerHTML = hist || '<li>Aucun événement enregistré</li>';

//       renderActions();
//     }

//     function btn(action, label, cls) {
//       return '<button type="button" class="btn ' + (cls || 'btn-outline-green') + ' btn-sm" data-laction="' + action + '">' + label + '</button>';
//     }

//     function renderActions() {
//       var s = cur.l.statut, b = '';
//       if (s === 'CREEE') {
//         b += btn('auto', 'Affecter automatiquement', 'btn-straw');
//         b += btn('modifier', 'Modifier');
//         b += btn('annuler', 'Annuler la livraison');
//         b += btn('supprimer', 'Supprimer');
//       } else if (s === 'AFFECTEE') {
//         b += btn('demarrer', 'Démarrer le transport', 'btn-straw');
//         b += btn('retirer', "Retirer l'affectation");
//         b += btn('annuler', 'Annuler la livraison');
//       } else if (s === 'EN_COURS') {
//         b += btn('reset', 'Réinitialiser les essais de code');
//       } else if (s === 'ANNULEE') {
//         b += btn('supprimer', 'Supprimer');
//       }
//       if (s !== 'LIVREE' && s !== 'ECHOUEE' && s !== 'ANNULEE') b += btn('code', 'Voir le code (client)');
//       $('#l-buttons').innerHTML = b;

//       var hint = $('#l-hint');
//       if (s === 'CREEE') {
//         hint.textContent = "Cliquez sur « Affecter automatiquement » : le système choisit le véhicule disponible qui convient. Pour choisir vous-même le véhicule, utilisez « Créer une affectation » dans la section Liste des affectations.";
//       } else if (s === 'AFFECTEE') {
//         hint.textContent = "Cette livraison a déjà un véhicule. Pour la réaffecter, cliquez d'abord sur « Retirer l'affectation » : la livraison redevient « Créée » et le bouton « Affecter automatiquement » réapparaît.";
//       } else { hint.textContent = ''; }
//       hint.hidden = !hint.textContent;

//       $('#l-box-code').hidden = s !== 'EN_COURS';
//     }

//     function apres(msg) {
//       return function () { lOk(msg); loadL(); loadA(); reload(); if (cur) openL(cur.l.id); };
//     }

//     /* ---- ouvrir une livraison par son identifiant ---- */
//     $('#l-open-btn').addEventListener('click', function () {
//       var v = $('#l-open-id').value.trim();
//       if (v) openL(v);
//     });
//     $('#l-open-id').addEventListener('keydown', function (e) {
//       if (e.key === 'Enter') { e.preventDefault(); var v = this.value.trim(); if (v) openL(v); }
//     });

//     /* ================= AFFECTATIONS (GET /affectations) ================= */
//     var A = [];
//     function aFail(msg, e) {
//       $('#a-msg').hidden = true;
//       var b = $('#a-error');
//       b.textContent = e && e.message ? msg + ' : ' + e.message : msg;
//       b.hidden = false;
//     }
//     function aOk(msg) { $('#a-error').hidden = true; var b = $('#a-msg'); b.textContent = msg; b.hidden = false; }

//     function loadA() {
//       var q = [];
//       var il = $('#a-filtre-livraison').value.trim(), iv = $('#a-filtre-vehicule').value;
//       if (il) q.push('idLivraison=' + encodeURIComponent(il));
//       if (iv) q.push('idVehicule=' + encodeURIComponent(iv));
//       http('GET', URL_A + (q.length ? '?' + q.join('&') : ''))
//         .then(function (d) { A = d || []; renderA(); })
//         .catch(function (e) { aFail('Impossible de charger les affectations', e); });
//     }
//     function renderA() {
//       var sel = $('#a-filtre-vehicule'), keep = sel.value;
//       sel.innerHTML = '<option value="">Tous les véhicules</option>' + V.map(function (v) {
//         return '<option value="' + esc(v.id) + '">' + esc(v.numeroImmatriculation) + '</option>';
//       }).join('');
//       sel.value = keep;
//       fillNew();
//       $('#tbody-a').innerHTML = A.length ? A.map(function (a) {
//         var v = byId(V, a.idVehicule);
//         return '<tr>' +
//           '<th scope="row">' + esc(v ? v.numeroImmatriculation : a.idVehicule) + '</th>' +
//           '<td><small>' + esc(a.idLivraison) + '</small></td>' +
//           '<td>' + esc(a.datePrevue) + '</td>' +
//           '<td>' + esc(a.modeAffectation) + '</td>' +
//           '<td><span class="tp-badge ' + (a.actif ? 'tp-VALIDE' : 'tp-OFF') + '">' + (a.actif ? 'Active' : 'Terminée') + '</span></td>' +
//           '<td class="tp-actions">' +
//             '<button type="button" class="btn btn-outline-green btn-sm" data-action="open-l" data-id="' + esc(a.idLivraison) + '">Suivi</button>' +
//             (a.actif ? '<button type="button" class="btn btn-outline-green btn-sm" data-action="retirer-a" data-id="' + esc(a.id) + '">Retirer</button>' : '') +
//           '</td></tr>';
//       }).join('') : '<tr><td colspan="6" class="tp-empty">Aucune affectation.</td></tr>';
//     }
//     /* ================= INCIDENTS (tous, via GET /livraisons/{id}/suivi) ================= */
//     var TYPES_INC = ['RETARD', 'PRODUIT_ENDOMMAGE', 'ECHEC_LIVRAISON'];
//     var INC = [];
//     $('#i-filtre-type').innerHTML = '<option value="">Tous les types</option>' + TYPES_INC.map(function (t) {
//       return '<option value="' + t + '">' + esc(TYPES_EVT[t] || t) + '</option>';
//     }).join('');

//     function loadI() {
//       $('#i-error').hidden = true;
//       http('GET', URL_L).then(function (ls) {
//         ls = ls || [];
//         return Promise.all(ls.map(function (l) {
//           return http('GET', URL_L + '/' + l.id + '/suivi').then(function (s) {
//             return ((s && s.evenements) || []).filter(function (e) { return TYPES_INC.indexOf(e.type) !== -1; })
//               .map(function (e) { return { e: e, l: l }; });
//           }).catch(function () { return []; });
//         }));
//       }).then(function (groups) {
//         INC = [].concat.apply([], groups).sort(function (a, b) {
//           return String(b.e.dateHeureEvenement).localeCompare(String(a.e.dateHeureEvenement));
//         });
//         renderI();
//       }).catch(function (e) {
//         var b = $('#i-error'); b.textContent = 'Impossible de charger les incidents : ' + (e && e.message ? e.message : ''); b.hidden = false;
//       });
//     }
//     function renderI() {
//       var f = $('#i-filtre-type').value;
//       var rows = INC.filter(function (x) { return !f || x.e.type === f; });
//       $('#tbody-i').innerHTML = rows.length ? rows.map(function (x) {
//         var it = x.l.itineraire || {};
//         return '<tr>' +
//           '<th scope="row">' + esc(fmtDate(x.e.dateHeureEvenement)) + '</th>' +
//           '<td>' + esc(TYPES_EVT[x.e.type] || x.e.type) + '</td>' +
//           '<td>' + esc(it.destination || '—') + '<br><small>…' + esc(String(x.l.id).slice(-6)) + '</small></td>' +
//           '<td>' + esc(x.e.commentaire || '—') + '</td>' +
//           '<td><span class="tp-badge tp-' + esc(x.l.statut) + '">' + esc(labelL(x.l.statut)) + '</span></td>' +
//           '<td class="tp-actions"><button type="button" class="btn btn-outline-green btn-sm" data-action="open-l" data-id="' + esc(x.l.id) + '">Suivi</button></td></tr>';
//       }).join('') : '<tr><td colspan="6" class="tp-empty">Aucun incident enregistré.</td></tr>';
//       $('#i-note').textContent = INC.length + ' incident(s) au total.';
//     }
//     $('#i-filtre-type').addEventListener('change', renderI);
//     $('#i-refresh').addEventListener('click', loadI);

//     /* ---- Créer une affectation depuis la section Affectations ---- */
//     function fillNew() {
//       var sl = $('#a-new-liv'), sv = $('#a-new-veh');
//       if (!sl || !sv) return;
//       var kl = sl.value, kv = sv.value;
//       var libres = L.filter(function (x) { return x.statut === 'CREEE'; });
//       sl.innerHTML = libres.length ? libres.map(function (x) {
//         var it = x.itineraire || {};
//         return '<option value="' + esc(x.id) + '">' + esc(it.destination || '—') + ' · ' + esc(x.quantiteKg) + ' kg · ' + esc(x.datePrevue) + ' (…' + esc(String(x.id).slice(-4)) + ')</option>';
//       }).join('') : '<option value="">Aucune livraison « Créée »</option>';
//       sv.innerHTML = V.filter(function (v) { return v.statut !== 'EN_MAINTENANCE'; }).map(function (v) {
//         return '<option value="' + esc(v.id) + '">' + esc(v.numeroImmatriculation) + ' — ' + esc(v.capaciteKg) + ' kg (' + esc(labelStatut(v.statut)) + ')</option>';
//       }).join('') || '<option value="">Aucun véhicule utilisable</option>';
//       [[sl, kl], [sv, kv]].forEach(function (p) {
//         var ex = [].some.call(p[0].options, function (o) { return o.value === p[1]; });
//         if (p[1] && ex) p[0].value = p[1]; else if (p[0].options.length) p[0].selectedIndex = 0;
//       });
//     }
//     function affecter() {
//       var id = $('#a-new-liv').value;
//       if (!id) return aFail('Aucune livraison « Créée » à affecter');
//       var vid = $('#a-new-veh').value;
//       if (!vid) return aFail('Choisissez un véhicule disponible');
//       http('POST', URL_L + '/' + id + '/affectations/manuelle', { idVehicule: vid })
//       .then(function () {
//         aOk('Affectation manuelle créée.');
//         loadA(); loadL(); reload();
//         if (cur && String(cur.l.id) === String(id)) openL(id);
//       }).catch(function (e) { aFail('Affectation impossible', e); });
//     }
//     $('#a-new-manuelle').addEventListener('click', function () { affecter(); });

//     function retirerA(id) {
//       if (!confirm("Retirer cette affectation ? La livraison redeviendra « Créée ».")) return;
//       http('DELETE', URL_A + '/' + id).then(function () {
//         aOk('Affectation retirée.'); loadA(); loadL(); reload(); if (cur) openL(cur.l.id);
//       }).catch(function (e) { aFail('Retrait impossible', e); });
//     }
//     $('#a-filtre-livraison').addEventListener('change', loadA);
//     $('#a-filtre-vehicule').addEventListener('change', loadA);

//     function actionL(a) {
//       if (!cur) return;
//       var id = cur.l.id;
//       lClear();
//       if (a === 'auto') {
//         http('POST', URL_L + '/' + id + '/affectations/automatique').then(apres('Véhicule affecté automatiquement.'))
//           .catch(function (e) { lFail('Affectation impossible', e); });
//       } else if (a === 'demarrer') {
//         http('PATCH', URL_L + '/' + id + '/statut', { nouveauStatut: 'EN_COURS', commentaire: 'Départ du transport' })
//           .then(apres('Transport démarré.')).catch(function (e) { lFail('Démarrage impossible', e); });
//       } else if (a === 'annuler') {
//         var motif = prompt("Motif de l'annulation (facultatif) :", '');
//         if (motif === null) return;
//         http('PATCH', URL_L + '/' + id + '/statut', { nouveauStatut: 'ANNULEE', commentaire: motif || null })
//           .then(apres('Livraison annulée.')).catch(function (e) { lFail('Annulation impossible', e); });
//       } else if (a === 'supprimer') {
//         if (!confirm('Supprimer définitivement cette livraison ?')) return;
//         http('DELETE', URL_L + '/' + id).then(function () {
//           $('#l-detail').hidden = true; cur = null; lOk('Livraison supprimée.'); loadL(); reload();
//         }).catch(function (e) { lFail('Suppression impossible', e); });
//       } else if (a === 'retirer') {
//         if (!cur.affectation) return lFail("Aucune affectation active");
//         http('DELETE', URL_A + '/' + cur.affectation.id).then(apres("Affectation retirée : la livraison redevient « Créée »."))
//           .catch(function (e) { lFail('Retrait impossible', e); });
//       } else if (a === 'reset') {
//         http('DELETE', URL_L + '/' + id + '/tentatives').then(function () { lOk('Compteur de tentatives remis à zéro.'); })
//           .catch(function (e) { lFail('Opération impossible', e); });
//       } else if (a === 'code') {
//         http('GET', URL_L + '/' + id + '/code').then(function (r) {
//           $('#l-code-zone').innerHTML = '<div class="tp-ok">Code de confirmation à remettre à l\'acheteur : <strong>' + esc(r.codeConfirmation || r.code) + '</strong></div>';
//         }).catch(function (e) { lFail('Lecture du code impossible', e); });
//       } else if (a === 'modifier') {
//         startEditL();
//       }
//     }

//     /* ---- création / modification ---- */
//     function startEditL() {
//       var l = cur.l, f = $('#form-l'), it = l.itineraire || {};
//       editL = l.id;
//       setField(f, 'idCommande', l.idCommande);
//       setField(f, 'idLot', l.idLot);
//       setField(f, 'idClient', l.idClient);
//       setField(f, 'idVendeur', l.idVendeur);
//       setField(f, 'quantiteKg', l.quantiteKg);
//       setField(f, 'datePrevue', l.datePrevue);
//       setField(f, 'destination', it.destination);
//       setField(f, 'distanceKm', it.distanceKm);
//       ['idCommande', 'idLot', 'idClient', 'idVendeur'].forEach(function (n) { f.elements[n].disabled = true; });
//       $('#l-form-title').textContent = 'Modifier la livraison';
//       $('#l-submit').textContent = 'Enregistrer';
//       $('#l-cancel').hidden = false;
//       f.scrollIntoView({ behavior: 'smooth', block: 'center' });
//     }
//     function resetL() {
//       editL = null;
//       var f = $('#form-l');
//       f.reset();
//       ['idCommande', 'idLot', 'idClient', 'idVendeur'].forEach(function (n) { f.elements[n].disabled = false; });
//       $('#l-form-title').textContent = 'Nouvelle livraison';
//       $('#l-submit').textContent = 'Créer la livraison';
//       $('#l-cancel').hidden = true;
//     }
//     function saveL() {
//       lClear();
//       var f = $('#form-l');
//       function num(n) { var v = f.elements[n].value; return v === '' ? null : Number(v); }
//       var req;
//       if (editL) {
//         req = http('PUT', URL_L + '/' + editL, {
//           quantiteKg: num('quantiteKg'),
//           datePrevue: f.elements['datePrevue'].value,
//           destination: f.elements['destination'].value,
//           distanceKm: num('distanceKm')
//         });
//       } else {
//         req = http('POST', URL_L, {
//           idCommande: num('idCommande'), idLot: num('idLot'), idClient: num('idClient'), idVendeur: num('idVendeur'),
//           quantiteKg: num('quantiteKg'),
//           datePrevue: f.elements['datePrevue'].value,
//           destination: f.elements['destination'].value,
//           distanceKm: num('distanceKm')
//         });
//       }
//       var etaitModif = !!editL;
//       req.then(function (l) {
//         var id = l.id;
//         resetL(); lOk(etaitModif ? 'Livraison modifiée.' : 'Livraison créée.'); loadL(); reload(); openL(id);
//       }).catch(function (e) { lFail('Enregistrement impossible', e); });
//     }

//     $('#form-l').addEventListener('submit', function (e) { e.preventDefault(); saveL(); });
//     $('#l-cancel').addEventListener('click', resetL);
//     $('#l-filtre-statut').addEventListener('change', loadL);
//     $('#l-filtre-date').addEventListener('change', loadL);
//     $('#l-filtre-client').addEventListener('change', loadL);
//     $('#l-filtre-vendeur').addEventListener('change', loadL);
//     $('#l-filtre-transporteur').addEventListener('change', loadL);

//     $('#l-code-ok').addEventListener('click', function () {
//       var code = $('#l-code').value.trim();
//       if (!/^[0-9]{6}$/.test(code)) return lFail('Le code comporte 6 chiffres');
//       lClear();
//       http('POST', URL_L + '/' + cur.l.id + '/confirmation', { code: code })
//         .then(function () { $('#l-code').value = ''; apres('Réception confirmée : livraison terminée.')(); })
//         .catch(function (e) { lFail('Code refusé', e); });
//     });
//     /* ---- Déclarer un incident (section Incidents : un seul emplacement) ---- */
//     function incInfo(msg, ok) {
//       var m = $('#i-msg'), e = $('#i-err');
//       m.hidden = true; e.hidden = true;
//       var bx = ok ? m : e;
//       bx.textContent = msg; bx.hidden = false;
//     }
//     function fillIncTypes() {
//       var sl = $('#i-liv'), st = sl.selectedOptions[0] ? sl.selectedOptions[0].getAttribute('data-statut') : '';
//       var tp = $('#i-type'), keep = tp.value;
//       // « Livraison échouée » n'est possible que si le transport a démarré (EN_COURS)
//       tp.innerHTML = ['RETARD', 'PRODUIT_ENDOMMAGE'].concat(st === 'EN_COURS' ? ['ECHEC_LIVRAISON'] : []).map(function (t) {
//         return '<option value="' + t + '">' + (t === 'ECHEC_LIVRAISON' ? 'Livraison échouée' : TYPES_EVT[t]) + '</option>';
//       }).join('');
//       if (keep && [].some.call(tp.options, function (o) { return o.value === keep; })) tp.value = keep;
//     }
//     function fillInc() {
//       var sl = $('#i-liv');
//       if (!sl) return;
//       var keep = sl.value;
//       var ok = L.filter(function (x) { return x.statut === 'AFFECTEE' || x.statut === 'EN_COURS'; });
//       sl.innerHTML = ok.length ? ok.map(function (x) {
//         var it = x.itineraire || {};
//         return '<option value="' + esc(x.id) + '" data-statut="' + esc(x.statut) + '">' + esc(it.destination || '—') + ' · ' + esc(labelL(x.statut)) + ' (…' + esc(String(x.id).slice(-4)) + ')</option>';
//       }).join('') : '<option value="">Aucune livraison Affectée ou En cours</option>';
//       var ex = [].some.call(sl.options, function (o) { return o.value === keep; });
//       if (keep && ex) sl.value = keep; else if (sl.options.length) sl.selectedIndex = 0;
//       fillIncTypes();
//     }
//     $('#i-liv').addEventListener('change', fillIncTypes);
//     $('#i-ok').addEventListener('click', function () {
//       var id = $('#i-liv').value;
//       if (!id) return incInfo('Aucune livraison Affectée ou En cours : affectez d\'abord une livraison.', false);
//       var com = $('#i-com').value.trim();
//       if (!com) return incInfo('Le commentaire est obligatoire.', false);
//       var type = $('#i-type').value, label = TYPES_EVT[type] || type;
//       var bt = $('#i-ok');
//       bt.disabled = true; bt.textContent = 'Envoi…';
//       http('POST', URL_L + '/' + id + '/incidents', { type: type, commentaire: com })
//         .then(function () {
//           var d = new Date(), hh = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
//           $('#i-com').value = '';
//           incInfo('✓ Incident « ' + label + ' » envoyé à ' + hh + ' (' + com + ').', true);
//           loadL(); loadA(); reload(); loadI();
//           if (cur && String(cur.l.id) === String(id)) openL(id);
//         })
//         .catch(function (e) { incInfo('Envoi impossible : ' + (e && e.message ? e.message : 'erreur'), false); })
//         .then(function () { bt.disabled = false; bt.textContent = "Envoyer l'incident"; });
//     });

//     /* ---- Véhicules disponibles à une date : GET /vehicules/disponibles ---- */
//     $('#v-dispo-ok').addEventListener('click', function () {
//       clearError();
//       var d = $('#v-dispo-date').value, kg = $('#v-dispo-kg').value;
//       if (!d) return fail('Choisissez une date');
//       http('GET', URL_V + '/disponibles?date=' + encodeURIComponent(d) + (kg ? '&quantiteKg=' + encodeURIComponent(kg) : ''))
//         .then(function (r) { VF = r || []; $('#v-dispo-reset').hidden = false; render(); })
//         .catch(function (e) { fail('Recherche impossible', e); });
//     });
//     $('#v-dispo-reset').addEventListener('click', function () {
//       VF = null; this.hidden = true; clearError(); render();
//     });

//     /* ---------------- Événements ---------------- */
//     [].forEach.call(root.querySelectorAll('[data-tab]'), function (b) {
//       b.addEventListener('click', function () { setTab(b.getAttribute('data-tab')); });
//     });
//     $('#tp-search').addEventListener('input', render);
//     $('#form-t').addEventListener('submit', function (e) { e.preventDefault(); saveT(); });
//     $('#form-v').addEventListener('submit', function (e) { e.preventDefault(); saveV(); });
//     $('#t-cancel').addEventListener('click', resetT);
//     $('#v-cancel').addEventListener('click', resetV);
//     root.addEventListener('click', function (ev) {
//       var lb = ev.target.closest('[data-laction]');
//       if (lb) return actionL(lb.getAttribute('data-laction'));
//       var btnEl = ev.target.closest('[data-action]');
//       if (!btnEl) return;
//       var id = btnEl.getAttribute('data-id');
//       var a = btnEl.getAttribute('data-action');
//       if (a === 'edit-t') startEditT(id);
//       else if (a === 'del-t') removeT(id);
//       else if (a === 'val-t') validateT(id, btnEl.getAttribute('data-statut'));
//       else if (a === 'edit-v') startEditV(id);
//       else if (a === 'del-v') removeV(id);
//       else if (a === 'open-l') openL(id);
//       else if (a === 'retirer-a') retirerA(id);
//     });

//     render();
//     reload();
//     loadL();
//     loadA();
//     loadI();
//   }

//   /* Détecte la page dès que le fragment apparaît dans le DOM */
//   function scan() {
//     var root = document.querySelector('[data-transport-root]');
//     if (root) init(root);
//   }
//   new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
//   scan();
// })();