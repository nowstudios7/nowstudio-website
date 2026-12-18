/* FAQ → Zalo demo for the new direct-editor preview.
   Reads the original #faq-source data, so the answers remain one source of truth. */
(() => {
  const source = document.querySelector('#faq-source');
  const demo = document.querySelector('#faq');
  const choices = demo?.querySelector('.zl-faq-choices');
  const live = demo?.closest('.zl-screen')?.querySelector('#zl-faq-live');
  if (!source || !demo || !choices || !live) return;

  const pairs = [...source.querySelectorAll('details')].map((detail) => ({
    question: detail.querySelector('summary')?.textContent.trim() || '',
    answer: detail.querySelector('p')?.textContent.trim() || ''
  })).filter((pair) => pair.question && pair.answer);

  const render = (pair, button) => {
    choices.querySelectorAll('button').forEach((item) => item.setAttribute('aria-pressed', item === button ? 'true' : 'false'));
    live.replaceChildren();
    const question = document.createElement('div');
    question.className = 'zl-faq-bubble zl-faq-bubble--question';
    question.textContent = pair.question;
    const answer = document.createElement('div');
    answer.className = 'zl-faq-bubble zl-faq-bubble--answer';
    answer.textContent = pair.answer;
    live.append(question, answer);
  };

  pairs.forEach((pair, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = pair.question;
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-controls', 'zl-faq-live');
    button.dataset.faqIndex = String(index);
    button.addEventListener('click', () => render(pair, button));
    choices.append(button);
  });
})();
