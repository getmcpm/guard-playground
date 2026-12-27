const get = id => document.getElementById(id);
const { cases, build } = JSON.parse(get('capture').textContent);
const choices = document.querySelectorAll('nav button');
const pretty = value => JSON.stringify(value, null, 2);
get('build').textContent = pretty(build);
let steps, step;
function showCapture(id, data) {
  const panel = get(id);
  panel.textContent = pretty(data);
  panel.scrollTop = 0;
  get(id + 'Warning').hidden = !panel.textContent.includes('mcpm guard ');
}
function show(index) {
  step = index;
  const [title, explanation, data] = steps[index];
  get('progress').textContent = (index + 1) + ' / ' + steps.length + ' · ' + title;
  get('explain').textContent = explanation;
  showCapture('frame', data);
  get('previous').disabled = index === 0;
  get('next').textContent = index === steps.length - 1 ? 'Replay ↺' : 'Next →';
}
function select(index) {
  const capture = cases[index];
  const { event, sessions, pin } = capture;
  const first = sessions[0], last = sessions.at(-1);
  const baseline = first.wire[4].message;
  const advertised = last.emitted.at(-1);
  const reply = last.wire.at(-1).message;
  const from = baseline.result.tools[0], to = advertised.result.tools[0];
  const wording = capture.kind === 'wording';
  const restart = sessions.length === 2;
  const result = reply.error ? 'Error ' + reply.error.code : 'Forwarded';
  choices.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
  document.querySelectorAll('details').forEach(d => d.open = false);
  get('field').textContent = wording ? 'description' : 'inputSchema.properties.units';
  get('before').textContent = '− ' + (wording ? from.description : 'No units field');
  get('after').textContent = '+ ' + (wording ? to.description : JSON.stringify(to.inputSchema.properties.units));
  get('required').textContent = 'Required in both · ' + to.inputSchema.required.join(', ');
  get('outcome').dataset.action = event.action;
  get('comparison').textContent = 'Guard · ' + (restart ? 'Stored pin' : 'Session baseline');
  get('decision').textContent = event.action.toUpperCase() + ' · ' + result;
  get('signature').textContent = event.findings[0].signature_id;
  get('reason').textContent = wording
    ? 'Only the description changed. The client received the full updated list despite the warning.'
    : (restart ? 'The first list after restart differed from the saved pin.' : 'Even an optional input changes the schema.') +
      ' Guard sent the client an error and withheld the changed list.';
  showCapture('raw', capture);
  steps = [
    ['Baseline', 'Guard process ' + first.pid + ' forwarded the initial tool list to the client.', baseline],
    ['Saved pin', 'The runner read this entry from pins.json and checked its integrity sidecar.' +
      (restart ? ' The same pin was still on disk after the first process exited.' : ''), pin],
    [restart ? 'Restart and announcement' : 'Announcement', (restart
      ? 'Guard process ' + last.pid + ' reopened the same store. Before its first list, the'
      : 'The') + ' server announced a change. Guard forwarded the notification.', last.wire.at(-3).message],
    ['Client → Guard', 'The client requested the tool list after receiving the notification.', last.wire.at(-2).message],
    ['Server → Guard', 'The server emitted this updated definition.', advertised],
    ['Guard → Client', 'The client received this reply to request ' + reply.id + '.', reply],
    ['Guard event', 'Guard recorded this decision in guard-events.jsonl. The saved pin stayed unchanged.', event],
  ];
  show(0);
}
choices.forEach((button, i) => button.onclick = () => select(i));
get('previous').onclick = () => show(step - 1);
get('next').onclick = () => show((step + 1) % steps.length);
get('reset').onclick = () => select(0);
select(0);
