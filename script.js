(function () {
      var preloader = document.getElementById('preloader');
      var loaderBar = document.getElementById('loader-bar');
      var loaderPercent = document.getElementById('loader-percent');
      var loaderCaption = document.getElementById('loader-caption');
      var captions = [
        'Đang gom tuyết đầu mùa...',
        'Đang thắp sáng cây thông...',
        'Đang gói những lời chúc Giáng Sinh 2026 ✨',
      ];
      var progress = 0;
      var dismissed = false;

      function hidePreloader() {
        if (dismissed || !preloader) return;
        dismissed = true;
        if (loaderBar) loaderBar.style.width = '100%';
        if (loaderPercent) loaderPercent.textContent = '100%';
        if (loaderCaption) loaderCaption.textContent = captions[2];
        setTimeout(function () {
          preloader.classList.add('hidden-loader');
        }, 300);
      }

      var loadInterval = setInterval(function () {
        progress += Math.random() * 14 + 8;
        if (progress >= 100) {
          progress = 100;
          clearInterval(loadInterval);
          hidePreloader();
          return;
        }
        if (loaderBar) loaderBar.style.width = progress + '%';
        if (loaderPercent) loaderPercent.textContent = Math.floor(progress) + '%';
        if (loaderCaption) {
          if (progress < 35) loaderCaption.textContent = captions[0];
          else if (progress < 72) loaderCaption.textContent = captions[1];
          else loaderCaption.textContent = captions[2];
        }
      }, 80);
      setTimeout(function () {
        clearInterval(loadInterval);
        hidePreloader();
      }, 2500);
    })();
    const DB_URL = "[https://chrimast-a14c4-default-rtdb.asia-southeast1.firebasedatabase.app](https://chrimast-a14c4-default-rtdb.asia-southeast1.firebasedatabase.app)";