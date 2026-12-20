// TGAI 음성 마이크 + 플로팅 버튼 접기/펼치기
(function () {
  if (window.__tgaiVoiceFold) return;
  window.__tgaiVoiceFold = true;

  var style = document.createElement('style');
  style.textContent = [
    '#tgai-fold-toggle{position:fixed;right:18px;z-index:39;border:0;border-radius:999px;padding:8px 13px;background:rgba(15,23,42,.92);color:#fff;font-size:12px;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,.28);cursor:pointer}',
    '.tgai-folded{display:none !important}',
    '#tgai-mic-btn{flex:0 0 auto;width:42px;height:42px;border-radius:999px;border:1px solid #cbd5e1;background:#fff;font-size:18px;line-height:1;cursor:pointer}',
    '#tgai-mic-btn.listening{background:#dc2626;border-color:#dc2626;animation:tgaiMicPulse 1s infinite}',
    '@keyframes tgaiMicPulse{50%{transform:scale(1.1)}}'
  ].join('\n');
  document.head.appendChild(style);

  function findFloatButtons() {
    var labels = ['AI 상담 열기', '카카오톡으로 상담하기', '카카오톡 채널 상담', '카카오톡으로 문의하기', '빠른 견적 요청', '빠른 견적 및 상담'];
    return Array.prototype.filter.call(document.querySelectorAll('a,button'), function (el) {
      var label = el.getAttribute('aria-label') || '';
      if (labels.indexOf(label) === -1) return false;
      var r = el.getBoundingClientRect();
      return r.left > window.innerWidth * 0.55 && r.width > 0 && r.width < 110 && r.top > window.innerHeight * 0.35;
    });
  }

  var buttons = [];
  var folded = false;
  try { folded = localStorage.getItem('tgaiButtonsFolded') === '1'; } catch (e) {}

  var toggle = document.createElement('button');
  toggle.id = 'tgai-fold-toggle';
  toggle.type = 'button';
  toggle.style.display = 'none';
  document.body.appendChild(toggle);

  function applyFold() {
    if (!buttons.length) return;
    toggle.style.display = '';
    buttons.forEach(function (el) { el.classList.toggle('tgai-folded', folded); });
    toggle.textContent = folded ? '버튼 펼치기' : '버튼 접기';
    toggle.setAttribute('aria-expanded', String(!folded));
    toggle.setAttribute('aria-label', folded ? '상담 버튼 펼치기' : '상담 버튼 접기');
    if (folded) {
      toggle.style.bottom = 'calc(18px + env(safe-area-inset-bottom))';
    } else {
      var top = Math.min.apply(null, buttons.map(function (el) { return el.getBoundingClientRect().top; }));
      toggle.style.bottom = Math.max(18, window.innerHeight - top + 8) + 'px';
    }
    try { localStorage.setItem('tgaiButtonsFolded', folded ? '1' : '0'); } catch (e) {}
  }

  toggle.addEventListener('click', function () {
    if (!buttons.length) buttons = findFloatButtons();
    folded = !folded;
    applyFold();
  });

  var tries = 0;
  var timer = setInterval(function () {
    tries += 1;
    if (!buttons.length) buttons = findFloatButtons();
    if (buttons.length) { applyFold(); clearInterval(timer); }
    else if (tries > 20) clearInterval(timer);
  }, 300);

  window.addEventListener('resize', function () { if (!folded) applyFold(); });

  function attachMic(input) {
    if (!input || input.dataset.tgaiMic) return;
    input.dataset.tgaiMic = '1';
    input.style.minWidth = '0';
    var origPlaceholder = input.placeholder;
    var mic = document.createElement('button');
    mic.id = 'tgai-mic-btn';
    mic.type = 'button';
    mic.textContent = '🎤';
    mic.title = '음성으로 입력하기';
    mic.setAttribute('aria-label', '음성으로 입력하기');
    input.insertAdjacentElement('afterend', mic);

    var rec = null;
    mic.addEventListener('click', function () {
      if (rec) { rec.stop(); return; }
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        alert('이 브라우저에서는 음성 입력을 지원하지 않습니다. Chrome 브라우저에서 이용해 주세요.');        return;
        return;
      }
      rec = new SR();
      rec.lang = 'ko-KR';
      rec.interimResults = true;
      rec.continuous = false;
      var base = input.value ? input.value.replace(/\s+$/, '') + ' ' : '';
      rec.onstart = function () {
        mic.classList.add('listening');
        mic.setAttribute('aria-label', '음성 인식 중, 다시 누르면 중지');
        input.placeholder = '듣고 있습니다... 말씀해 주세요';
      };
      rec.onresult = function (event) {
        var text = '';
        for (var i = 0; i < event.results.length; i++) text += event.results[i][0].transcript;
        input.value = base + text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      };
      rec.onerror = function (event) {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          alert('마이크 권한이 필요합니다. 브라우저의 마이크 권한을 허용해 주세요.');
        } else if (event.error === 'audio-capture') {
          alert('마이크를 찾을 수 없습니다. 마이크 연결을 확인해 주세요.');
        }
      };
      rec.onend = function () {
        rec = null;
        mic.classList.remove('listening');
        mic.setAttribute('aria-label', '음성으로 입력하기');
        input.placeholder = origPlaceholder;
        input.focus();
      };
      try { rec.start(); } catch (e) { rec = null; }
    });
  }

  function scanMic() {
    var inputs = document.querySelectorAll('input[placeholder*="궁금한 점"], textarea[placeholder*="궁금한 점"], input[id*="agent-input"]');
    Array.prototype.forEach.call(inputs, attachMic);
  }
  scanMic();
  new MutationObserver(scanMic).observe(document.body, { childList: true, subtree: true });
})();
