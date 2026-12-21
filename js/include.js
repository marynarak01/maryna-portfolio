(function () {
  'use strict';

  var page = location.pathname.split('/').pop() || 'index.html';
  var isProject = /^project-/.test(page);

  if (isProject) document.body.classList.add('is-project');

  function loadPartial(url, callback) {
    var placeholder = document.querySelector('[data-include="' + url + '"]');
    if (!placeholder) return;
    fetch(url + '?v=' + Date.now(), { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('Could not load ' + url);
        return r.text();
      })
      .then(function (html) {
        placeholder.innerHTML = html;
        if (callback) callback(placeholder);
      })
      .catch(function (e) { console.warn(e); });
  }

  loadPartial('partials/header.html', function (container) {
    container.querySelectorAll('.nav-links a').forEach(function (a) {
      if (a.getAttribute('href') === page) a.classList.add('active');
    });
    var btn  = container.querySelector('.menu-btn');
    var menu = container.querySelector('#mobileMenu');
    if (btn && menu) {
      var menuScrollPosition = 0;
      var setMenuOpen = function (open) {
        var menuPageWidth = 0;

        if (open) {
          menuScrollPosition = window.scrollY;
          menuPageWidth = document.documentElement.clientWidth;
        }

        menu.classList.toggle('open', open);
        document.body.classList.toggle('mobile-menu-open', open);

        if (open) {
          document.body.style.position = 'fixed';
          document.body.style.top = '-' + menuScrollPosition + 'px';
          document.body.style.width = menuPageWidth + 'px';
        } else {
          document.body.style.position = '';
          document.body.style.top = '';
          document.body.style.width = '';
          window.scrollTo(0, menuScrollPosition);
        }

        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      };

      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', 'mobileMenu');
      btn.addEventListener('click', function () {
        setMenuOpen(!menu.classList.contains('open'));
      });

      menu.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () {
          setMenuOpen(false);
        });
      });

      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') setMenuOpen(false);
      });
    }
  });

  loadPartial('partials/footer.html');

  var upButton = document.createElement('button');
  upButton.type = 'button';
  upButton.className = 'back-to-top';
  upButton.setAttribute('aria-label', 'Back to top');
  upButton.setAttribute('title', 'Back to top');
  upButton.innerHTML = '<span aria-hidden="true">↑</span>';
  document.body.appendChild(upButton);

  var updateUpButton = function () {
    upButton.classList.toggle('visible', window.scrollY > 420);
  };

  upButton.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  window.addEventListener('scroll', updateUpButton, { passive: true });
  updateUpButton();

})();
