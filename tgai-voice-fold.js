// TGAI 음성 마이크 + 맨 위 얇은 선 화살표 접기/펼치기 (접을 때 아래 방향, 펼칠 때 위 방향, AI·마이크 항상 표시, 카톡·매칭 2초 자동 접힘, 기존 버튼 색상 유지)
(function () {
  if (window.__tgaiVoiceFold) return;
  window.__tgaiVoiceFold = true;

  var style = document.createElement('style');
  style.textContent = [
    '#tgai-fold-toggle{width:48px;height:28px;border:0;background:transparent;color:#0f172a;cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center;filter:drop-shadow(0 1px 2px rgba(255,255,255,.9)) drop-shadow(0 1px 3px rgba(0,0,0,.35))}',
    '.tgai-folded{display:none !important}',
    '#tgai-float-mic{width:48px;height:48px;border-radius:999px;border:2px solid #e2e8f0;background:#fff;color:#0f172a;box-shadow:0 6px 18px rgba(0,0,0,.2);cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:20px;line-height:1;padding:0}',
    '#tgai-float-mic.listening{background:#dc2626;border-color:#dc2626;color:#fff;animation:tgaiMicPulse 1s infinite}',
    '#tgai-mic-btn{flex:0 0 auto;width:42px;height:42px;border-radius:999px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;display:flex;align-items:center;justify-content:center;line-height:1;cursor:pointer}',
    '#tgai-mic-btn.listening{background:#dc2626;border-color:#dc2626;color:#fff;animation:tgaiMicPulse 1s infinite}',
    '@keyframes tgaiMicPulse{50%{transform:scale(1.1)}}'
  ].join('\n');
  document.head.appendChild(style);

  var MIC_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>'; var FOLD_LABELS = ['카카오톡으로 상담하기', '카카오톡 채널 상담', '카카오톡으로 문의하기', '빠른 견적 요청', '빠른 견적 및 상담', '강사·기관 매칭 신청'];
  var ARROW_DOWN = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9l7 7 7-7"/></svg>';
  var ARROW_UP = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 15l7-7 7 7"/></svg>';

  function isFloatButton(el) {
    var r = el.getBoundingClientRect();
    return r.left > window.innerWidth * 0.55 && r.width > 0 && r.width < 110 && r.top > window.innerHeight * 0.3;
  }
  function findAiButton() {
    var found = null;
    Array.prototype.forEach.call(document.querySelectorAll('a,button'), function (el) {
      if (!found && el.getAttribute('aria-label') === 'AI 상담 열기' && isFloatButton(el)) found = el;
    });
    return found;
  }
  function findFoldButtons() {
    return Array.prototype.filter.call(document.querySelectorAll('a,button'), function (el) {
      return FOLD_LABELS.indexOf(el.getAttribute('aria-label') || '') !== -1 && isFloatButton(el);
    });
  }

  var aiButton = null;
  var foldButtons = [];
  var folded = false;
  var autoTimer = null;

  var toggle = document.createElement('button');
  toggle.id = 'tgai-fold-toggle';
  toggle.type = 'button';

  var floatMic = document.createElement('button');
  floatMic.id = 'tgai-float-mic';
  floatMic.type = 'button';
  floatMic.innerHTML = MIC_SVG;
  floatMic.title = '음성으로 AI 상담하기';
  floatMic.setAttribute('aria-label', '음성으로 AI 상담하기');

  function applyFold() {
    foldButtons.forEach(function (el) { el.classList.toggle('tgai-folded', folded); });
    // 별도 흰색 마이크 버튼도 함께 접어, 접힌 상태에는 AI(마이크) 버튼 1개만 남긴다.
    floatMic.classList.toggle('tgai-folded', folded);
    toggle.innerHTML = folded ? ARROW_UP : ARROW_DOWN;
    toggle.title = folded ? '상담 버튼 펼치기' : '상담 버튼 접기';
    toggle.setAttribute('aria-label', folded ? '상담 버튼 펼치기' : '상담 버튼 접기');
    toggle.setAttribute('aria-expanded', String(!folded));
  }

  function scheduleAutoFold() {
    if (autoTimer) clearTimeout(autoTimer);
    if (!folded) {
      autoTimer = setTimeout(function () { folded = true; applyFold(); }, 2000);
    }
  }

  toggle.addEventListener('click', function () {
    if (!foldButtons.length) foldButtons = findFoldButtons();
    folded = !folded;
    applyFold();
    scheduleAutoFold();
  });

  function chatInput() {
    return document.querySelector('input[id*="agent-input"], input[placeholder*="궁금한"]');
  }
  function isVisible(el) {
    return !!el && el.getBoundingClientRect().width > 0;
  }
  function startChatMic() {
    scanMic();
    var mic = document.getElementById('tgai-mic-btn');
    if (mic) mic.click();
  }
  floatMic.addEventListener('click', function () {
    scanMic();
    if (!isVisible(chatInput()) && aiButton) {
      aiButton.click();
      setTimeout(startChatMic, 450);
    } else {
      startChatMic();
    }
  });

  setInterval(function () {
    var mic = document.getElementById('tgai-mic-btn');
    floatMic.classList.toggle('listening', !!(mic && mic.classList.contains('listening')));
  }, 400);

  var tries = 0;
  var timer = setInterval(function () {
    tries += 1;
    if (!aiButton) aiButton = findAiButton();
    if (!foldButtons.length) foldButtons = findFoldButtons();
    if (aiButton && aiButton.parentElement) {
      if (!document.getElementById('tgai-fold-toggle')) aiButton.parentElement.insertBefore(toggle, aiButton);
      if (!document.getElementById('tgai-float-mic')) aiButton.insertAdjacentElement('afterend', floatMic);
      applyFold();
      scheduleAutoFold();
      clearInterval(timer);
    } else if (tries > 20) {
      clearInterval(timer);
    }
  }, 300);

  function attachMic(input) {
    if (!input || input.dataset.tgaiMic) return;
    input.dataset.tgaiMic = '1';
    input.style.minWidth = '0';
    var origPlaceholder = input.placeholder;
    var mic = document.createElement('button');
    mic.id = 'tgai-mic-btn';
    mic.type = 'button';
    mic.innerHTML = MIC_SVG;
    mic.title = '음성으로 입력하기';
    mic.setAttribute('aria-label', '음성으로 입력하기');
    input.insertAdjacentElement('afterend', mic);

    var rec = null;
    mic.addEventListener('click', function () {
      if (rec) { rec.stop(); return; }
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) { alert('이 브라우저에서는 음성 입력을 지원하지 않습니다. Chrome 브라우저에서 이용해 주세요.'); return; }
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
