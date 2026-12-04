/* FatiBillets — modules27.js : billet envoyé par e-mail après l'achat.
   - Case « Recevoir mon billet par e-mail » (cochée par défaut) dans les formulaires de réservation et du panier.
   - Juste après chaque réservation, le choix est transmis à la base (order_email_choice, schema_v26.sql).
     Si la base n'est pas encore à jour, l'achat continue normalement (le choix est simplement ignoré). */

const MAIL27_FORMS = '[data-f="reserve"],[data-f="cartCheckout"]';
function mail27Default() {
  const a = ME && ME.user_prefs && ME.user_prefs.alerts;
  return !(a && a.achats && a.achats.email === false);
}
function mail27Inject() {
  document.querySelectorAll(MAIL27_FORMS).forEach(form => {
    if (form.querySelector('.mail27')) return;
    const email = form.querySelector('[name="email"]'), lab = email && email.closest('label');
    if (!lab) return;
    lab.insertAdjacentHTML('afterend', `<label class="row sm mail27"><input type="checkbox" name="send_email"${mail27Default() ? ' checked' : ''}> <span>Recevoir mon billet par e-mail</span></label>`);
  });
}
// Le formulaire peut être redessiné sans passer par render() (choix des billets) : on surveille la page.
let mail27T = 0;
new MutationObserver(() => { clearTimeout(mail27T); mail27T = setTimeout(mail27Inject, 30); }).observe(document.body, { childList: true, subtree: true });

// Mémorise le choix au moment où le formulaire est envoyé (valable 2 minutes).
document.addEventListener('submit', e => {
  const form = e.target;
  if (!form.matches || !form.matches(MAIL27_FORMS)) return;
  const c = form.querySelector('[name="send_email"]');
  UI.mail27 = { send: c ? c.checked : true, at: Date.now() };
}, true);

// Après chaque réservation faite depuis ces formulaires, on transmet le choix (avant le paiement).
rpc = (function (orig) {
  return async function (name, args) {
    const r = await orig(name, args);
    if ((name === 'reserve' || name === 'reserve_seats') && r && UI.mail27 && Date.now() - UI.mail27.at < 120000) {
      await orig('order_email_choice', { p_order: r, p_send: UI.mail27.send }).catch(() => {});
    }
    return r;
  };
})(rpc);

// boot() est désormais appelé par modules28.js.
