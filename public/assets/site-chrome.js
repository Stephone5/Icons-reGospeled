/* Icons reGospeled shared site chrome.
   Single source of truth for the header, navigation menu, and footer.
   Astro imports the renderers at build time. Concordance and the Book Finder
   load this same file and mount into empty placeholders. */
(function (root) {
  var NAV_LINKS = [
    { href: '/about/', label: 'About' },
    { href: '/community/', label: 'Community' },
    { href: '/reading-finder/', label: 'Book Finder' },
    { href: '/concordance/', label: 'Concordance' },
    { href: '/podcast/', label: 'Content' },
    { href: '/shop/', label: 'Shop' },
    { href: '/give/', label: 'Give', give: true }
  ];

  var SIGNUP = 'https://docs.google.com/forms/d/e/1FAIpQLScLRBeb4NVw-oTnjtqElqrNgsAF6MEsqCmp_U3X_hRkYatwVw/formResponse';

  function normalizePath(pathname) {
    var path = String(pathname || '/');
    if (path.length > 1 && path.charAt(path.length - 1) !== '/') path += '/';
    return path;
  }

  function isActive(pathname, href) {
    var path = normalizePath(pathname);
    var target = normalizePath(href);
    return path === target;
  }

  function renderSiteHeader(opts) {
    opts = opts || {};
    var pathname = opts.pathname || '/';
    var idAttr = opts.id ? ' id="' + opts.id + '"' : '';
    var links = NAV_LINKS.map(function (link) {
      var current = isActive(pathname, link.href) ? ' aria-current="page"' : '';
      var cls = link.give ? ' class="give"' : '';
      return '<a' + cls + ' href="' + link.href + '"' + current + '>' + link.label + '</a>';
    }).join('');
    return (
      '<header class="site-header"' + idAttr + '>' +
        '<div class="wrap">' +
          '<a class="brand" href="/" aria-label="Icons reGospeled, home">' +
            '<img class="brand-logo" src="/assets/logo.png" alt="Icons reGospeled" width="1755" height="747">' +
          '</a>' +
          '<button class="nav-toggle" type="button" aria-label="Menu" aria-expanded="false" aria-controls="site-nav">' +
            '<span></span><span></span><span></span>' +
          '</button>' +
          '<nav class="nav" id="site-nav" aria-label="Primary">' + links + '</nav>' +
        '</div>' +
      '</header>'
    );
  }

  function renderSiteFooter() {
    return (
      '<footer class="site-footer">' +
        '<div class="wrap">' +
          '<div class="footer-grid">' +
            '<div class="col-brand">' +
              '<a class="brand-word" href="/"><img class="brand-logo" src="/assets/logo-white.png" alt="Icons reGospeled"></a>' +
              '<p class="footer-tagline">A gospel that heals, honest theology, psychology, and real community.</p>' +
              '<p class="footer-contact">' +
                '<a href="mailto:jdkrider@iconsrg.org">jdkrider@iconsrg.org</a>' +
                '<a href="tel:+18144097516">(814) 409-7516</a>' +
              '</p>' +
            '</div>' +
            '<div class="col-legal">' +
              '<p class="footer-legal">A registered 501(c)(3)<br>Pennsylvania nonprofit.<br>EIN 33-4764857<br>926 Stratford Court<br>State College, PA</p>' +
            '</div>' +
            '<div class="col-signup">' +
              '<div class="footer-signup-copyblock">' +
                '<h4>Stay in touch</h4>' +
                '<p class="footer-signup-copy">Your next book, occasional letters, and no noise. Unsubscribe anytime.</p>' +
              '</div>' +
              '<form class="signup" data-source="Footer signup" novalidate>' +
                '<input type="text" name="name" placeholder="Your name" aria-label="Your name" autocomplete="name" required>' +
                '<input type="email" name="email" placeholder="you@email.com" aria-label="Your email" autocomplete="email" required>' +
                '<button class="btn btn-gold" type="submit">Subscribe</button>' +
              '</form>' +
              '<p class="form-msg"></p>' +
            '</div>' +
          '</div>' +
          '<details class="footer-mission">' +
            '<summary>Mission Statement</summary>' +
            '<p>Icons reGospeled supports the spiritual and emotional well-being of individuals and communities by providing faith-based programming, including table fellowship gatherings, dialogue groups rooted in Christian teachings, outreach initiatives, and awareness practices.</p>' +
          '</details>' +
          '<div class="footer-bottom">' +
            '<span>© Icons reGospeled. Grace = peace.</span>' +
            '<a href="/contact/">Contact</a>' +
          '</div>' +
        '</div>' +
      '</footer>'
    );
  }

  function replaceMount(node, html) {
    var wrap = document.createElement('div');
    wrap.innerHTML = html;
    var next = wrap.firstElementChild;
    if (next) node.replaceWith(next);
  }

  function mountSiteChrome() {
    if (typeof document === 'undefined') return;
    var pathname = (root.location && root.location.pathname) || '/';
    document.querySelectorAll('[data-site-header]').forEach(function (node) {
      replaceMount(node, renderSiteHeader({
        pathname: pathname,
        id: node.getAttribute('data-header-id') || ''
      }));
    });
    document.querySelectorAll('[data-site-footer]').forEach(function (node) {
      replaceMount(node, renderSiteFooter());
    });
  }

  function emailOk(value) {
    return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value);
  }

  function bindNav() {
    var btn = document.querySelector('.nav-toggle');
    var nav = document.getElementById('site-nav');
    if (!btn || !nav || btn.getAttribute('data-chrome-bound') === '1') return;
    btn.setAttribute('data-chrome-bound', '1');
    var setNav = function (open) {
      document.body.classList.toggle('nav-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
    };
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      setNav(!document.body.classList.contains('nav-open'));
    });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { setNav(false); });
    });
    document.addEventListener('click', function (e) {
      if (!document.body.classList.contains('nav-open')) return;
      if (e.target.closest && (e.target.closest('.nav') || e.target.closest('.nav-toggle'))) return;
      setNav(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setNav(false);
    });
  }

  function bindFooterSignup() {
    document.querySelectorAll('footer.site-footer form.signup').forEach(function (f) {
      if (f.getAttribute('data-chrome-bound') === '1') return;
      f.setAttribute('data-chrome-bound', '1');
      var nameInput = f.querySelector('input[name=name], input[autocomplete=name]');
      var emailInput = f.querySelector('input[type=email]');
      var msg =
        (f.parentNode && f.parentNode.querySelector('.form-msg')) ||
        (function () {
          var m = document.createElement('p');
          m.className = 'form-msg';
          f.parentNode.appendChild(m);
          return m;
        })();
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = ((nameInput && nameInput.value) || '').trim();
        var email = ((emailInput && emailInput.value) || '').trim();
        var nameMissing = !name;
        var emailInvalid = !emailOk(email);
        if (nameMissing || emailInvalid) {
          msg.style.color = '#F3C1B8';
          if (nameMissing && emailInvalid) msg.textContent = 'Please enter your name and a valid email.';
          else if (nameMissing) msg.textContent = 'Please enter your name.';
          else msg.textContent = 'Please enter a valid email.';
          return;
        }
        var source = f.getAttribute('data-source') || 'Footer signup';
        try {
          fetch(SIGNUP, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              'entry.2115050494': name,
              'entry.1140839318': email,
              'entry.164307142': source
            })
          }).catch(function () {});
        } catch (err) {}
        f.reset();
        if (nameInput) nameInput.disabled = true;
        if (emailInput) emailInput.disabled = true;
        msg.style.color = '';
        msg.textContent = "Thank you, you're on the list. Grace = peace.";
      });
    });
  }

  function initSiteChrome() {
    if (typeof document === 'undefined') return;
    mountSiteChrome();
    bindNav();
    bindFooterSignup();
  }

  var api = {
    NAV_LINKS: NAV_LINKS,
    renderSiteHeader: renderSiteHeader,
    renderSiteFooter: renderSiteFooter,
    mountSiteChrome: mountSiteChrome,
    initSiteChrome: initSiteChrome
  };

  root.IrgSiteChrome = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (typeof document !== 'undefined') {
    mountSiteChrome();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initSiteChrome);
    } else {
      initSiteChrome();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
