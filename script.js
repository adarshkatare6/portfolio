document.addEventListener('DOMContentLoaded', () => {
  // 1. INITIALIZE LUCIDE ICONS
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  // 2. THEME TOGGLER
  const themeBtn = document.getElementById('theme-btn');

  // The saved theme is applied by the inline script in <head> (before first paint);
  // here we only need to sync the toggle icon with it.
  const currentTheme = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  updateThemeIcon(currentTheme);

  themeBtn.addEventListener('click', () => {
    const activeTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = activeTheme === 'dark' ? 'light' : 'dark';

    document.documentElement.setAttribute('data-theme', newTheme);
    try {
      localStorage.setItem('portfolio-theme', newTheme);
    } catch (e) { /* storage unavailable (e.g. private mode): theme just won't persist */ }
    updateThemeIcon(newTheme);
  });

  function updateThemeIcon(theme) {
    // Lucide replaces each <i data-lucide> with a brand-new <svg>, so a reference to the
    // icon element goes stale after the first render. Rebuild the icon inside the button.
    themeBtn.innerHTML = `<i data-lucide="${theme === 'light' ? 'moon' : 'sun'}" id="theme-icon"></i>`;
    if (typeof lucide !== 'undefined') {
      lucide.createIcons({ root: themeBtn });
    }
  }

  // 3. SMOOTH ANCHOR LINK NAVIGATION
  // Handled natively by CSS (html { scroll-behavior: smooth; scroll-padding-top: 100px; }).
  // The old JS handler called preventDefault(), so the URL hash never updated and keyboard
  // focus stayed in the navbar (the next Tab jumped the page back up to the hero).

  // 4. SCROLLSPY (NAVBAR ACTIVE LINK HIGHLIGHT)
  const navItems = document.querySelectorAll('.nav-item');
  // Only track sections that have a navbar link. A section without one (e.g. #profiles)
  // keeps the previous link highlighted instead of leaving none active.
  const spySections = Array.from(navItems)
    .map(item => {
      const anchor = item.querySelector('a');
      const href = anchor ? anchor.getAttribute('href') : '';
      return href && href.startsWith('#') ? document.querySelector(href) : null;
    })
    .filter(Boolean);

  function updateActiveNavItem() {
    if (!spySections.length) return;
    const scrollPosition = window.scrollY + 150; // offset for triggers
    const atPageBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;

    let current = spySections[0];
    spySections.forEach(section => {
      if (atPageBottom) {
        // On tall screens the last section can never reach the trigger line
        if (section.offsetTop > current.offsetTop) current = section;
      } else if (section.offsetTop <= scrollPosition && section.offsetTop >= current.offsetTop) {
        current = section;
      }
    });

    navItems.forEach(item => {
      const itemAnchor = item.querySelector('a');
      item.classList.toggle('active', !!itemAnchor && itemAnchor.getAttribute('href') === `#${current.id}`);
    });
  }

  window.addEventListener('scroll', updateActiveNavItem, { passive: true });
  window.addEventListener('resize', updateActiveNavItem);
  updateActiveNavItem(); // correct highlight when the page loads already scrolled (refresh / #hash)

  // 5. HERO STATS COUNTER ANIMATION
  const statNumbers = document.querySelectorAll('.stat-number');
  const statsContainer = document.getElementById('stats-container');
  let countersAnimated = false;

  function runStatsCounters() {
    if (countersAnimated) return;

    statNumbers.forEach(stat => {
      const targetStr = stat.getAttribute('data-target');
      if (!targetStr) return; // skip items like 'IIIT Bhopal' that have no numeric target

      const target = parseInt(targetStr);
      let count = 0;
      const duration = 1500; // 1.5s animation
      const stepTime = Math.max(Math.floor(duration / target), 30);

      const timer = setInterval(() => {
        count++;
        stat.textContent = count + '+';
        if (count >= target) {
          stat.textContent = target + '+';
          clearInterval(timer);
        }
      }, stepTime);
    });

    countersAnimated = true;
  }

  // Use IntersectionObserver to animate stats when in viewport
  const statsObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        runStatsCounters();
        statsObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  if (statsContainer) {
    statsObserver.observe(statsContainer);
  } else {
    runStatsCounters(); // fallback if element not found
  }

  // 6. SCROLL REVEAL FOR TIMELINE ENTRIES
  const timelineItems = document.querySelectorAll('.timeline-item');

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        // Optionally unobserve if we only want entrance animations once
        // revealObserver.unobserve(entry.target);
      } else {
        // Remove revealed class if scrolled out, allowing nodes to un-glow
        entry.target.classList.remove('revealed');
      }
    });
  }, {
    threshold: 0.2,
    rootMargin: '0px 0px -100px 0px' // offset so it triggers slightly before midpoint
  });

  timelineItems.forEach(item => {
    revealObserver.observe(item);
  });

  // 7. WATER WAVE TIMELINE SVG SCROLL FILL
  const wavePathBg = document.getElementById('timeline-path-bg');
  const wavePathActive = document.getElementById('timeline-path-active');
  const timelineWrapper = document.querySelector('.timeline-wrapper');

  if (wavePathActive && timelineWrapper) {
    const pathLength = wavePathActive.getTotalLength();

    // Set dasharray and dashoffset to make path drawable
    wavePathActive.style.strokeDasharray = `${pathLength} ${pathLength}`;
    wavePathActive.style.strokeDashoffset = pathLength;

    function animateWaveLine() {
      const rect = timelineWrapper.getBoundingClientRect();
      const windowHeight = window.innerHeight;

      // Calculate scroll progress relative to the timeline wrapper bounds
      // Starts filling when the top of the wrapper meets the vertical middle of the screen
      // Finishes when the bottom of the wrapper meets the vertical middle of the screen
      const triggerStart = windowHeight / 2;
      const totalScrollableHeight = rect.height;
      const scrolledPastStart = triggerStart - rect.top;

      let percentage = scrolledPastStart / totalScrollableHeight;
      percentage = Math.min(Math.max(percentage, 0), 1);

      // Update SVG path offset
      const drawLength = pathLength * (1 - percentage);
      wavePathActive.style.strokeDashoffset = drawLength;
    }

    window.addEventListener('scroll', animateWaveLine);
    window.addEventListener('resize', () => {
      // Re-fetch path length on resize to prevent scaling bugs
      const newPathLength = wavePathActive.getTotalLength();
      wavePathActive.style.strokeDasharray = `${newPathLength} ${newPathLength}`;
      animateWaveLine();
    });

    // Initial run
    animateWaveLine();
  }

  // 8. CONTACT FORM SUBMISSION
  // While the form still points at the Formspree placeholder, the message used to be thrown
  // away. Instead, open the visitor's email client with the message pre-filled.
  // Once a real Formspree endpoint is set in the form's action, the form submits normally.
  const contactForm = document.getElementById('contact-form-element');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      const formAction = contactForm.getAttribute('action') || '';
      if (!formAction.includes('placeholder')) return;

      e.preventDefault();
      const mailLink = document.querySelector('#contact a[href^="mailto:"]');
      const recipient = mailLink ? mailLink.getAttribute('href').replace(/^mailto:/, '') : '';
      const data = new FormData(contactForm);
      const name = String(data.get('name') || '').trim();
      const email = String(data.get('email') || '').trim();
      const message = String(data.get('message') || '').trim();

      const subject = `Portfolio contact from ${name}`;
      const body = `${message}\n\n${name}\n${email}`;
      window.location.href = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }

  // 9. THREE.JS INTERACTIVE NODE BACKGROUND
  function initThreeBg() {
    const canvas = document.getElementById('bg-canvas');
    if (!canvas || typeof THREE === 'undefined') return; // CDN blocked/offline: skip the decoration

    let renderer, scene, camera;
    let particlesGroup;
    let particlePositions, particleVelocities;
    let particlesData = [];
    let positions, colors;
    let pointsGeometry, lineGeometry;
    let pointCloud, linesMesh;

    // Bounds for particle movement (wider screen spread coordinates, dynamically updated on resize)
    const BOUNDS_SCALE = 1.3; // same factor on load and on resize, so the field doesn't spread out after a resize
    let boundsX = window.innerWidth * BOUNDS_SCALE;
    let boundsY = window.innerHeight * BOUNDS_SCALE;
    const boundsZ = 800;

    let boundsXHalf = boundsX / 2;
    let boundsYHalf = boundsY / 2;
    const boundsZHalf = boundsZ / 2;

    // Limits / options
    const isMobile = window.innerWidth < 768;
    const maxParticleCount = isMobile ? 80 : 300;
    let particleCount = maxParticleCount;
    const minDistance = 180; // Larger distance connection threshold for wider spread

    // Animation loop controller
    let animationFrameId = null;
    let isPaused = false;
    // Users who ask for reduced motion get a single static frame instead of a drifting field
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Mouse tracking for parallax
    let mouseX = 0, mouseY = 0;
    let targetCameraX = 0, targetCameraY = 0;

    // Cached colors to avoid garbage collection overhead in render loop
    const colorLight = new THREE.Color('#ff8fa3');
    const colorAccent = new THREE.Color();
    const colorBg = new THREE.Color();

    function updateAccentColor() {
      const computedStyle = getComputedStyle(document.documentElement);

      const colorStr = computedStyle.getPropertyValue('--accent').trim();
      colorAccent.set(colorStr);

      let bgStr = computedStyle.getPropertyValue('--bg-primary').trim();
      if (!bgStr) {
        const isLight = document.documentElement.getAttribute('data-theme') === 'light';
        bgStr = isLight ? '#edf2f4' : '#0a0a0a';
      }
      colorBg.set(bgStr);
    }

    function getLineColorHex() {
      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      return isLight ? colorLight : colorAccent;
    }

    function init() {
      // Camera Setup
      camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 4000);
      camera.position.z = 800;

      // Scene Setup
      scene = new THREE.Scene();

      // Parent group that rotates
      particlesGroup = new THREE.Group();
      scene.add(particlesGroup);

      // Node Material
      updateAccentColor();
      const pMaterial = new THREE.PointsMaterial({
        color: colorAccent,
        size: 5,
        blending: THREE.AdditiveBlending,
        transparent: true,
        sizeAttenuation: true,
        opacity: 0.8
      });

      // Nodes Geometry
      pointsGeometry = new THREE.BufferGeometry();
      particlePositions = new Float32Array(maxParticleCount * 3);
      particleVelocities = [];

      for (let i = 0; i < maxParticleCount; i++) {
        // Random positions scattered in wider dynamic 3D box
        const x = Math.random() * boundsX - boundsXHalf;
        const y = Math.random() * boundsY - boundsYHalf;
        const z = Math.random() * boundsZ - boundsZHalf;

        particlePositions[i * 3] = x;
        particlePositions[i * 3 + 1] = y;
        particlePositions[i * 3 + 2] = z;

        // Velocity drift vector
        particleVelocities.push({
          x: (Math.random() - 0.5) * 0.8,
          y: (Math.random() - 0.5) * 0.8,
          z: (Math.random() - 0.5) * 0.8
        });

        particlesData.push({
          numConnections: 0
        });
      }

      pointsGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3).setUsage(THREE.DynamicDrawUsage));

      // Create PointCloud
      pointCloud = new THREE.Points(pointsGeometry, pMaterial);
      particlesGroup.add(pointCloud);

      // Line Geometry & Material
      lineGeometry = new THREE.BufferGeometry();
      const segments = maxParticleCount * maxParticleCount;
      positions = new Float32Array(segments * 3);
      colors = new Float32Array(segments * 3);

      lineGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
      lineGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3).setUsage(THREE.DynamicDrawUsage));

      const lineMaterial = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        linewidth: 1
      });

      linesMesh = new THREE.LineSegments(lineGeometry, lineMaterial);
      particlesGroup.add(linesMesh);

      // Renderer Setup
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Cap pixel ratio for performance
      renderer.setSize(window.innerWidth, window.innerHeight);

      // Event listeners
      document.addEventListener('mousemove', onMouseMove);
      window.addEventListener('resize', onWindowResize);
      document.addEventListener('visibilitychange', handleVisibilityChange);

      // Custom listener to update colors when theme changes
      const themeBtn = document.getElementById('theme-btn');
      if (themeBtn) {
        themeBtn.addEventListener('click', () => {
          // Wait a tiny bit for variables to toggle in DOM
          setTimeout(updateColors, 50);
        });
      }

      // Initialize correct colors & blending on load
      updateColors();
    }

    function onMouseMove(event) {
      // Normalize mouse coordinates between -1 and 1
      mouseX = (event.clientX / window.innerWidth) * 2 - 1;
      mouseY = -(event.clientY / window.innerHeight) * 2 + 1;

      // targetCamera parallax offset
      targetCameraX = mouseX * 80; // subtly drift camera x/y by ~2 units scaled for perspective
      targetCameraY = mouseY * 80;
    }

    function onWindowResize() {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);

      // Dynamically scale particle limits on screen dimensions change
      boundsX = window.innerWidth * BOUNDS_SCALE;
      boundsY = window.innerHeight * BOUNDS_SCALE;
      boundsXHalf = boundsX / 2;
      boundsYHalf = boundsY / 2;

      if (reduceMotion) render(); // setSize clears the canvas; redraw the static frame
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        isPaused = true;
        cancelAnimationFrame(animationFrameId);
      } else {
        isPaused = false;
        // Cancel the frame requested before the tab was hidden (e.g. page opened in a background
        // tab). Otherwise it fires too and a second render loop runs at double speed.
        cancelAnimationFrame(animationFrameId);
        animate();
      }
    }

    function updateColors() {
      updateAccentColor();
      pointCloud.material.color.copy(colorAccent);

      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      const targetBlending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;

      pointCloud.material.blending = targetBlending;
      linesMesh.material.blending = targetBlending;

      pointCloud.material.needsUpdate = true;
      linesMesh.material.needsUpdate = true;

      if (reduceMotion && renderer) render(); // no loop running: redraw with the new theme colours
    }

    function animate() {
      if (isPaused) return;
      if (reduceMotion) {
        render(); // one static frame, no loop
        return;
      }
      animationFrameId = requestAnimationFrame(animate);
      render();
    }

    function render() {
      // Slow rotation on Group
      particlesGroup.rotation.y += 0.0006;
      particlesGroup.rotation.x += 0.0003;

      // Parallax camera lerp
      camera.position.x += (targetCameraX - camera.position.x) * 0.05;
      camera.position.y += (targetCameraY - camera.position.y) * 0.05;
      camera.lookAt(scene.position);

      let vertexIndex = 0;
      let colorIndex = 0;
      let numConnected = 0;

      for (let i = 0; i < particleCount; i++) {
        particlesData[i].numConnections = 0;
      }

      // Update positions & bounds wrap
      for (let i = 0; i < particleCount; i++) {
        // Update positions
        particlePositions[i * 3] += particleVelocities[i].x;
        particlePositions[i * 3 + 1] += particleVelocities[i].y;
        particlePositions[i * 3 + 2] += particleVelocities[i].z;

        // Wrap boundaries. Clamp to the opposite edge rather than mirroring (x = -x): after the
        // window shrinks, a mirrored particle could still be out of bounds and flip sides every frame.
        for (let axis = 0; axis < 3; axis++) {
          const half = axis === 0 ? boundsXHalf : axis === 1 ? boundsYHalf : boundsZHalf;
          const idx = i * 3 + axis;
          if (particlePositions[idx] > half) {
            particlePositions[idx] = -half;
          } else if (particlePositions[idx] < -half) {
            particlePositions[idx] = half;
          }
        }

        // Check distance to other particles
        for (let j = i + 1; j < particleCount; j++) {
          const dx = particlePositions[i * 3] - particlePositions[j * 3];
          const dy = particlePositions[i * 3 + 1] - particlePositions[j * 3 + 1];
          const dz = particlePositions[i * 3 + 2] - particlePositions[j * 3 + 2];
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

          if (dist < minDistance) {
            particlesData[i].numConnections++;
            particlesData[j].numConnections++;

            // Draw line
            positions[vertexIndex++] = particlePositions[i * 3];
            positions[vertexIndex++] = particlePositions[i * 3 + 1];
            positions[vertexIndex++] = particlePositions[i * 3 + 2];

            positions[vertexIndex++] = particlePositions[j * 3];
            positions[vertexIndex++] = particlePositions[j * 3 + 1];
            positions[vertexIndex++] = particlePositions[j * 3 + 2];

            // Opacity fade based on proximity
            const alpha = 1.0 - (dist / minDistance);
            const activeColor = getLineColorHex();

            colors[colorIndex++] = colorBg.r + (activeColor.r - colorBg.r) * alpha;
            colors[colorIndex++] = colorBg.g + (activeColor.g - colorBg.g) * alpha;
            colors[colorIndex++] = colorBg.b + (activeColor.b - colorBg.b) * alpha;

            colors[colorIndex++] = colorBg.r + (activeColor.r - colorBg.r) * alpha;
            colors[colorIndex++] = colorBg.g + (activeColor.g - colorBg.g) * alpha;
            colors[colorIndex++] = colorBg.b + (activeColor.b - colorBg.b) * alpha;

            numConnected++;
          }
        }
      }

      pointCloud.geometry.attributes.position.needsUpdate = true;
      linesMesh.geometry.attributes.position.needsUpdate = true;
      linesMesh.geometry.attributes.color.needsUpdate = true;
      linesMesh.geometry.setDrawRange(0, numConnected * 2);

      renderer.render(scene, camera);
    }

    try {
      init();
    } catch (err) {
      // No WebGL (disabled hardware acceleration, old GPU, blocked context...). This background is
      // purely decorative, so drop it instead of letting the error stop the rest of the page's JS.
      console.warn('Background animation disabled:', err);
      canvas.style.display = 'none';
      return;
    }
    animate();
  }

  // Initialize Three.js particle canvas
  initThreeBg();

  // 10. PROJECTS CAROUSEL CONTROLLER
  // The cards sit in a native horizontal scroller with CSS scroll-snap (see style.css), so a
  // trackpad two-finger swipe, Shift + mouse wheel, a touch swipe or keyboard focus all scroll
  // it natively, with momentum, and it settles on a card. Mouse click-and-drag is added below.
  function initProjectsCarousel() {
    const track = document.getElementById('projects-track');
    const viewport = track ? track.parentElement : null;
    if (!track || !viewport) return;

    const cards = Array.from(track.children);
    if (cards.length === 0) return;

    // Tap-to-flip for touch screens, which have no hover. Mouse users keep the CSS :hover flip.
    const canHover = window.matchMedia('(hover: hover)');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    function closeFlippedCards() {
      cards.forEach(card => card.classList.remove('hovered'));
    }

    cards.forEach(card => {
      card.addEventListener('click', (e) => {
        if (canHover.matches) return;
        if (e.target.closest('a, button')) return; // let GitHub / Live Demo links work normally
        const shouldFlip = !card.classList.contains('hovered');
        closeFlippedCards();
        if (shouldFlip) card.classList.add('hovered');
      });
    });

    // Tapping anywhere outside the cards closes a flipped card
    document.addEventListener('click', (e) => {
      if (canHover.matches || e.target.closest('.uno-card')) return;
      closeFlippedCards();
    });

    // Sliding the row closes a card that was flipped by a tap. While it moves, .is-scrolling
    // also keeps the card under a still mouse cursor face-up (see style.css).
    let scrollTimer = null;
    viewport.addEventListener('scroll', () => {
      closeFlippedCards();
      if (!viewport.classList.contains('is-scrolling')) viewport.classList.add('is-scrolling');
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => viewport.classList.remove('is-scrolling'), 150);
    }, { passive: true });

    // ---- Mouse: click-and-drag the row ----
    const DRAG_THRESHOLD = 6; // px a press must move before it counts as a drag (keeps clicks working)
    const MIN_SWIPE = 40;     // a drag at least this long always moves on to the next/previous card
    let drag = null;
    let suppressClick = false;
    let settleTimer = null;

    // Scroll positions where each card lines up with the left edge (the CSS snap points)
    function snapPositions() {
      const style = getComputedStyle(viewport);
      const offset = parseFloat(style.paddingLeft) - (parseFloat(style.scrollPaddingLeft) || 0);
      const max = viewport.scrollWidth - viewport.clientWidth;
      const positions = cards.map(card => Math.min(max, Math.max(0, Math.round(offset + card.offsetLeft))));
      return [...new Set(positions)];
    }

    function nearest(positions, value) {
      return positions.reduce((best, p) => (Math.abs(p - value) < Math.abs(best - value) ? p : best));
    }

    // Glide to a card with snapping switched off, then switch it back on once there
    function settleTo(left) {
      const finish = () => {
        clearTimeout(settleTimer);
        viewport.removeEventListener('scrollend', finish);
        viewport.classList.remove('is-settling');
      };
      viewport.classList.add('is-settling');
      viewport.addEventListener('scrollend', finish);
      clearTimeout(settleTimer);
      settleTimer = setTimeout(finish, 800); // fallback for browsers without the 'scrollend' event
      viewport.scrollTo({ left, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    }

    viewport.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { id: e.pointerId, startX: e.clientX, lastX: e.clientX, startScroll: viewport.scrollLeft, active: false };
    });

    viewport.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.startX;
      if (!drag.active) {
        if (Math.abs(dx) < DRAG_THRESHOLD) return;
        drag.active = true;
        viewport.setPointerCapture(e.pointerId);
        viewport.classList.add('is-dragging');
        const selection = window.getSelection();
        if (selection) selection.removeAllRanges();
      }
      viewport.scrollLeft = drag.startScroll - dx;
      drag.lastX = e.clientX;
    });

    function endDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const { active, startX, lastX, startScroll } = drag;
      drag = null;
      if (!active) return; // a plain click: let it through

      viewport.classList.remove('is-dragging');
      // The click that follows this mouseup must not open a link or flip a card
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 0);

      // Settle on the card nearest to where the row was let go; a short drag still moves one card
      const positions = snapPositions();
      const dragged = lastX - startX;
      let target = nearest(positions, viewport.scrollLeft);
      const start = nearest(positions, startScroll);
      if (target === start && Math.abs(dragged) >= MIN_SWIPE) {
        const i = positions.indexOf(start) + (dragged < 0 ? 1 : -1);
        target = positions[Math.min(positions.length - 1, Math.max(0, i))];
      }
      settleTo(target);
    }

    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);

    // Stop the browser's own image/link drag-and-drop from taking over the gesture
    viewport.addEventListener('dragstart', (e) => e.preventDefault());

    viewport.addEventListener('click', (e) => {
      if (!suppressClick) return;
      suppressClick = false;
      e.preventDefault();
      e.stopPropagation();
    }, true); // capture phase: runs before the link / card handlers
  }

  initProjectsCarousel();
});

