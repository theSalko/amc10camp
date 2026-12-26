// Progressively enhance the page without hiding content when JavaScript is unavailable.
(function(){
  if('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          entry.target.classList.add('is-on');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: .15 });
    document.querySelectorAll('.rise').forEach(function(el){ io.observe(el); });
    document.documentElement.classList.add('js-reveal');
  }

  var meter = document.getElementById('heroMeter');
  if(meter) meter.classList.add('is-on');

  // One FAQ open at a time.
  var details = document.querySelectorAll('.faq details');
  details.forEach(function(detail){
    detail.addEventListener('toggle', function(){
      if(detail.open){
        details.forEach(function(other){ if(other !== detail) other.open = false; });
      }
    });
  });
})();

// Early bird includes January 2, 2027. Enrollment closes at the start of January 8 ET.
(function(){
  var deadline = new Date('2027-01-03T00:00:00-05:00').getTime();
  var enrollmentDeadline = new Date('2027-01-08T00:00:00-05:00').getTime();
  var countdowns = document.querySelectorAll('[data-countdown]');
  var checkouts = document.querySelectorAll('[data-checkout]');
  var enrollmentStatus = document.getElementById('enrollment-status');
  var openStatus = enrollmentStatus && enrollmentStatus.textContent.trim();
  var lastPhase;
  var timer;

  function pad(n){ return String(n).padStart(2, '0'); }

  function applyPhase(phase){
    var early = phase === 'early';
    var closed = phase === 'closed';
    document.querySelectorAll('[data-cd-nums]').forEach(function(el){ el.hidden = !early; });
    document.querySelectorAll('[data-cd-label]').forEach(function(el){
      el.textContent = early ? 'Early bird ends in' : 'Early bird pricing has ended';
    });
    if(!early){
      document.querySelectorAll('[data-regular]').forEach(function(el){
        el.innerHTML = el.getAttribute('data-regular');
      });
    }

    var missingCheckout = false;
    checkouts.forEach(function(el){
      var href = (el.getAttribute(early ? 'data-early-href' : 'data-regular-href') || '').trim();
      var validHref = false;
      try {
        var protocol = new URL(href).protocol;
        validHref = protocol === 'https:' || protocol === 'http:';
      } catch(error) {}
      if(!closed && validHref){
        el.setAttribute('href', href);
        el.removeAttribute('aria-disabled');
        el.removeAttribute('aria-describedby');
      } else {
        el.removeAttribute('href');
        el.setAttribute('role', 'link');
        el.setAttribute('aria-disabled', 'true');
        el.setAttribute('aria-describedby', closed ? 'enrollment-status' : 'checkout-status');
        if(!closed) missingCheckout = true;
      }
      if(closed) el.textContent = 'Enrollment closed';
    });

    var checkoutStatus = document.getElementById('checkout-status');
    if(checkoutStatus){
      checkoutStatus.hidden = closed || !missingCheckout;
      if(!closed){
        checkoutStatus.textContent = early ? 'January early bird enrollment links are not available yet.' :
          'January standard-price enrollment links are not available yet.';
      }
    }
    if(enrollmentStatus){
      enrollmentStatus.hidden = false;
      enrollmentStatus.textContent = closed ?
        'January enrollment is closed. Purchases closed on January 8 at 12:00 a.m. ET.' :
        (openStatus || 'Enrollment closes January 8 at 12:00 a.m. ET.');
    }
    document.querySelectorAll('[data-enrollment-cta]').forEach(function(el){
      if(closed) el.textContent = 'Enrollment closed';
    });
    document.querySelectorAll('[data-enrollment-copy]').forEach(function(el){
      el.textContent = el.getAttribute(closed ? 'data-enrollment-closed' : 'data-enrollment-open') ||
        (closed ? 'January enrollment is closed.' : 'January enrollment closes January 8 at 12:00 a.m. ET.');
    });
    document.querySelectorAll('[data-enrollment-description]').forEach(function(el){
      var copy = el.getAttribute(closed ? 'data-enrollment-closed' : 'data-enrollment-open');
      if(copy) el.setAttribute('content', copy);
    });
  }

  function tick(){
    var now = Date.now();
    var phase = now >= enrollmentDeadline ? 'closed' : (now >= deadline ? 'standard' : 'early');
    if(phase !== lastPhase){
      applyPhase(phase);
      lastPhase = phase;
    }
    if(phase === 'closed'){
      if(timer) clearInterval(timer);
      return false;
    }
    if(phase !== 'early') return true;
    var diff = deadline - now;
    var seconds = Math.floor(diff / 1000);
    var days = Math.floor(seconds / 86400); seconds -= days * 86400;
    var hours = Math.floor(seconds / 3600); seconds -= hours * 3600;
    var minutes = Math.floor(seconds / 60); seconds -= minutes * 60;
    var values = { d: days, h: hours, m: minutes, s: seconds };
    countdowns.forEach(function(countdown){
      Object.keys(values).forEach(function(key){
        var digit = countdown.querySelector('[data-cd="' + key + '"]');
        if(digit) digit.textContent = pad(values[key]);
      });
    });
    return true;
  }

  // Check again at activation so a focused button cannot bypass a just-passed cutoff.
  function guardCheckout(event){
    tick();
    if(this.getAttribute('aria-disabled') === 'true'){
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }
  checkouts.forEach(function(el){
    el.addEventListener('click', guardCheckout, true);
    el.addEventListener('auxclick', guardCheckout, true);
    el.addEventListener('keydown', function(event){
      if(event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar'){
        guardCheckout.call(this, event);
      }
    }, true);
  });
  document.addEventListener('visibilitychange', function(){
    if(!document.hidden) tick();
  });

  // Price and checkout changes must also work on pages without a countdown widget.
  if(tick()) timer = setInterval(tick, 1000);
})();

// Keep class times visible until the weekly topics are published.
(function(){
  var tabsEl = document.getElementById('sched-tabs');
  var panelEl = document.getElementById('sched-panel');
  if(!tabsEl || !panelEl || !window.fetch) return;

  var trackVar = { alg: '--alg', geo: '--geo', comb: '--comb', nt: '--nt', test: '--ink' };

  function esc(value){
    return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function weekMarkup(week){
    var html = '<div class="sched-head"><h3>' + esc(week.title) + '</h3>' +
      '<span class="sched-date num">' + esc(week.dateNote) + '</span></div>';
    if(week.description) html += '<p class="sched-desc">' + esc(week.description) + '</p>';
    html += '<div class="sched-grid">';
    week.sessions.forEach(function(session, index){
      var color = 'var(' + (trackVar[session.track] || '--ink-3') + ')';
      html += '<div class="sched-card" style="--tc:' + color + '">' +
        '<span class="sched-card__track">Session ' + (index + 1) +
          (session.trackLabel ? ' · ' + esc(session.trackLabel) : '') + '</span>' +
        '<h4>' + esc(session.title) + '</h4>' +
        '<p class="sched-card__when num">' + esc(session.when) + '</p>';
      if(session.description){
        html += '<p class="sched-card__desc">' + esc(session.description) + '</p>';
      }
      if(Array.isArray(session.topics) && session.topics.length){
        html += '<ul class="sched-card__topics">';
        session.topics.forEach(function(topic){
          html += '<li>' + esc(topic) + '</li>';
        });
        html += '</ul>';
      }
      html += '</div>';
    });
    return html + '</div>';
  }

  function validWeek(week){
    return week && typeof week.label === 'string' && typeof week.title === 'string' &&
      typeof week.dateNote === 'string' && Array.isArray(week.sessions) &&
      week.sessions.length === 2 && week.sessions.every(function(session){
        return session && typeof session.title === 'string' && typeof session.when === 'string' &&
          (session.topics === undefined || (Array.isArray(session.topics) &&
            session.topics.every(function(topic){ return typeof topic === 'string'; })));
      });
  }

  fetch('schedule.json?v=january-2027-enrollment')
    .then(function(response){
      if(!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    })
    .then(function(data){
      if(data && data.status === 'TBD') return;
      if(!data || !Array.isArray(data.weeks) || !data.weeks.length || !data.weeks.every(validWeek)){
        throw new Error('Invalid schedule data');
      }
      // Prepare everything before replacing the visible static fallback.
      var markups = data.weeks.map(weekMarkup);
      var selectors = document.createDocumentFragment();
      data.weeks.forEach(function(week, index){
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'sched-tab' + (index === 0 ? ' is-active' : '');
        button.textContent = week.label;
        button.setAttribute('aria-pressed', index === 0 ? 'true' : 'false');
        button.setAttribute('aria-controls', 'sched-panel');
        button.addEventListener('click', function(){
          tabsEl.querySelectorAll('.sched-tab').forEach(function(other){
            var active = other === button;
            other.classList.toggle('is-active', active);
            other.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
          panelEl.innerHTML = markups[index];
        });
        selectors.appendChild(button);
      });
      tabsEl.replaceChildren(selectors);
      panelEl.innerHTML = markups[0];
    })
    .catch(function(error){
      // The dates and times remain readable if the request fails.
      console.warn('Using the on-page January schedule:', error);
    });
})();
