(() => {
  const fab = document.getElementById('farmerAssistantFab');
  const panel = document.getElementById('farmerAssistantPanel');
  const close = document.getElementById('farmerAssistantClose');
  const newChat = document.getElementById('farmerAssistantNew');
  const intro = document.getElementById('farmerAssistantIntro');
  const form = document.getElementById('farmerAssistantForm');
  const input = document.getElementById('farmerAssistantInput');
  const send = document.getElementById('farmerAssistantSend');
  const scroll = document.getElementById('farmerAssistantScroll');
  const messages = document.getElementById('farmerAssistantMessages');
  const typing = document.getElementById('farmerAssistantTyping');
  const status = document.getElementById('farmerAssistantStatus');
  const endpoint = '/biharikisan/seller/ai-chat';
  const storageKey = 'bk.farmerChatId';
  let chatId = '';
  let restored = false;

  // Keep only the conversation ID in this tab. The server verifies its owner.
  try { chatId = sessionStorage.getItem(storageKey) || ''; } catch { /* Private browsing */ }
  function remember(id) {
    chatId = id;
    newChat.hidden = !id;
    try {
      if (id) sessionStorage.setItem(storageKey, id);
      else sessionStorage.removeItem(storageKey);
    } catch { /* Chat still works without session storage. */ }
  }

  function addMessage(text, role) {
    const message = document.createElement('p');
    message.className = 'farmer-assistant-message ' + (role === 'user' ? 'is-user' : 'is-bot');
    message.dir = 'auto';
    message.textContent = text;
    messages.append(message);
    scroll.scrollTop = scroll.scrollHeight;
    return message;
  }

  function showStatus(text) {
    status.textContent = text;
    status.hidden = !text;
  }

  function resetChat() {
    remember('');
    messages.replaceChildren();
    intro.hidden = false;
    showStatus('');
  }

  async function request(path, options) {
    const response = await fetch(endpoint + path, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      signal: AbortSignal.timeout?.(35000),
      ...options
    });
    const result = await response.json().catch(() => ({}));
    if (response.status === 404 && chatId) {
      resetChat();
      if (!options) return { messages: [] };
    }
    if (response.status === 401 || response.status === 403) {
      resetChat();
      throw new Error('Please sign in with a farmer account to chat.');
    }
    if (!response.ok || !result.success) throw new Error(result.message || 'Please try again.');
    return result;
  }

  async function restore() {
    restored = true;
    showStatus('');
    intro.hidden = true;
    newChat.hidden = true;
    send.disabled = true;
    BkLoading.skeleton(messages, 'Loading recent messages', 2);
    try {
      const result = await request('/' + encodeURIComponent(chatId));
      messages.replaceChildren();
      for (const row of result.messages) addMessage(row.content, row.role);
      intro.hidden = !!messages.childElementCount;
    } catch (error) {
      messages.replaceChildren();
      showStatus(chatId ? 'Could not load recent messages. Reopen to retry or start a new chat.' : error.message);
      restored = false;
    } finally {
      send.disabled = false;
      newChat.hidden = !chatId;
    }
  }

  function setOpen(open, focus = true) {
    panel.hidden = !open;
    fab.setAttribute('aria-expanded', String(open));
    if (open && chatId && !restored && !send.disabled) restore();
    // Keep the soft keyboard closed until the farmer chooses to type.
    const firstControl = matchMedia('(pointer: coarse)').matches ? close : input;
    if (focus) (open ? firstControl : fab).focus({ preventScroll: true });
    if (open) scroll.scrollTop = intro.hidden ? scroll.scrollHeight : 0;
  }

  fab.addEventListener('click', () => setOpen(panel.hidden));
  close.addEventListener('click', () => setOpen(false));
  newChat.addEventListener('click', () => {
    resetChat();
    input.value = '';
    input.focus({ preventScroll: true });
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) setOpen(false);
  });
  document.addEventListener('click', event => {
    if (!panel.hidden && !panel.contains(event.target) && !fab.contains(event.target)) setOpen(false, false);
  });
  intro.addEventListener('click', event => {
    const prompt = event.target.closest('button');
    if (!prompt) return;
    input.value = prompt.textContent;
    input.focus({ preventScroll: true });
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const content = input.value.trim();
    if (!content || send.disabled) return;
    showStatus('');
    intro.hidden = true;
    input.value = '';
    newChat.disabled = true;
    send.disabled = true;
    typing.hidden = false;
    const pending = addMessage(content, 'user');
    try {
      const result = await request('', {
        method: 'POST',
        body: JSON.stringify({ message: content, chatId: chatId || undefined })
      });
      if (!result.reply || !result.chat?._id) throw new Error('No reply received. Please try again.');
      remember(result.chat._id);
      restored = true;
      addMessage(result.reply, 'model');
    } catch (error) {
      pending.remove();
      intro.hidden = !!messages.childElementCount;
      if (!input.value) input.value = content;
      showStatus(error.name === 'TimeoutError' || error instanceof TypeError
        ? 'Could not reach Kisan Mitra. Please try again.' : error.message);
    } finally {
      typing.hidden = true;
      newChat.disabled = false;
      send.disabled = false;
    }
  });
})();
