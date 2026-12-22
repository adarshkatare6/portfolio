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
  function initProjectsCarousel() {
    const track = document.getElementById('projects-track');
    const prevBtn = document.getElementById('projects-prev');
    const nextBtn = document.getElementById('projects-next');
    if (!track || !prevBtn || !nextBtn) return;

    const cards = Array.from(track.children);
    if (cards.length === 0) return;

    let currentIndex = 0;

    function getVisibleCardsCount() {
      const width = window.innerWidth;
      if (width >= 1024) return 3;
      if (width >= 640) return 2;
      return 1;
    }

    function getCardWidth() {
      return (cards[0].offsetWidth || 310) + 30; // card width + gap
    }

    function updateCarousel() {
      const visibleCards = getVisibleCardsCount();
      const cardWidth = getCardWidth();
      const maxIndex = Math.max(0, cards.length - visibleCards);

      if (currentIndex > maxIndex) {
        currentIndex = maxIndex;
      }

      const translateAmount = -currentIndex * cardWidth;
      track.style.transform = `translateX(${translateAmount}px)`;

      // Update button disabled state
      if (currentIndex === 0) {
        prevBtn.classList.add('disabled');
      } else {
        prevBtn.classList.remove('disabled');
      }

      if (currentIndex >= maxIndex) {
        nextBtn.classList.add('disabled');
      } else {
        nextBtn.classList.remove('disabled');
      }
    }

    function goTo(index) {
      const maxIndex = Math.max(0, cards.length - getVisibleCardsCount());
      const target = Math.min(Math.max(index, 0), maxIndex);
      if (target === currentIndex) return;
      currentIndex = target;
      closeFlippedCards();
      updateCarousel();
    }

    prevBtn.addEventListener('click', () => goTo(currentIndex - 1));
    nextBtn.addEventListener('click', () => goTo(currentIndex + 1));

    // Tap-to-flip for touch screens, which have no hover. Mouse users keep the CSS :hover flip.
    const canHover = window.matchMedia('(hover: hover)');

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

    // Keyboard: when Tab reaches a link inside a card that is off to the side, slide the
    // carousel so that card is visible (otherwise focus lands on an invisible link).
    track.addEventListener('focusin', (e) => {
      const index = cards.indexOf(e.target.closest('.uno-card'));
      if (index === -1) return;
      const visible = getVisibleCardsCount();
      if (index < currentIndex) {
        goTo(index);
      } else if (index >= currentIndex + visible) {
        goTo(index - visible + 1);
      }
    });

    // The viewport must never scroll natively: focus / find-in-page used to scroll it (it was
    // overflow:hidden), desyncing it from the transform-based position until reload.
    // CSS now uses overflow:clip; this resets any scroll in browsers without clip support.
    const viewport = track.parentElement;
    viewport.addEventListener('scroll', () => {
      if (viewport.scrollLeft !== 0) viewport.scrollLeft = 0;
    });

    // Touch support for swiping
    let touchStartX = 0;
    let touchStartY = 0;

    track.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
      touchStartY = e.changedTouches[0].screenY;
    }, { passive: true });

    track.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].screenX - touchStartX;
      const dy = e.changedTouches[0].screenY - touchStartY;
      handleSwipe(dx, dy);
    }, { passive: true });

    function handleSwipe(dx, dy) {
      const swipeThreshold = 50;
      // Ignore mostly-vertical gestures: they are page scrolls that drifted sideways
      if (Math.abs(dx) < swipeThreshold || Math.abs(dx) < Math.abs(dy)) return;
      goTo(dx < 0 ? currentIndex + 1 : currentIndex - 1);
    }

    window.addEventListener('resize', updateCarousel);
    updateCarousel();
    
    // Tiny delay to ensure layout is fully computed on load
    setTimeout(updateCarousel, 100);
  }

  initProjectsCarousel();
});

