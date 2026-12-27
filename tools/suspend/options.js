import { parseSites } from './rules.js';
import { settings as store } from './settings.js';

const CHECKBOXES = ['skipAudible', 'skipPinned', 'showBadge'];
const HTML = `
  <fieldset>
    <legend>When to suspend</legend>
    <label class="row"><input type="radio" name="mode" value="manual">
      <span>Manual<small>Only when you ask for it.</small></span></label>
    <label class="row"><input type="radio" name="mode" value="automatic">
      <span>Automatic<small>Also suspend tabs you have not used for a while.</small></span></label>
    <label class="indent" id="idle">Suspend after
      <input type="number" name="idleMinutes" min="1" max="10080" step="1" required> minutes without use</label>
  </fieldset>

  <fieldset>
    <legend>Tabs to leave alone</legend>
    <p>These apply to “Suspend other tabs” and to automatic mode. You can still suspend any single tab yourself.</p>
    <label class="row"><input type="checkbox" name="skipAudible"><span>Tabs playing sound</span></label>
    <label class="row"><input type="checkbox" name="skipPinned"><span>Pinned tabs</span></label>
    <label class="stack" for="neverSuspend">Sites to never suspend</label>
    <textarea id="neverSuspend" name="neverSuspend" rows="5" spellcheck="false" aria-describedby="sitesHelp sitesError"
      placeholder="mail.google.com&#10;example.com/app"></textarea>
    <small id="sitesHelp">One per line. A site includes its subdomains.</small>
    <small id="sitesError" class="error" role="alert"></small>
  </fieldset>

  <fieldset>
    <legend>“Suspend other tabs” covers</legend>
    <label class="row"><input type="radio" name="scope" value="all"><span>All windows</span></label>
    <label class="row"><input type="radio" name="scope" value="window"><span>Current window only</span></label>
  </fieldset>

  <fieldset>
    <legend>Icon</legend>
    <label class="row"><input type="checkbox" name="showBadge"><span>Show the number of suspended tabs on the icon</span></label>
  </fieldset>`;

export async function mount(form, confirmSaved) {
  form.innerHTML = HTML;
  const fields = form.elements;
  const sitesError = form.querySelector('#sitesError');

  function show(settings) {
    fields.mode.value = settings.mode;
    fields.scope.value = settings.scope;
    fields.idleMinutes.value = settings.idleMinutes;
    fields.neverSuspend.value = settings.neverSuspend.join('\n');
    for (const name of CHECKBOXES) fields[name].checked = settings[name];
    fields.idleMinutes.disabled = settings.mode !== 'automatic';
    sitesError.textContent = '';
  }

  form.addEventListener('change', async () => {
    fields.idleMinutes.disabled = fields.mode.value !== 'automatic';
    if (!fields.idleMinutes.disabled && !fields.idleMinutes.reportValidity()) return;

    const { sites, invalid } = parseSites(fields.neverSuspend.value);
    sitesError.textContent = invalid.length ? `Not a site address, so not saved: ${invalid.join(', ')}` : '';

    const settings = {
      mode: fields.mode.value,
      scope: fields.scope.value,
      idleMinutes: fields.idleMinutes.valueAsNumber || store.defaults.idleMinutes,
      neverSuspend: sites,
    };
    for (const name of CHECKBOXES) settings[name] = fields[name].checked;
    await store.save(settings);
    confirmSaved();
  });

  show(await store.get());
  return {
    async reset() {
      await store.save({ ...store.defaults });
      show(store.defaults);
    },
  };
}
