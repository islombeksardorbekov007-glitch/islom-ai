const box = document.getElementById('messages');
const inner = document.getElementById('inner');
const welcome = document.getElementById('welcome');
const form = document.getElementById('form');
const input = document.getElementById('input');
const chips = document.getElementById('chips');

const RULES = "You are Islom AI, a friendly, clear assistant in a full-screen chat app. Answer anything the user asks: questions, writing, code, plans, ideas. Reply in the user's language. Keep answers clear and easy to read, plain text only, no markdown symbols.";
const history = [];
let busy = false;

// Demo fallback, used only when no AI is available (for example when you open the files locally).
function demoReply() {
  return "I'm in demo mode right now. Open the live preview to chat with the real Islom AI, or connect your own AI API in script.js.";
}

function addMsg(text, who) {
  const el = document.createElement('div');
  el.className = 'msg ' + who;
  el.textContent = text;
  inner.appendChild(el);
  box.scrollTop = box.scrollHeight;
  return el;
}

async function getSample() {
  try { return window.claude ? await window.claude.use('sample') : null; } catch (e) { return null; }
}

async function send(text) {
  text = text.trim();
  if (!text || busy) return;
  busy = true;
  welcome.style.display = 'none';
  addMsg(text, 'user');
  history.push({ role: 'user', content: text });

  const typing = document.createElement('div');
  typing.className = 'msg ai typing';
  typing.innerHTML = '<i></i><i></i><i></i>';
  inner.appendChild(typing);
  box.scrollTop = box.scrollHeight;

  let bubble = null;
  const show = t => {
    if (!bubble) { typing.remove(); bubble = addMsg('', 'ai'); }
    bubble.textContent = t;
    box.scrollTop = box.scrollHeight;
  };

  try {
    const sample = await getSample();
    if (!sample) {
      await new Promise(r => setTimeout(r, 800));
      show(demoReply());
      return;
    }
    // Memoryless: send the rules and the whole conversation each time.
    const msgs = history.map(m => ({ ...m }));
    msgs[0].content = RULES + "\n\nUser: " + msgs[0].content;
    const res = await sample(msgs, { cache: false, onText: ({ text }) => show(text) });
    show(res.text);
    history.push({ role: 'assistant', content: res.text });
  } catch (err) {
    const code = err && err.code;
    show(code === 'not_granted' ? "I need your permission to answer. Please allow it and send again."
       : code === 'rate_limited' ? "Too many messages. Wait a moment and try again."
       : "Something went wrong. Please try again.");
    history.pop();
  } finally {
    busy = false;
  }
}

form.addEventListener('submit', e => { e.preventDefault(); const t = input.value; input.value = ''; send(t); });
document.getElementById('newChat').addEventListener('click', () => {
  history.length = 0;
  inner.querySelectorAll('.msg').forEach(m => m.remove());
  welcome.style.display = '';
});
chips.addEventListener('click', e => { if (e.target.tagName === 'BUTTON') send(e.target.textContent); });

input.focus();