// Wait for DOM to load
document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initThreeJS();
    initGSAPAnimations();
    initContactForm();
});

/* =========================================================================
   1. Navigation & Scrollspy
   ========================================================================= */
function initNavigation() {
    const navToggle = document.getElementById('navToggle');
    const navbar = document.getElementById('navbar');
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('section');
    const header = document.querySelector('.header');

    // Mobile menu toggle
    navToggle.addEventListener('click', () => {
        navbar.classList.toggle('active');
        const icon = navToggle.querySelector('i');
        if (navbar.classList.contains('active')) {
            icon.className = 'fa-solid fa-xmark';
        } else {
            icon.className = 'fa-solid fa-bars';
        }
    });

    // Close mobile menu when a link is clicked
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            navbar.classList.remove('active');
            navToggle.querySelector('i').className = 'fa-solid fa-bars';
        });
    });

    // Header styling change on scroll
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.style.padding = '0.75rem 2rem';
            header.style.background = 'rgba(7, 9, 19, 0.85)';
        } else {
            header.style.padding = '1.25rem 2rem';
            header.style.background = 'rgba(7, 9, 19, 0.65)';
        }
    });

    // Scrollspy: active link highlighting on scroll
    window.addEventListener('scroll', () => {
        let current = '';
        const scrollPosition = window.scrollY + 200; // Offset for trigger point

        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
                current = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${current}`) {
                link.classList.add('active');
            }
        });
    });
}

/* =========================================================================
   2. Three.js Interactive 3D Background
   ========================================================================= */
function initThreeJS() {
    const canvas = document.getElementById('webgl');
    if (!canvas) return;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.z = 8;

    const renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: true
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // 2. Objects Creation
    
    // Group to hold all 3D scene elements for easy rotation/parallax
    const group = new THREE.Group();
    scene.add(group);

    // Dynamic floating particle field (1500 particles)
    const particleCount = 1500;
    const particleGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const particleSpeeds = [];

    for (let i = 0; i < particleCount * 3; i += 3) {
        // Random spherical coordinates distribution
        const radius = 10 + Math.random() * 25;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos((Math.random() * 2) - 1);

        positions[i] = radius * Math.sin(phi) * Math.cos(theta);     // X
        positions[i+1] = radius * Math.sin(phi) * Math.sin(theta);   // Y
        positions[i+2] = radius * Math.cos(phi) - 10;                // Z (Depth offset)

        // Storing individual movement speeds
        particleSpeeds.push({
            x: (Math.random() - 0.5) * 0.004,
            y: (Math.random() - 0.5) * 0.004,
            z: (Math.random() - 0.5) * 0.002
        });
    }

    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    // Circular particle texture generator
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 16;
    pCanvas.height = 16;
    const pCtx = pCanvas.getContext('2d');
    const gradient = pCtx.createRadialGradient(8, 8, 0, 8, 8, 8);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.3, 'rgba(139, 92, 246, 0.7)'); // Violet glow
    gradient.addColorStop(0.6, 'rgba(6, 182, 212, 0.2)');  // Cyan glow
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    pCtx.fillStyle = gradient;
    pCtx.fillRect(0, 0, 16, 16);
    const particleTexture = new THREE.CanvasTexture(pCanvas);

    const particleMaterial = new THREE.PointsMaterial({
        size: 0.18,
        map: particleTexture,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const starField = new THREE.Points(particleGeometry, particleMaterial);
    group.add(starField);

    // Abstract wireframe node sphere at the center of the background
    const wireSphereGeometry = new THREE.IcosahedronGeometry(4, 2);
    const wireSphereMaterial = new THREE.MeshBasicMaterial({
        color: 0x8b5cf6,
        wireframe: true,
        transparent: true,
        opacity: 0.08,
        blending: THREE.AdditiveBlending
    });
    const wireSphere = new THREE.Mesh(wireSphereGeometry, wireSphereMaterial);
    group.add(wireSphere);

    // Inner geometric network node structure (Cyan)
    const innerNodeGeometry = new THREE.OctahedronGeometry(2, 1);
    const innerNodeMaterial = new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        wireframe: true,
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending
    });
    const innerNode = new THREE.Mesh(innerNodeGeometry, innerNodeMaterial);
    group.add(innerNode);

    // 3. Mouse and Scroll Tracking
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;
    let scrollY = 0;
    let targetScrollY = 0;

    window.addEventListener('mousemove', (event) => {
        // Map mouse coordinates to -1 to 1 range
        mouseX = (event.clientX - window.innerWidth / 2) / (window.innerWidth / 2);
        mouseY = (event.clientY - window.innerHeight / 2) / (window.innerHeight / 2);
    });

    window.addEventListener('scroll', () => {
        scrollY = window.scrollY;
    });

    // 4. Resize Handler
    window.addEventListener('resize', () => {
        // Update dimensions
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();

        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    });

    // 5. Animation Loop
    const clock = new THREE.Clock();

    const animate = () => {
        requestAnimationFrame(animate);

        const elapsedTime = clock.getElapsedTime();

        // Slow automatic object rotations
        wireSphere.rotation.y = elapsedTime * 0.05;
        wireSphere.rotation.x = elapsedTime * 0.02;

        innerNode.rotation.y = -elapsedTime * 0.08;
        innerNode.rotation.z = elapsedTime * 0.03;
        
        starField.rotation.y = elapsedTime * 0.005;

        // Animate individual particles for dynamic floating effect
        const posAttribute = particleGeometry.attributes.position;
        for (let i = 0; i < particleCount; i++) {
            const index = i * 3;
            
            // Apply drift speed
            posAttribute.array[index] += particleSpeeds[i].x * 0.15;     // X drift
            posAttribute.array[index+1] += particleSpeeds[i].y * 0.15;   // Y drift
            posAttribute.array[index+2] += particleSpeeds[i].z * 0.15;   // Z drift

            // Boundary checks to reset floating particles
            if (Math.abs(posAttribute.array[index]) > 30) posAttribute.array[index] *= -0.9;
            if (Math.abs(posAttribute.array[index+1]) > 30) posAttribute.array[index+1] *= -0.9;
            if (posAttribute.array[index+2] > 10 || posAttribute.array[index+2] < -40) {
                posAttribute.array[index+2] = -35;
            }
        }
        posAttribute.needsUpdate = true;

        // Smoothly interpolate mouse target coordinates for elastic parallax feel
        targetX += (mouseX - targetX) * 0.05;
        targetY += (mouseY - targetY) * 0.05;

        // Parallax effect on the camera
        camera.position.x = targetX * 1.5;
        camera.position.y = -targetY * 1.5;
        
        // Smoothly interpolate scroll impact
        targetScrollY += (scrollY - targetScrollY) * 0.08;
        
        // Push the entire 3D group relative to scroll
        group.position.z = targetScrollY * 0.015;
        group.rotation.y = targetScrollY * 0.0003;
        group.rotation.x = targetScrollY * 0.00015;

        // Keep camera looking at center
        camera.lookAt(scene.position);

        // Render Frame
        renderer.render(scene, camera);
    };

    animate();
}

/* =========================================================================
   3. GSAP Entrance & Scroll Animations
   ========================================================================= */
function initGSAPAnimations() {
    if (typeof gsap === 'undefined') return;

    // Register standard triggers / timelines
    
    // 1. Hero Section Entrance (Immediate)
    const tlHero = gsap.timeline();
    tlHero.from('.logo', { opacity: 0, y: -20, duration: 0.8, ease: 'power3.out' })
          .from('.nav-link', { opacity: 0, y: -20, duration: 0.6, stagger: 0.1, ease: 'power3.out' }, '-=0.6')
          .from('.mobile-nav-toggle', { opacity: 0, scale: 0.8, duration: 0.6, ease: 'power3.out' }, '-=0.6')
          .from('.hero-tagline', { opacity: 0, scale: 0.9, duration: 0.6, ease: 'power3.out' }, '-=0.2')
          .from('.hero-title', { opacity: 0, y: 40, duration: 1, ease: 'power4.out' }, '-=0.4')
          .from('.hero-subtitle', { opacity: 0, y: 30, duration: 0.8, ease: 'power3.out' }, '-=0.6')
          .from('.hero-desc', { opacity: 0, y: 30, duration: 0.8, ease: 'power3.out' }, '-=0.6')
          .from('.hero-ctas .btn', { opacity: 0, y: 20, duration: 0.8, stagger: 0.15, ease: 'power3.out' }, '-=0.6')
          .from('.hero-socials a', { opacity: 0, scale: 0.5, duration: 0.6, stagger: 0.1, ease: 'back.out(2)' }, '-=0.4')
          .from('.scroll-indicator', { opacity: 0, y: -10, duration: 0.8, ease: 'power2.out' }, '-=0.2');

    // 2. Scroll Reveals using IntersectionObserver (highly performant approach to trigger GSAP)
    const sections = document.querySelectorAll('.section');
    
    const revealOptions = {
        root: null,
        threshold: 0.1, // Trigger when 10% of section is visible
        rootMargin: '0px 0px -100px 0px' // Offset bottom border to trigger earlier
    };

    const sectionRevealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const target = entry.target;
                
                // Animate Section Title & Line
                gsap.fromTo(target.querySelector('.section-title'),
                    { opacity: 0, x: -30 },
                    { opacity: 1, x: 0, duration: 0.8, ease: 'power3.out' }
                );
                gsap.fromTo(target.querySelector('.section-line'),
                    { width: 0 },
                    { width: 60, duration: 0.8, delay: 0.2, ease: 'power3.out' }
                );

                // Animate individual components inside section
                const cards = target.querySelectorAll('.glass, .timeline-item, .project-card');
                if (cards.length > 0) {
                    gsap.fromTo(cards,
                        { opacity: 0, y: 50 },
                        { 
                            opacity: 1, 
                            y: 0, 
                            duration: 0.9, 
                            stagger: 0.18, 
                            ease: 'power3.out',
                            onComplete: () => {
                                // Skill progress bars trigger once block is revealed
                                if (target.id === 'skills') {
                                    gsap.to('.skill-progress', {
                                        scaleX: 1,
                                        duration: 1.2,
                                        stagger: 0.08,
                                        ease: 'power2.out'
                                    });
                                }
                            }
                        }
                    );
                }

                // Stop observing this section once animated
                sectionRevealObserver.unobserve(target);
            }
        });
    }, revealOptions);

    sections.forEach(section => {
        // Setup initial states programmatically to prevent Flash of Unstyled Content (FOUC)
        // Set element opacity to 0 via GSAP instantly
        const cards = section.querySelectorAll('.glass, .timeline-item, .project-card');
        gsap.set(section.querySelector('.section-title'), { opacity: 0 });
        gsap.set(section.querySelector('.section-line'), { width: 0 });
        if (cards.length > 0) {
            gsap.set(cards, { opacity: 0 });
        }
        
        // Start observing
        sectionRevealObserver.observe(section);
    });
}

/* =========================================================================
   4. Contact Form Validation & Mock Submission
   ========================================================================= */
function initContactForm() {
    const contactForm = document.getElementById('contactForm');
    const formStatus = document.getElementById('formStatus');
    
    if (!contactForm) return;

    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        // Reset status
        formStatus.className = 'form-status';
        formStatus.textContent = '';

        // Capture data
        const name = document.getElementById('name').value.trim();
        const email = document.getElementById('email').value.trim();
        const subject = document.getElementById('subject').value.trim();
        const message = document.getElementById('message').value.trim();

        // Simple validation check
        if (!name || !email || !subject || !message) {
            formStatus.textContent = 'Please fill out all fields.';
            formStatus.classList.add('error');
            return;
        }

        // Disable submit button during processing
        const submitBtn = contactForm.querySelector('button[type="submit"]');
        const submitBtnText = submitBtn.querySelector('span');
        const submitBtnIcon = submitBtn.querySelector('i');
        
        submitBtn.disabled = true;
        submitBtnText.textContent = 'Sending...';
        submitBtnIcon.className = 'fa-solid fa-spinner fa-spin';

        // Simulate network request delay (1.5 seconds)
        setTimeout(() => {
            // Re-enable button
            submitBtn.disabled = false;
            submitBtnText.textContent = 'Send Message';
            submitBtnIcon.className = 'fa-solid fa-paper-plane';

            // Show success message
            formStatus.textContent = 'Thank you, Ajay! Your message has been sent successfully. I will get back to you shortly.';
            formStatus.classList.add('success');
            
            // Clear form
            contactForm.reset();
        }, 1500);
    });
}
