(function () {
      'use strict';
      var appId = typeof __app_id !== 'undefined' ? __app_id : 'giang-sinh-2026';
      var db = null;
      var auth = null;
      var currentUser = null;
      var firestoreFns = null;
      var cloudReady = false;

      var LOCAL_WISHES_KEY = 'xmas2026_community_wishes_v2';
      var LOCAL_MOOD_KEY = 'xmas2026_user_mood_v2';
      var LOCAL_LIKED_KEY = 'xmas2026_liked_ids_v2';

      function readLocalJSON(key, fallback) {
        try {
          var raw = window.localStorage.getItem(key);
          return raw ? JSON.parse(raw) : fallback;
        } catch (e) {
          return fallback;
        }
      }

      function writeLocalJSON(key, val) {
        try {
          window.localStorage.setItem(key, JSON.stringify(val));
        } catch (e) {
        }
      }
      var toastEl = document.getElementById('toast');
      var toastTimer = null;

      function showToast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.remove('opacity-0', 'translate-y-[-10px]');
        toastEl.classList.add('opacity-100', 'translate-y-0');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
          toastEl.classList.add('opacity-0', 'translate-y-[-10px]');
          toastEl.classList.remove('opacity-100', 'translate-y-0');
        }, 2600);
      }

      function copyTextFallback(text) {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          showToast('Đã sao chép lời chúc ✨');
        } catch (e) {
          showToast('Không thể sao chép, bạn thử bôi đen nhé!');
        }
        document.body.removeChild(ta);
      }
      var canvas = document.getElementById('snow-canvas');
      var ctx = canvas.getContext('2d');
      var cw = (canvas.width = window.innerWidth);
      var ch = (canvas.height = window.innerHeight);

      window.addEventListener('resize', function () {
        cw = canvas.width = window.innerWidth;
        ch = canvas.height = window.innerHeight;
      });

      var snowflakes = Array.from({ length: 85 }, function () {
        return {
          x: Math.random() * cw,
          y: Math.random() * ch,
          r: Math.random() * 2.6 + 0.8,
          speedY: Math.random() * 0.9 + 0.35,
          speedX: Math.random() * 0.5 - 0.25,
          opacity: Math.random() * 0.65 + 0.25,
          swing: Math.random() * Math.PI * 2,
        };
      });

      var sparkles = [];

      function spawnBurst(x, y, count, colors) {
        count = count || 24;
        colors = colors || ['#fde047', '#7dd3fc', '#ffffff', '#fbbf24'];
        for (var i = 0; i < count; i++) {
          var angle = Math.random() * Math.PI * 2;
          var speed = Math.random() * 4.2 + 1.2;
          sparkles.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.2,
            size: Math.random() * 3.2 + 1.2,
            alpha: 1,
            decay: Math.random() * 0.02 + 0.012,
            color: colors[Math.floor(Math.random() * colors.length)],
          });
        }
      }

      function spawnStarShower() {
        for (var i = 0; i < 65; i++) {
          sparkles.push({
            x: Math.random() * cw,
            y: -10 - Math.random() * 120,
            vx: (Math.random() - 0.5) * 1.4,
            vy: Math.random() * 3.5 + 2.2,
            size: Math.random() * 3.8 + 1.5,
            alpha: 1,
            decay: 0.007 + Math.random() * 0.006,
            color: Math.random() > 0.35 ? '#fde047' : '#ffffff',
          });
        }
      }

      var lastTrailTime = 0;
      window.addEventListener('mousemove', function (e) {
        var now = performance.now();
        if (now - lastTrailTime > 38) {
          lastTrailTime = now;
          sparkles.push({
            x: e.clientX,
            y: e.clientY,
            vx: (Math.random() - 0.5) * 0.6,
            vy: Math.random() * 0.6 + 0.2,
            size: Math.random() * 2 + 0.8,
            alpha: 0.75,
            decay: 0.028,
            color: document.body.dataset.mood === 'warm' ? '#fde68a' : '#bae6fd',
          });
        }
      });

      function animateCanvas() {
        ctx.clearRect(0, 0, cw, ch);

        for (var i = 0; i < snowflakes.length; i++) {
          var s = snowflakes[i];
          s.swing += 0.015;
          s.y += s.speedY;
          s.x += s.speedX + Math.sin(s.swing) * 0.35;

          if (s.y > ch + 5) {
            s.y = -5;
            s.x = Math.random() * cw;
          }
          if (s.x > cw + 5) s.x = -5;
          if (s.x < -5) s.x = cw + 5;

          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, ' + s.opacity + ')';
          ctx.fill();
        }

        for (var j = sparkles.length - 1; j >= 0; j--) {
          var p = sparkles[j];
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.03;
          p.alpha -= p.decay;

          if (p.alpha <= 0) {
            sparkles.splice(j, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.shadowBlur = 8;
          ctx.shadowColor = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        requestAnimationFrame(animateCanvas);
      }
      var btnAlone = document.getElementById('btn-mood-alone');
      var btnWarm = document.getElementById('btn-mood-warm');
      var heroSubtitle = document.getElementById('hero-subtitle');
      var wishesModeDesc = document.getElementById('wishes-mode-desc');
      var moodStatusNote = document.getElementById('mood-status-note');
      var statAloneEl = document.getElementById('stat-alone');
      var statWarmEl = document.getElementById('stat-warm');

      var MOOD_CONTENT = {
        alone: {
          subtitle:
            'Dù ngoài kia phố xá đông vui hay chỉ có một mình bên tách trà nóng, mong trái tim bạn đêm nay vẫn thật dịu êm và bình yên.',
          wishesDesc:
            'Chạm vào từng hộp quà để mở ra những lời chúc chữa lành, dịu dàng dành cho mùa Giáng Sinh một mình.',
          note: '❄️ Đã đánh dấu: Giáng sinh năm nay một mình — Nhưng bạn không hề cô đơn đâu nhé!',
          gifts: [
            {
              title: 'Tách Trà Ấm Đêm Đông',
              text: 'Giáng sinh một mình không có nghĩa là cô đơn. Đó là khoảng lặng dịu dàng để bạn ôm lấy chính mình, thưởng thức một bản nhạc hay và cảm ơn bản thân vì đã đi qua một năm thật kiên cường.',
            },
            {
              title: 'Ánh Đèn Phố Dịu Êm',
              text: 'Chúc bạn một mùa Noel 2026 thật bình yên. Dù chưa có ai nắm tay giữa trời đông, mong rằng lòng bạn vẫn luôn ấm áp, nhẹ nhàng và đầy ắp yêu thương tự thân.',
            },
            {
              title: 'Bông Tuyết Chữa Lành',
              text: 'Nếu năm nay có những điều chưa trọn vẹn, hãy để tuyết mùa đông phủ lên và hóa giải hết nhé. Chúc bạn ngủ thật ngon và đón năm 2027 với thật nhiều điều bất ngờ dịu dàng.',
            },
            {
              title: 'Bản Nhạc Của Riêng Bạn',
              text: 'Chẳng cần phải giống Giáng Sinh của bất kỳ ai, chỉ cần hôm nay bạn thấy thoải mái, được ăn món mình thích và mỉm cười thật khẽ. Thế là đủ đẹp rồi!',
            },
            {
              title: 'Ngôi Sao Hy Vọng',
              text: 'Người xứng đáng với sự chân thành của bạn có thể đang trên đường tới. Trong lúc chờ đợi, chúc bạn luôn rực rỡ, khỏe mạnh và yêu đời theo cách riêng của mình.',
            },
            {
              title: 'Lời Hứa Mùa Sau',
              text: 'Mong rằng mùa Giáng Sinh năm nay sẽ là một kỷ niệm thật đẹp về sự trưởng thành, và biết đâu năm sau, bàn tay bạn sẽ có một hơi ấm mới cùng dạo phố.',
            },
          ],
        },
        warm: {
          subtitle:
            'Giữa tiết trời se lạnh cuối năm, thật tuyệt vời khi có hơi ấm yêu thương ở bên. Chúc Giáng Sinh 2026 của bạn ngập tràn tiếng cười và kỷ niệm ngọt ngào!',
          wishesDesc:
            'Chạm vào từng hộp quà để mở ra những lời chúc ngọt ngào, rực rỡ cho mùa Giáng Sinh ấm áp.',
          note: '🔥 Đã đánh dấu: Giáng sinh năm nay ấm rồi — Chúc niềm hạnh phúc này mãi ở bên bạn!',
          gifts: [
            {
              title: 'Hơi Ấm Bên Nhau',
              text: 'Chúc bạn và người thương một mùa Giáng Sinh 2026 thật ngọt ngào! Mong rằng cái nắm tay mùa đông này sẽ đi cùng nhau qua thật nhiều mùa lễ hội nữa.',
            },
            {
              title: 'Ngọn Lửa Hạnh Phúc',
              text: 'Giáng Sinh ấm nhất không phải vì áo khoác dày, mà vì trong tim có người để nhớ, bên cạnh có người để cười. Chúc hai bạn luôn dịu dàng với nhau mỗi ngày!',
            },
            {
              title: 'Bữa Tối Lung Linh',
              text: 'Chúc đêm Noel của bạn rộn rã tiếng cười, ánh nến lung linh và những cái ôm thật chặt. Mọi điều tốt đẹp nhất của năm 2026 xin gửi trọn đến bạn!',
            },
            {
              title: 'Kỷ Niệm Đáng Nhớ',
              text: 'Mùa đông năm nay đặc biệt hơn vì có nhau. Chúc mọi dự định chung của hai bạn trong năm mới 2027 đều nở hoa rực rỡ và viên mãn.',
            },
            {
              title: 'Giai Điệu Ngọt Ngào',
              text: 'Dù ngoài kia gió lạnh bao nhiêu, chỉ cần nhìn thấy nụ cười của người thương là thấy mùa xuân về. Chúc bạn một Giáng Sinh an lành và ấm áp!',
            },
            {
              title: 'Món Quà Vô Giá',
              text: 'Món quà Giáng Sinh tuyệt vời nhất chẳng nằm dưới gốc cây thông, mà chính là sự hiện diện của những người yêu thương bạn ngay lúc này.',
            },
          ],
        },
      };

      var currentMood = readLocalJSON(LOCAL_MOOD_KEY, 'alone');
      var baseLocalVotes = { alone: 1, warm: 1 };

      function updateLocalMoodStats() {
        if (cloudReady) return;
        var a = baseLocalVotes.alone + (currentMood === 'alone' ? 1 : 0);
        var w = baseLocalVotes.warm + (currentMood === 'warm' ? 1 : 0);
        statAloneEl.textContent = a;
        statWarmEl.textContent = w;
      }

      function saveMoodVote(mood) {
        writeLocalJSON(LOCAL_MOOD_KEY, mood);
        updateLocalMoodStats();

        if (cloudReady && db && currentUser && firestoreFns) {
          try {
            var voteRef = firestoreFns.doc(db, 'artifacts', appId, 'public', 'data', 'mood_votes', currentUser.uid);
            firestoreFns.setDoc(voteRef, { mood: mood, updatedAt: Date.now() }, { merge: true }).catch(function () {});
          } catch (err) {
            // Safe fallback already handled locally
          }
        }
      }

      function applyMood(mood, save) {
        if (save === undefined) save = true;
        currentMood = mood === 'warm' ? 'warm' : 'alone';
        document.body.dataset.mood = currentMood;
        if (save) saveMoodVote(currentMood);

        var data = MOOD_CONTENT[currentMood];
        heroSubtitle.textContent = data.subtitle;
        wishesModeDesc.textContent = data.wishesDesc;
        moodStatusNote.textContent = data.note;

        if (currentMood === 'alone') {
          btnAlone.className =
            'mood-btn relative flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-2xl text-sm sm:text-base font-semibold transition-all duration-300 border bg-sky-400/25 border-sky-300/60 text-white shadow-lg shadow-sky-400/20';
          btnWarm.className =
            'mood-btn relative flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-2xl text-sm sm:text-base font-medium transition-all duration-300 border bg-white/5 border-white/15 text-white/75 hover:bg-white/10';
        } else {
          btnWarm.className =
            'mood-btn relative flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-2xl text-sm sm:text-base font-semibold transition-all duration-300 border bg-amber-400/25 border-amber-300/70 text-amber-100 shadow-lg shadow-amber-500/20';
          btnAlone.className =
            'mood-btn relative flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-2xl text-sm sm:text-base font-medium transition-all duration-300 border bg-white/5 border-white/15 text-white/75 hover:bg-white/10';
        }

        setWishFormMood(currentMood);
        renderGifts();
      }

      btnAlone.addEventListener('click', function (e) {
        applyMood('alone', true);
        spawnBurst(e.clientX, e.clientY, 20, ['#7dd3fc', '#bae6fd', '#ffffff']);
        showToast('Đã đánh dấu: Giáng sinh năm nay một mình ❄️');
      });

      btnWarm.addEventListener('click', function (e) {
        applyMood('warm', true);
        spawnBurst(e.clientX, e.clientY, 20, ['#fbbf24', '#f97316', '#fde047']);
        showToast('Đã đánh dấu: Giáng sinh năm nay ấm rồi 🔥');
      });

      /* ----------------------------------------------------------
         LIVE COUNTDOWN TO CHRISTMAS 2026 (25/12/2026)
         ---------------------------------------------------------- */
      var cdDays = document.getElementById('cd-days');
      var cdHours = document.getElementById('cd-hours');
      var cdMinutes = document.getElementById('cd-minutes');
      var cdSeconds = document.getElementById('cd-seconds');
      var countdownGrid = document.getElementById('countdown-grid');
      var countdownCelebration = document.getElementById('countdown-celebration');
      var targetDate = new Date('2026-12-25T00:00:00').getTime();

      function updateCountdown() {
        var now = Date.now();
        var diff = targetDate - now;

        if (diff <= 0) {
          countdownGrid.classList.add('hidden');
          countdownCelebration.classList.remove('hidden');
          return;
        }

        var days = Math.floor(diff / (1000 * 60 * 60 * 24));
        var hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        var minutes = Math.floor((diff / (1000 * 60)) % 60);
        var seconds = Math.floor((diff / 1000) % 60);

        cdDays.textContent = String(days).padStart(2, '0');
        cdHours.textContent = String(hours).padStart(2, '0');
        cdMinutes.textContent = String(minutes).padStart(2, '0');
        cdSeconds.textContent = String(seconds).padStart(2, '0');
      }
      updateCountdown();
      setInterval(updateCountdown, 1000);

      /* ----------------------------------------------------------
         INTERACTIVE CHRISTMAS TREES SHOWCASE (3 SVG TREES)
         ---------------------------------------------------------- */
      var treeContainer = document.getElementById('tree-svg-container');
      var treeStage = document.getElementById('tree-stage');
      var treeCaption = document.getElementById('tree-name-caption');
      var ornamentCountEl = document.getElementById('ornament-count');
      var treeTabs = document.querySelectorAll('.tree-tab');
      var ornamentCount = 0;

      var TREES_SVG = {
        classic: {
          name: 'Cây Thông Cổ Điển',
          svg: '<svg id="active-tree-svg" viewBox="0 0 300 380" class="w-full h-auto drop-shadow-[0_18px_35px_rgba(0,0,0,0.45)] cursor-crosshair"><defs><linearGradient id="pine1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#15803d"/><stop offset="100%" stop-color="#064e3b"/></linearGradient><linearGradient id="pine2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#16a34a"/><stop offset="100%" stop-color="#065f46"/></linearGradient></defs><rect x="132" y="315" width="36" height="50" rx="6" fill="#5c3a21"/><g class="tree-body"><polygon points="150,150 42,320 258,320" fill="url(#pine1)"/><polygon points="150,100 62,250 238,250" fill="url(#pine2)"/><polygon points="150,55 86,180 214,180" fill="url(#pine1)"/></g><path d="M98 158 Q150 182 200 156 M76 226 Q150 256 224 224 M56 296 Q150 328 244 294" fill="none" stroke="#fde047" stroke-width="2.5" stroke-dasharray="4 6" opacity="0.75"/><g class="tree-lights"><circle class="tree-light" cx="150" cy="105" r="5" fill="#fde047" style="animation-delay:0s"/><circle class="tree-light" cx="122" cy="145" r="5" fill="#f43f5e" style="animation-delay:0.4s"/><circle class="tree-light" cx="178" cy="148" r="5" fill="#38bdf8" style="animation-delay:0.8s"/><circle class="tree-light" cx="102" cy="205" r="5.5" fill="#fbbf24" style="animation-delay:0.2s"/><circle class="tree-light" cx="152" cy="212" r="5.5" fill="#f43f5e" style="animation-delay:1s"/><circle class="tree-light" cx="198" cy="208" r="5.5" fill="#fde047" style="animation-delay:0.6s"/><circle class="tree-light" cx="85" cy="278" r="6" fill="#38bdf8" style="animation-delay:0.3s"/><circle class="tree-light" cx="132" cy="288" r="6" fill="#fde047" style="animation-delay:0.9s"/><circle class="tree-light" cx="175" cy="285" r="6" fill="#f43f5e" style="animation-delay:0.5s"/><circle class="tree-light" cx="218" cy="276" r="6" fill="#fbbf24" style="animation-delay:1.2s"/></g><g id="ornaments-layer"></g><polygon class="tree-star-clickable" points="150,20 157,38 176,38 161,49 167,67 150,56 133,67 139,49 124,38 143,38" fill="#fde047" stroke="#fef08a" stroke-width="1.5"/></svg>',
        },
        arctic: {
          name: 'Cây Thông Tuyết Bắc Cực',
          svg: '<svg id="active-tree-svg" viewBox="0 0 300 380" class="w-full h-auto drop-shadow-[0_18px_35px_rgba(56,189,248,0.3)] cursor-crosshair"><defs><linearGradient id="ice1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e0f2fe"/><stop offset="50%" stop-color="#7dd3fc"/><stop offset="100%" stop-color="#0284c7"/></linearGradient><linearGradient id="ice2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f0f9ff"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient></defs><rect x="134" y="316" width="32" height="48" rx="6" fill="#334155"/><g class="tree-body"><polygon points="150,152 44,320 256,320" fill="url(#ice1)"/><polygon points="150,102 64,248 236,248" fill="url(#ice2)"/><polygon points="150,56 88,178 212,178" fill="url(#ice1)"/></g><path d="M150 56 L150 320 M105 178 L150 130 L195 178 M82 248 L150 190 L218 248" stroke="rgba(255,255,255,0.35)" stroke-width="1.5" fill="none"/><g class="tree-lights"><circle class="tree-light" cx="150" cy="112" r="5" fill="#ffffff" style="animation-delay:0s"/><circle class="tree-light" cx="118" cy="155" r="5" fill="#a5f3fc" style="animation-delay:0.5s"/><circle class="tree-light" cx="182" cy="155" r="5" fill="#c4b5fd" style="animation-delay:0.9s"/><circle class="tree-light" cx="100" cy="218" r="5.5" fill="#ffffff" style="animation-delay:0.2s"/><circle class="tree-light" cx="150" cy="222" r="5.5" fill="#67e8f9" style="animation-delay:0.7s"/><circle class="tree-light" cx="200" cy="218" r="5.5" fill="#e0f2fe" style="animation-delay:1.1s"/><circle class="tree-light" cx="84" cy="286" r="6" fill="#a5f3fc" style="animation-delay:0.4s"/><circle class="tree-light" cx="150" cy="292" r="6" fill="#ffffff" style="animation-delay:0.8s"/><circle class="tree-light" cx="216" cy="286" r="6" fill="#c4b5fd" style="animation-delay:1.3s"/></g><g id="ornaments-layer"></g><polygon class="tree-star-clickable" points="150,20 157,38 176,38 161,49 167,67 150,56 133,67 139,49 124,38 143,38" fill="#e0f2fe" stroke="#ffffff" stroke-width="1.5"/></svg>',
        },
        stardust: {
          name: 'Cây Thông Ánh Sao',
          svg: '<svg id="active-tree-svg" viewBox="0 0 300 380" class="w-full h-auto drop-shadow-[0_18px_35px_rgba(251,191,36,0.28)] cursor-crosshair"><defs><linearGradient id="starSpiral" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#f472b6"/></linearGradient></defs><polygon class="tree-body" points="150,55 45,325 255,325" fill="rgba(253, 224, 71, 0.07)"/><path d="M150 62 C115 95, 195 110, 120 148 C75 170, 225 188, 95 235 C50 252, 245 275, 58 322" fill="none" stroke="url(#starSpiral)" stroke-width="5" stroke-linecap="round"/><path d="M150 68 C185 102, 105 122, 185 162 C225 182, 80 205, 212 252 C248 266, 75 292, 240 322" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2.5" stroke-dasharray="6 8" stroke-linecap="round"/><g class="tree-lights"><circle class="tree-light" cx="150" cy="95" r="6" fill="#fef08a" style="animation-delay:0s"/><circle class="tree-light" cx="122" cy="146" r="6" fill="#f472b6" style="animation-delay:0.3s"/><circle class="tree-light" cx="182" cy="162" r="5.5" fill="#7dd3fc" style="animation-delay:0.6s"/><circle class="tree-light" cx="98" cy="232" r="6.5" fill="#fde047" style="animation-delay:0.9s"/><circle class="tree-light" cx="155" cy="220" r="5" fill="#ffffff" style="animation-delay:0.2s"/><circle class="tree-light" cx="208" cy="250" r="6.5" fill="#fbbf24" style="animation-delay:0.7s"/><circle class="tree-light" cx="72" cy="312" r="7" fill="#f472b6" style="animation-delay:1.1s"/><circle class="tree-light" cx="150" cy="306" r="6" fill="#fde047" style="animation-delay:0.4s"/><circle class="tree-light" cx="228" cy="314" r="7" fill="#7dd3fc" style="animation-delay:1.3s"/></g><g id="ornaments-layer"></g><polygon class="tree-star-clickable" points="150,18 158,38 179,38 162,50 168,70 150,58 132,70 138,50 121,38 142,38" fill="#fde047" stroke="#ffffff" stroke-width="1.5"/></svg>',
        },
      };

      var ORNAMENT_COLORS = ['#fbbf24', '#f43f5e', '#38bdf8', '#34d399', '#c084fc', '#fde047', '#fb7185'];

      function renderTree(type) {
        ornamentCount = 0;
        ornamentCountEl.textContent = '0';
        treeContainer.innerHTML = TREES_SVG[type].svg;
        treeCaption.textContent = TREES_SVG[type].name;

        treeTabs.forEach(function (tab) {
          if (tab.dataset.tree === type) {
            tab.className =
              'tree-tab px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition-all border bg-amber-300/20 border-amber-300/60 text-amber-100';
          } else {
            tab.className =
              'tree-tab px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-medium transition-all border bg-white/5 border-white/15 text-white/75 hover:bg-white/15';
          }
        });

        var svgEl = document.getElementById('active-tree-svg');
        var ornamentsLayer = document.getElementById('ornaments-layer');
        var starEl = svgEl.querySelector('.tree-star-clickable');

        starEl.addEventListener('click', function (e) {
          e.stopPropagation();
          spawnStarShower();
          spawnBurst(e.clientX, e.clientY, 35, ['#fde047', '#ffffff', '#fbbf24']);
          showToast('✨ Cơn mưa bụi sao đã rơi xuống Giáng Sinh 2026!');
        });

        svgEl.addEventListener('click', function (e) {
          var rect = svgEl.getBoundingClientRect();
          var x = ((e.clientX - rect.left) / rect.width) * 300;
          var y = ((e.clientY - rect.top) / rect.height) * 380;

          if (y < 68 || y > 322) return;
          var maxHalfWidth = ((y - 50) / 270) * 108;
          if (Math.abs(x - 150) > maxHalfWidth) return;

          var color = ORNAMENT_COLORS[Math.floor(Math.random() * ORNAMENT_COLORS.length)];
          var ns = 'http://www.w3.org/2000/svg';
          var circle = document.createElementNS(ns, 'circle');
          circle.setAttribute('cx', x.toFixed(1));
          circle.setAttribute('cy', y.toFixed(1));
          circle.setAttribute('r', (Math.random() * 2.5 + 6).toFixed(1));
          circle.setAttribute('fill', color);
          circle.setAttribute('stroke', 'rgba(255,255,255,0.75)');
          circle.setAttribute('stroke-width', '1.4');
          circle.setAttribute('class', 'custom-ornament');
          ornamentsLayer.appendChild(circle);

          ornamentCount++;
          ornamentCountEl.textContent = ornamentCount;
          spawnBurst(e.clientX, e.clientY, 12, [color, '#ffffff', '#fde047']);
        });
      }

      treeTabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
          renderTree(tab.dataset.tree);
        });
      });

      var btnLightGentle = document.getElementById('btn-light-gentle');
      var btnLightSparkle = document.getElementById('btn-light-sparkle');
      var btnLightToggle = document.getElementById('btn-light-toggle');
      var btnClearOrnaments = document.getElementById('btn-clear-ornaments');

      function setLightMode(mode) {
        treeStage.classList.remove('lights-gentle', 'lights-sparkle', 'lights-off');
        treeStage.classList.add(mode);
      }

      btnLightGentle.addEventListener('click', function () {
        setLightMode('lights-gentle');
        showToast('Chế độ đèn: Nhấp nháy dịu ✨');
      });
      btnLightSparkle.addEventListener('click', function () {
        setLightMode('lights-sparkle');
        showToast('Chế độ đèn: Lung linh rực rỡ 🌟');
      });
      btnLightToggle.addEventListener('click', function () {
        if (treeStage.classList.contains('lights-off')) {
          setLightMode('lights-gentle');
          showToast('Đã bật đèn cây thông 💡');
        } else {
          setLightMode('lights-off');
          showToast('Đã tắt đèn cây thông');
        }
      });
      btnClearOrnaments.addEventListener('click', function () {
        var layer = document.getElementById('ornaments-layer');
        if (layer) layer.innerHTML = '';
        ornamentCount = 0;
        ornamentCountEl.textContent = '0';
        showToast('Đã làm mới quả châu trên cây 🎄');
      });

      /* ----------------------------------------------------------
         GIFT BOXES & RANDOM WISH GENERATOR
         ---------------------------------------------------------- */
      var giftsGrid = document.getElementById('gifts-grid');
      var giftModal = document.getElementById('gift-modal');
      var modalTitle = document.getElementById('modal-title');
      var modalBody = document.getElementById('modal-body');
      var btnModalClose = document.getElementById('btn-modal-close');
      var btnModalCopy = document.getElementById('btn-modal-copy');

      var GIFT_STYLES = [
        { bg: 'from-rose-500/80 to-red-700/80', ribbon: 'bg-amber-300' },
        { bg: 'from-sky-500/80 to-indigo-700/80', ribbon: 'bg-sky-200' },
        { bg: 'from-emerald-500/80 to-teal-700/80', ribbon: 'bg-amber-200' },
        { bg: 'from-amber-500/80 to-orange-700/80', ribbon: 'bg-white/90' },
        { bg: 'from-purple-500/80 to-fuchsia-800/80', ribbon: 'bg-amber-200' },
        { bg: 'from-cyan-500/80 to-blue-700/80', ribbon: 'bg-yellow-200' },
      ];

      function renderGifts() {
        var gifts = MOOD_CONTENT[currentMood].gifts;
        giftsGrid.innerHTML = '';

        gifts.forEach(function (gift, idx) {
          var style = GIFT_STYLES[idx % GIFT_STYLES.length];
          var card = document.createElement('div');
          card.className = 'gift-box glass-card rounded-3xl p-5 flex flex-col items-center justify-center text-center';
          card.innerHTML =
            '<div class="relative w-20 h-20 mb-3 flex flex-col items-center justify-end">' +
            '<div class="gift-lid w-[88px] h-5 rounded-lg bg-gradient-to-r ' + style.bg + ' border border-white/25 relative z-10 flex items-center justify-center shadow-md">' +
            '<div class="w-3.5 h-full ' + style.ribbon + '"></div>' +
            '<span class="absolute -top-3.5 text-lg">🎀</span>' +
            '</div>' +
            '<div class="w-20 h-14 rounded-b-xl bg-gradient-to-b ' + style.bg + ' border-x border-b border-white/20 relative flex items-center justify-center shadow-lg">' +
            '<div class="w-3.5 h-full ' + style.ribbon + '"></div>' +
            '</div>' +
            '</div>' +
            '<div class="text-xs sm:text-sm font-semibold text-white">Hộp quà #' + (idx + 1) + '</div>' +
            '<div class="text-[11px] text-white/60 mt-0.5">Chạm để mở ✨</div>';

          card.addEventListener('click', function (e) {
            card.classList.add('opened');
            spawnBurst(e.clientX, e.clientY, 22);
            modalTitle.textContent = gift.title;
            modalBody.textContent = gift.text;
            giftModal.classList.remove('hidden');
            giftModal.classList.add('flex');
          });

          giftsGrid.appendChild(card);
        });
      }

      btnModalClose.addEventListener('click', function () {
        giftModal.classList.add('hidden');
        giftModal.classList.remove('flex');
      });
      giftModal.addEventListener('click', function (e) {
        if (e.target === giftModal) {
          giftModal.classList.add('hidden');
          giftModal.classList.remove('flex');
        }
      });
      btnModalCopy.addEventListener('click', function () {
        copyTextFallback(modalBody.textContent);
      });

      var btnRandomWish = document.getElementById('btn-random-wish');
      var randomWishBox = document.getElementById('random-wish-box');
      var randomWishText = document.getElementById('random-wish-text');
      var btnCopyWish = document.getElementById('btn-copy-wish');

      btnRandomWish.addEventListener('click', function (e) {
        var list = MOOD_CONTENT[currentMood].gifts;
        var picked = list[Math.floor(Math.random() * list.length)];
        randomWishText.textContent = '"' + picked.text + '"';
        randomWishBox.classList.remove('hidden');
        spawnBurst(e.clientX, e.clientY, 20);
      });

      btnCopyWish.addEventListener('click', function () {
        copyTextFallback(randomWishText.textContent);
      });
      var wishForm = document.getElementById('wish-form');
      var wishNameInput = document.getElementById('wish-name');
      var wishContentInput = document.getElementById('wish-content');
      var btnSubmitWish = document.getElementById('btn-submit-wish');
      var wishWall = document.getElementById('wish-wall');
      var wishCountLabel = document.getElementById('wish-count-label');
      var colorDots = document.querySelectorAll('.color-dot');
      var wallFilterBtns = document.querySelectorAll('.wall-filter-btn');
      var btnWishMoodAlone = document.getElementById('wish-mood-alone');
      var btnWishMoodWarm = document.getElementById('wish-mood-warm');

      var selectedColor = '#fbbf24';
      var selectedWishMood = 'alone';
      var currentWallFilter = 'all';

      var DEFAULT_WISHES = [
        {
          id: 'Dev',
          name: 'HNDat',
          text: 'Chúc mọi người một mùa Giáng Sinh 2026 thật ấm áp và hạnh phúc! 🎄✨',
          mood: 'DEV',
          color: '#fbbf24',
          likes: 0,
          createdAt: Date.now() - 3600000,
          isLocalOnly: true,
        },
      ];

      var localWishes = readLocalJSON(LOCAL_WISHES_KEY, DEFAULT_WISHES);
      var cloudWishes = [];
      var likedIds = new Set(readLocalJSON(LOCAL_LIKED_KEY, []));

      function setWishFormMood(mood) {
        selectedWishMood = mood;
        if (mood === 'alone') {
          btnWishMoodAlone.className =
            'wish-mood-btn py-2 px-3 rounded-xl text-xs font-semibold border bg-sky-400/25 border-sky-300/60 text-sky-100 transition-all';
          btnWishMoodWarm.className =
            'wish-mood-btn py-2 px-3 rounded-xl text-xs font-medium border bg-white/5 border-white/15 text-white/70 hover:bg-white/10 transition-all';
        } else {
          btnWishMoodWarm.className =
            'wish-mood-btn py-2 px-3 rounded-xl text-xs font-semibold border bg-amber-400/25 border-amber-300/60 text-amber-100 transition-all';
          btnWishMoodAlone.className =
            'wish-mood-btn py-2 px-3 rounded-xl text-xs font-medium border bg-white/5 border-white/15 text-white/70 hover:bg-white/10 transition-all';
        }
      }

      btnWishMoodAlone.addEventListener('click', function () {
        setWishFormMood('alone');
      });
      btnWishMoodWarm.addEventListener('click', function () {
        setWishFormMood('warm');
      });

      colorDots.forEach(function (dot) {
        dot.addEventListener('click', function () {
          selectedColor = dot.dataset.color;
          colorDots.forEach(function (d) {
            d.classList.remove('ring-2', 'ring-white', 'scale-110');
            d.classList.add('opacity-75');
          });
          dot.classList.add('ring-2', 'ring-white', 'scale-110');
          dot.classList.remove('opacity-75');
        });
      });

      wallFilterBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          currentWallFilter = btn.dataset.filter;
          wallFilterBtns.forEach(function (b) {
            b.className =
              'wall-filter-btn px-3.5 py-1.5 rounded-full text-xs font-medium bg-white/5 text-white/70 border border-white/15 hover:bg-white/15 transition-all';
          });
          btn.className =
            'wall-filter-btn px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/20 text-white border border-white/30 transition-all';
          renderWishWall();
        });
      });

      function formatTimeAgo(ts) {
        if (!ts) return 'Mùa đông 2026';
        var diffSec = Math.floor((Date.now() - ts) / 1000);
        if (diffSec < 60) return 'Vừa xong';
        if (diffSec < 3600) return Math.floor(diffSec / 60) + ' phút trước';
        if (diffSec < 86400) return Math.floor(diffSec / 3600) + ' giờ trước';
        return new Date(ts).toLocaleDateString('vi-VN');
      }

      function escapeHTML(str) {
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function handleLikeWish(wish) {
        if (likedIds.has(wish.id)) {
          showToast('Bạn đã thả tim lời chúc này rồi ❤️');
          return;
        }
        likedIds.add(wish.id);
        writeLocalJSON(LOCAL_LIKED_KEY, Array.from(likedIds));

        if (cloudReady && !wish.isLocalOnly && db && currentUser && firestoreFns) {
          try {
            var wishRef = firestoreFns.doc(db, 'artifacts', appId, 'public', 'data', 'wishes', wish.id);
            firestoreFns.updateDoc(wishRef, { likes: firestoreFns.increment(1) }).catch(function () {});
          } catch (err) {
            // Fallback below
          }
        } else {
          wish.likes = (wish.likes || 0) + 1;
          writeLocalJSON(LOCAL_WISHES_KEY, localWishes);
          renderWishWall();
        }
      }

      function renderWishWall() {
        var source = cloudReady && cloudWishes.length > 0 ? cloudWishes : localWishes;
        var filtered = source
          .filter(function (w) {
            return currentWallFilter === 'all' || w.mood === currentWallFilter;
          })
          .sort(function (a, b) {
            return (b.createdAt || 0) - (a.createdAt || 0);
          });

        wishCountLabel.textContent = filtered.length + ' điều ước';
        wishWall.innerHTML = '';

        if (filtered.length === 0) {
          wishWall.innerHTML =
            '<div class="col-span-full glass-card rounded-3xl p-8 text-center text-sm text-white/65">' +
            'Chưa có điều ước nào trong mục này. Hãy là người đầu tiên gửi lời chúc nhé ✨' +
            '</div>';
          return;
        }

        filtered.forEach(function (w) {
          var isWarm = w.mood === 'warm';
          var badgeHtml = isWarm
            ? '<span class="px-2 py-0.5 rounded-full text-[10px] bg-amber-400/20 text-amber-200 border border-amber-300/30">🔥 Ấm rồi</span>'
            : '<span class="px-2 py-0.5 rounded-full text-[10px] bg-sky-400/20 text-sky-200 border border-sky-300/30">❄️ Một mình</span>';
          var liked = likedIds.has(w.id);

          var card = document.createElement('div');
          card.className = 'glass-card rounded-3xl p-5 flex flex-col justify-between';
          card.innerHTML =
            '<div>' +
            '<div class="flex items-center justify-between gap-2 mb-2.5">' +
            '<div class="flex items-center gap-2 min-w-0">' +
            '<span class="w-3.5 h-3.5 rounded-full shrink-0 shadow-[0_0_10px_currentColor]" style="background:' + (w.color || '#fbbf24') + '; color:' + (w.color || '#fbbf24') + '"></span>' +
            '<span class="font-semibold text-sm text-white truncate">' + escapeHTML(w.name || 'Ẩn danh') + '</span>' +
            '</div>' +
            badgeHtml +
            '</div>' +
            '<p class="text-xs sm:text-sm text-white/85 leading-relaxed break-words">' + escapeHTML(w.text) + '</p>' +
            '</div>' +
            '<div class="mt-4 pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px] text-white/50">' +
            '<span>' + formatTimeAgo(w.createdAt) + '</span>' +
            '<button type="button" class="like-btn inline-flex items-center gap-1 px-2.5 py-1 rounded-full transition-all ' +
            (liked
              ? 'bg-rose-500/25 text-rose-200 border border-rose-400/40'
              : 'bg-white/5 hover:bg-rose-500/20 text-white/75 hover:text-rose-200 border border-white/10') +
            '">' +
            '<span>' + (liked ? '❤️' : '🤍') + '</span>' +
            '<span>' + (w.likes || 0) + '</span>' +
            '</button>' +
            '</div>';

          card.querySelector('.like-btn').addEventListener('click', function () {
            handleLikeWish(w);
          });
          wishWall.appendChild(card);
        });
      }

      wishForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = wishNameInput.value.trim() || 'Ẩn danh';
        var text = wishContentInput.value.trim();
        if (!text) return;

        btnSubmitWish.disabled = true;
        btnSubmitWish.textContent = 'Đang treo điều ước... ✨';

        var newWish = {
          name: name,
          text: text,
          mood: selectedWishMood,
          color: selectedColor,
          likes: 0,
          createdAt: Date.now(),
        };

        // Always save locally immediately so UI updates at 0ms latency
        var localEntry = Object.assign({ id: 'local-' + Date.now(), isLocalOnly: true }, newWish);
        localWishes.unshift(localEntry);
        writeLocalJSON(LOCAL_WISHES_KEY, localWishes.slice(0, 60));

        if (cloudReady && db && currentUser && firestoreFns) {
          try {
            var wishesCol = firestoreFns.collection(db, 'artifacts', appId, 'public', 'data', 'wishes');
            firestoreFns.addDoc(wishesCol, newWish).catch(function () {});
          } catch (err) {
            // Local fallback already succeeded
          }
        }

        renderWishWall();
        wishNameInput.value = '';
        wishContentInput.value = '';
        btnSubmitWish.disabled = false;
        btnSubmitWish.textContent = 'Treo điều ước lên tường ✨';
        showToast('Đã lưu và treo điều ước của bạn lên tường ✨');
      });

      /* ----------------------------------------------------------
         OPTIONAL NON-BLOCKING FIREBASE CLOUD SYNC
         ---------------------------------------------------------- */
      async function initFirebaseSafely() {
        try {
          if (typeof __firebase_config === 'undefined' || !__firebase_config) return;

          var appMod = await import('https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js');
          var authMod = await import('https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js');
          var fsMod = await import('https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js');

          var firebaseConfig = JSON.parse(__firebase_config);
          var app = appMod.initializeApp(firebaseConfig);
          auth = authMod.getAuth(app);
          db = fsMod.getFirestore(app);
          firestoreFns = fsMod;

          if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
            var cred = await authMod.signInWithCustomToken(auth, __initial_auth_token);
            currentUser = cred.user;
          } else {
            var anonCred = await authMod.signInAnonymously(auth);
            currentUser = anonCred.user;
          }

          if (!currentUser) return;
          cloudReady = true;

          // Sync current user mood to cloud
          saveMoodVote(currentMood);

          // Listen to real-time community wishes
          var wishesCol = fsMod.collection(db, 'artifacts', appId, 'public', 'data', 'wishes');
          fsMod.onSnapshot(
            wishesCol,
            function (snapshot) {
              var docs = snapshot.docs.map(function (d) {
                return Object.assign({ id: d.id }, d.data());
              });
              if (docs.length > 0) {
                cloudWishes = docs;
                renderWishWall();
              }
            },
            function () {
              // Keep local wishes seamlessly on error
            }
          );

          // Listen to real-time mood stats
          var votesCol = fsMod.collection(db, 'artifacts', appId, 'public', 'data', 'mood_votes');
          fsMod.onSnapshot(
            votesCol,
            function (snapshot) {
              var aloneCount = baseLocalVotes.alone;
              var warmCount = baseLocalVotes.warm;
              snapshot.docs.forEach(function (d) {
                var data = d.data();
                if (data.mood === 'warm') warmCount++;
                else if (data.mood === 'alone') aloneCount++;
              });
              statAloneEl.textContent = aloneCount;
              statWarmEl.textContent = warmCount;
            },
            function () {
              // Keep local stats seamlessly on error
            }
          );
        } catch (err) {
          // Network or sandbox blocked Firebase CDN -> gracefully continue in local mode
          cloudReady = false;
        }
      }

      /* ----------------------------------------------------------
         FLOATING MUSIC PLAYER (YOUTUBE + WEB AUDIO LO-FI)
         ---------------------------------------------------------- */
      var btnTogglePlayer = document.getElementById('btn-toggle-player');
      var quickMusicBtn = document.getElementById('quick-music-btn');
      var playerBody = document.getElementById('player-body');
      var vinylDisc = document.getElementById('vinyl-disc');
      var eqBars = document.getElementById('eq-bars');

      var tabYoutube = document.getElementById('tab-youtube');
      var tabLofi = document.getElementById('tab-lofi');
      var panelYoutube = document.getElementById('panel-youtube');
      var panelLofi = document.getElementById('panel-lofi');
      var btnLofiPlay = document.getElementById('btn-lofi-play');

      var playerExpanded = false;
      function togglePlayer(forceOpen) {
        playerExpanded = forceOpen ? true : !playerExpanded;
        playerBody.classList.toggle('hidden', !playerExpanded);
        btnTogglePlayer.textContent = playerExpanded ? '▼' : '▲';
      }

      btnTogglePlayer.addEventListener('click', function () {
        togglePlayer();
      });
      quickMusicBtn.addEventListener('click', function () {
        togglePlayer(true);
      });

      tabYoutube.addEventListener('click', function () {
        tabYoutube.className = 'py-1.5 rounded-lg font-medium bg-white/20 text-white transition-all';
        tabLofi.className = 'py-1.5 rounded-lg font-medium text-white/70 hover:text-white transition-all';
        panelYoutube.classList.remove('hidden');
        panelLofi.classList.add('hidden');
        stopLofi();
      });

      tabLofi.addEventListener('click', function () {
        tabLofi.className = 'py-1.5 rounded-lg font-medium bg-white/20 text-white transition-all';
        tabYoutube.className = 'py-1.5 rounded-lg font-medium text-white/70 hover:text-white transition-all';
        panelLofi.classList.remove('hidden');
        panelYoutube.classList.add('hidden');
      });

      var audioCtx = null;
      var lofiPlaying = false;
      var lofiTimer = null;
      var chordStep = 0;

      var CHORDS = [
        [349.23, 440.0, 523.25, 659.25],
        [329.63, 392.0, 493.88, 587.33],
        [293.66, 349.23, 440.0, 523.25],
        [261.63, 329.63, 392.0, 493.88],
      ];

      function playWinterChord(notes) {
        if (!audioCtx) return;
        var now = audioCtx.currentTime;
        notes.forEach(function (freq, idx) {
          var osc = audioCtx.createOscillator();
          var gain = audioCtx.createGain();
          osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(freq, now + idx * 0.14);

          gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
          gain.gain.exponentialRampToValueAtTime(0.055, now + idx * 0.14 + 0.08);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 2.4);

          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now + idx * 0.14);
          osc.stop(now + idx * 0.14 + 2.5);
        });
      }

      function startLofi() {
        var AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!audioCtx) audioCtx = new AudioContextClass();
        if (audioCtx.state === 'suspended') audioCtx.resume();

        lofiPlaying = true;
        btnLofiPlay.textContent = '⏸ Tạm dừng giai điệu';
        vinylDisc.classList.remove('vinyl-paused');
        eqBars.classList.remove('eq-paused');

        playWinterChord(CHORDS[chordStep % CHORDS.length]);
        chordStep++;
        lofiTimer = setInterval(function () {
          playWinterChord(CHORDS[chordStep % CHORDS.length]);
          chordStep++;
        }, 2600);
      }

      function stopLofi() {
        lofiPlaying = false;
        clearInterval(lofiTimer);
        btnLofiPlay.textContent = '▶ Phát giai điệu mùa đông';
        vinylDisc.classList.add('vinyl-paused');
        eqBars.classList.add('eq-paused');
      }

      btnLofiPlay.addEventListener('click', function () {
        if (lofiPlaying) stopLofi();
        else startLofi();
      });

      /* ----------------------------------------------------------
         SCROLL REVEAL & IMMEDIATE BOOTSTRAP
         ---------------------------------------------------------- */
      var revealEls = document.querySelectorAll('.reveal');
      if ('IntersectionObserver' in window) {
        var observer = new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) {
                entry.target.classList.add('visible');
              }
            });
          },
          { threshold: 0.1 }
        );
        revealEls.forEach(function (el) {
          observer.observe(el);
        });
      } else {
        revealEls.forEach(function (el) {
          el.classList.add('visible');
        });
      }

      // Initialize UI immediately without waiting for external resources
      applyMood(currentMood, false);
      updateLocalMoodStats();
      renderTree('classic');
      renderWishWall();
      animateCanvas();
      initFirebaseSafely();
    })();
    const DB_URL = "[https://chrimast-a14c4-default-rtdb.asia-southeast1.firebasedatabase.app](https://chrimast-a14c4-default-rtdb.asia-southeast1.firebasedatabase.app)";